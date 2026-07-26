import fs from "fs";
import os from "os";
import path from "path";

/**
 * Lightweight JSON-file persistence layer.
 *
 * This stands in for the PostgreSQL instance specified in the SRS
 * (Section 3: Technology Stack). It keeps the demo runnable with zero
 * external services. Swapping this module for a real Postgres client
 * (e.g. Prisma or node-postgres) is the only change needed to move to
 * production — every call site in this project reads through the
 * functions below, never the filesystem directly.
 */

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : process.env.VERCEL
  ? path.join(os.tmpdir(), "atelier-wellness-data")
  : path.join(process.cwd(), "data");

function ensureFile<T>(file: string, fallback: T): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const full = path.join(DATA_DIR, file);
  if (!fs.existsSync(full)) {
    fs.writeFileSync(full, JSON.stringify(fallback, null, 2));
  }
}

function readFile<T>(file: string, fallback: T): T {
  ensureFile(file, fallback);
  const full = path.join(DATA_DIR, file);
  const raw = fs.readFileSync(full, "utf-8");
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeFile<T>(file: string, data: T): void {
  ensureFile(file, data);
  const full = path.join(DATA_DIR, file);
  fs.writeFileSync(full, JSON.stringify(data, null, 2));
}

export type User = {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  ghostMode: boolean;
  createdAt: string;
};

export type MoodEntry = {
  id: string;
  userId: string;
  emotion: "grief" | "distress" | "anger" | "overwhelmed" | "calm";
  intensity: number; // 1-10
  note: string;
  crisisFlag: boolean;
  createdAt: string;
};

export type CommunityPost = {
  id: string;
  // Anonymous by design (SRS 4.1.4) — no userId is ever stored or exposed
  // alongside the post content, only an unlinkable per-post pseudonym.
  pseudonym: string;
  emotion: string;
  content: string;
  createdAt: string;
};

export const usersDb = {
  all(): User[] {
    return readFile<User[]>("users.json", []);
  },
  findByEmail(email: string): User | undefined {
    return this.all().find((u) => u.email.toLowerCase() === email.toLowerCase());
  },
  findById(id: string): User | undefined {
    return this.all().find((u) => u.id === id);
  },
  create(user: User): void {
    const all = this.all();
    all.push(user);
    writeFile("users.json", all);
  },
};

export const moodDb = {
  all(): MoodEntry[] {
    return readFile<MoodEntry[]>("mood.json", []);
  },
  forUser(userId: string): MoodEntry[] {
    return this.all()
      .filter((m) => m.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },
  create(entry: MoodEntry): void {
    const all = this.all();
    all.push(entry);
    writeFile("mood.json", all);
  },
};

export const communityDb = {
  all(): CommunityPost[] {
    return readFile<CommunityPost[]>("community.json", []);
  },
  recent(limit = 50): CommunityPost[] {
    return this.all()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  },
  create(post: CommunityPost): void {
    const all = this.all();
    all.push(post);
    writeFile("community.json", all);
  },
};
