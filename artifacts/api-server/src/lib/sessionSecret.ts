import { randomBytes } from "crypto";
import { db, appSecretsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const SESSION_SECRET_KEY = "session_secret";

/**
 * Resolves the cookie-signing secret. If SESSION_SECRET is set, that value
 * wins. Otherwise a secret is generated once and persisted in the database
 * so a fresh self-hosted instance works out of the box, and existing
 * sessions survive restarts.
 */
export async function getOrCreateSessionSecret(): Promise<string> {
  const envSecret = process.env["SESSION_SECRET"];
  if (envSecret) {
    return envSecret;
  }

  const [existing] = await db
    .select()
    .from(appSecretsTable)
    .where(eq(appSecretsTable.key, SESSION_SECRET_KEY));
  if (existing) {
    return existing.value;
  }

  const generated = randomBytes(32).toString("hex");
  await db
    .insert(appSecretsTable)
    .values({ key: SESSION_SECRET_KEY, value: generated })
    .onConflictDoNothing();

  const [row] = await db
    .select()
    .from(appSecretsTable)
    .where(eq(appSecretsTable.key, SESSION_SECRET_KEY));
  return row.value;
}
