import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword } from "../lib/password";
import { clearSessionCookie, getSessionUser, setSessionCookie } from "../middlewares/auth";

const router: IRouter = Router();

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;

router.get("/status", async (req, res) => {
  const user = await getSessionUser(req);
  res.json({
    authenticated: !!user,
    user: user ? { id: user.id, username: user.username } : null,
  });
});

router.post("/register", async (req, res) => {
  const { username, password, registrationCode } = req.body ?? {};

  const requiredCode = process.env["REGISTRATION_CODE"];
  if (requiredCode && registrationCode !== requiredCode) {
    res.status(403).json({ error: "Invalid registration code" });
    return;
  }

  if (typeof username !== "string" || !USERNAME_RE.test(username)) {
    res.status(400).json({
      error: "Username must be 3-32 characters (letters, numbers, _ . -)",
    });
    return;
  }
  if (typeof password !== "string" || password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existing.length > 0) {
    res.status(409).json({ error: "Username is already taken" });
    return;
  }

  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(usersTable)
    .values({ username, passwordHash })
    .returning();

  setSessionCookie(res, user.id);
  res.status(201).json({ id: user.id, username: user.username });
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "Username and password are required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    res.status(401).json({ error: "Incorrect username or password" });
    return;
  }

  setSessionCookie(res, user.id);
  res.json({ id: user.id, username: user.username });
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ authenticated: false });
});

export default router;
