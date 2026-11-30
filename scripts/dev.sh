#!/usr/bin/env bash
# One-command dev runner: loads .env, pushes the DB schema, then starts the
# API server and the Vite frontend. If either process exits, the other is
# stopped and the script exits non-zero, so a process manager / hosting
# platform sees the failure instead of a half-running app.
#
# Environment (all optional except DATABASE_URL; values already set in the
# environment take precedence over .env):
#   DATABASE_URL   Postgres connection string (required)
#   API_PORT       API server port            (default 3000)
#   WEB_PORT       frontend port              (default 8080)
#   BASE_PATH      frontend base path         (default /)
#   SKIP_DB_PUSH=1 skip `drizzle-kit push` on startup
#   DB_PUSH_FORCE=1 auto-approve data-loss statements during push
set -euo pipefail
cd "$(dirname "$0")/.."

# Load .env without clobbering variables that were explicitly set.
if [ -f .env ]; then
  saved_env="$(export -p)"
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
  eval "$saved_env"
fi

command -v pnpm >/dev/null || { echo "[dev] pnpm not found on PATH" >&2; exit 1; }
: "${DATABASE_URL:?DATABASE_URL not set (put it in .env or the environment)}"
API_PORT="${API_PORT:-3000}"
WEB_PORT="${WEB_PORT:-8080}"
BASE_PATH="${BASE_PATH:-/}"
export DATABASE_URL API_PORT

if [ "${SKIP_DB_PUSH:-0}" != "1" ]; then
  echo "[dev] pushing database schema..."
  push_script=push
  [ "${DB_PUSH_FORCE:-0}" = "1" ] && push_script=push-force
  # stdin from /dev/null so drizzle-kit can never block on an interactive
  # prompt when run by a service manager without a TTY.
  if ! pnpm --filter @workspace/db run "$push_script" </dev/null; then
    echo "[dev] schema push failed. If it needs confirmation (data loss /" >&2
    echo "[dev] renames), run 'pnpm --filter @workspace/db run push' in a" >&2
    echo "[dev] terminal, or re-run with DB_PUSH_FORCE=1." >&2
    exit 1
  fi
fi

# Job control gives each background job its own process group, so we can
# kill pnpm together with the tsx / vite processes it spawned.
set -m
pids=()
cleanup() {
  trap - EXIT INT TERM
  for pid in "${pids[@]}"; do
    kill -TERM -- "-$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

echo "[dev] starting API server on :$API_PORT"
PORT="$API_PORT" pnpm --filter @workspace/api-server run dev </dev/null &
pids+=($!)

echo "[dev] starting frontend on :$WEB_PORT (base $BASE_PATH)"
PORT="$WEB_PORT" BASE_PATH="$BASE_PATH" pnpm --filter @workspace/nachlass run dev </dev/null &
pids+=($!)

# Exit as soon as either process dies, propagating its status.
status=0
wait -n "${pids[@]}" || status=$?
echo "[dev] a process exited (status $status); shutting down" >&2
exit $(( status == 0 ? 1 : status ))
