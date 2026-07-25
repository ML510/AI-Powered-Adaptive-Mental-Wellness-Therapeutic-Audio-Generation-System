import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { moodDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({ entries: moodDb.forUser(user.id) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const { emotion, intensity, note, crisisFlag } = body ?? {};

  if (!emotion || typeof intensity !== "number") {
    return NextResponse.json({ error: "Missing emotion or intensity." }, { status: 400 });
  }

  const entry = {
    id: uuid(),
    userId: user.id,
    emotion,
    intensity,
    note: note || "",
    crisisFlag: Boolean(crisisFlag),
    createdAt: new Date().toISOString(),
  };

  moodDb.create(entry);
  return NextResponse.json({ entry }, { status: 201 });
}
