import type { NextFunction, Request, Response } from "express";
import { db, usersTable, type User } from "@workspace/db";
import { eq } from "drizzle-orm";

export const SESSION_COOKIE = "lifehub_session";
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export function setSessionCookie(res: Response, userId: number) {
  res.cookie(SESSION_COOKIE, String(userId), {
    signed: true,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env["NODE_ENV"] === "production",
    maxAge: NINETY_DAYS_MS,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE);
}

function getSessionUserId(req: Request): number | null {
  const raw = req.signedCookies?.[SESSION_COOKIE];
  if (typeof raw !== "string") {
    return null;
  }
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function getSessionUser(req: Request): Promise<User | null> {
  const userId = getSessionUserId(req);
  if (userId === null) {
    return null;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return user ?? null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  req.user = user;
  next();
}
