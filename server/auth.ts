import type { Express, Request, Response, NextFunction } from "express";
import { Router } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { credentialsSchema, changePasswordSchema, type PublicUser } from "@shared/schema";
import { storage } from "./storage";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function setupSessions(app: Express) {
  if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is not set");
  }
  const PgStore = connectPgSimple(session);
  app.set("trust proxy", 1);
  app.use(
    session({
      store: new PgStore({
        conString: process.env.DATABASE_URL,
        tableName: "user_sessions",
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 30 * 24 * 60 * 60 * 1000,
      },
    }),
  );
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Please sign in" });
  }
  next();
}

/** The signed-in user's id. Only call from routes behind requireAuth. */
export function currentUserId(req: Request): number {
  const id = req.session.userId;
  if (!id) throw new Error("currentUserId called on an unauthenticated request");
  return id;
}

function toPublic(user: { id: number; username: string }): PublicUser {
  return { id: user.id, username: user.username };
}

// Data saved before accounts existed has no owner. It can only be claimed by a signed-in
// user who knows LEGACY_CLAIM_CODE, so a stranger signing up first can never receive it.
function legacyClaimCode(): string | null {
  const code = process.env.LEGACY_CLAIM_CODE?.trim();
  return code ? code : null;
}

function codesMatch(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function establishSession(req: Request, userId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

// Simple per-IP throttle for login/signup attempts.
const attempts = new Map<string, { count: number; resetAt: number }>();
function tooManyAttempts(req: Request): boolean {
  const key = req.ip || "unknown";
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 20;
}

export function registerAuthRoutes(): Router {
  const router = Router();

  router.post("/api/auth/signup", async (req, res) => {
    if (tooManyAttempts(req)) return res.status(429).json({ error: "Too many attempts. Try again later." });
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid details" });
    }
    const { username, password } = parsed.data;
    try {
      if (await storage.getUserByUsername(username)) {
        return res.status(409).json({ error: "That username is taken" });
      }
      const user = await storage.createUser(username, await hashPassword(password));
      await establishSession(req, user.id);
      res.status(201).json(toPublic(user));
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ error: "Failed to create account" });
    }
  });

  router.post("/api/auth/login", async (req, res) => {
    if (tooManyAttempts(req)) return res.status(429).json({ error: "Too many attempts. Try again later." });
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    try {
      const user = username ? await storage.getUserByUsername(username) : undefined;
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        return res.status(401).json({ error: "Incorrect username or password" });
      }
      await establishSession(req, user.id);
      res.json(toPublic(user));
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Failed to sign in" });
    }
  });

  router.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.status(204).send();
    });
  });

  router.get("/api/auth/me", async (req, res) => {
    const id = req.session.userId;
    if (!id) return res.status(401).json({ error: "Not signed in" });
    const user = await storage.getUser(id);
    if (!user) return res.status(401).json({ error: "Not signed in" });
    const legacyDataAvailable = legacyClaimCode() !== null && (await storage.hasUnownedData());
    res.json({ ...toPublic(user), legacyDataAvailable });
  });

  router.post("/api/auth/claim-legacy", requireAuth, async (req, res) => {
    if (tooManyAttempts(req)) return res.status(429).json({ error: "Too many attempts. Try again later." });
    const expected = legacyClaimCode();
    if (!expected) return res.status(404).json({ error: "There is no data to claim" });
    const given = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    if (!codesMatch(given, expected)) return res.status(403).json({ error: "That claim code is incorrect" });
    try {
      if (!(await storage.hasUnownedData())) return res.status(404).json({ error: "There is no data to claim" });
      await storage.claimUnownedData(currentUserId(req));
      res.json({ success: true });
    } catch (error) {
      console.error("Claim legacy data error:", error);
      res.status(500).json({ error: "Failed to claim data" });
    }
  });

  router.post("/api/auth/change-password", requireAuth, async (req, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid details" });
    }
    try {
      const user = await storage.getUser(currentUserId(req));
      if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
        return res.status(401).json({ error: "Current password is incorrect" });
      }
      await storage.updateUserPassword(user.id, await hashPassword(parsed.data.newPassword));
      res.json({ success: true });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ error: "Failed to change password" });
    }
  });

  return router;
}
