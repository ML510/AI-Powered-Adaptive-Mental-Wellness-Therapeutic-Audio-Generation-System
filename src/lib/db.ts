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

const DEFAULT_DATA_DIR = path.join(process.cwd(), "data");
const TEMP_DATA_DIR = path.join(os.tmpdir(), "atelier-wellness-data");

function resolveDataDir(): string {
  if (process.env.DATA_DIR) return path.resolve(process.env.DATA_DIR);
  if (process.env.VERCEL) return TEMP_DATA_DIR;
  return DEFAULT_DATA_DIR;
}

function ensureWritableDir(dir: string): string {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return dir;
  } catch {
    if (dir !== TEMP_DATA_DIR) {
      if (!fs.existsSync(TEMP_DATA_DIR)) fs.mkdirSync(TEMP_DATA_DIR, { recursive: true });
      return TEMP_DATA_DIR;
    }
    throw new Error(`Unable to create writable data directory: ${dir}`);
  }
}

const DATA_DIR = ensureWritableDir(resolveDataDir());

function ensureFile<T>(file: string, fallback: T): void {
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
