import { cookies } from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { usersDb, type User } from "./db";

/**
 * Minimal cookie-session auth so the demo has real registration/login
 * (SRS 4.1.1) without pulling in an external auth provider. Passwords are
 * salted+hashed with bcrypt; the session cookie is an HMAC-signed user id
 * so it can't be forged without the server secret.
 *
 * For production, swap this for NextAuth.js / Clerk / Auth.js with a
 * proper Postgres-backed adapter — the SRS calls for "standard modern
 * authentication frameworks," and this hand-rolled version is meant as a
 * clear, inspectable placeholder, not a hardened implementation.
 */

const SESSION_COOKIE = "hemin_session";
const SECRET = process.env.SESSION_SECRET || "dev-only-secret-change-me";

function sign(value: string): string {
  const h = crypto.createHmac("sha256", SECRET).update(value).digest("hex");
  return `${value}.${h}`;
}

function unsign(signed: string): string | null {
  const idx = signed.lastIndexOf(".");
  if (idx === -1) return null;
  const value = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac("sha256", SECRET).update(value).digest("hex");
  try {
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return value;
    }
  } catch {
    return null;
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, sign(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const userId = unsign(raw);
  if (!userId) return null;
  const user = usersDb.findById(userId);
  return user || null;
}

export function publicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    ghostMode: user.ghostMode,
  };
}
