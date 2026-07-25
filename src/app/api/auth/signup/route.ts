import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { usersDb } from "@/lib/db";
import { hashPassword, createSession, publicUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const { email, password, displayName, ghostMode } = body ?? {};

  if (!email || !password || password.length < 6) {
    return NextResponse.json(
      { error: "Enter a valid email and a password of at least 6 characters." },
      { status: 400 }
    );
  }

  if (usersDb.findByEmail(email)) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const user = {
    id: uuid(),
    email,
    passwordHash: await hashPassword(password),
    displayName: ghostMode ? "Anonymous" : displayName || email.split("@")[0],
    ghostMode: Boolean(ghostMode),
    createdAt: new Date().toISOString(),
  };

  usersDb.create(user);
  await createSession(user.id);

  return NextResponse.json({ user: publicUser(user) }, { status: 201 });
}
