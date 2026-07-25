import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { communityDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { scanForCrisis } from "@/lib/sentiment";

// Pool of unlinkable pseudonyms — never derived from the account, so a
// post can't be traced back to a user (SRS 4.1.4).
const ADJECTIVES = ["Quiet", "Gentle", "Steady", "Soft", "Calm", "Kind", "Still", "Warm"];
const NOUNS = ["Rain", "River", "Lotus", "Breeze", "Moon", "Harbor", "Ember", "Pine"];

function randomPseudonym(): string {
  const a = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const n = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${a} ${n} ${Math.floor(Math.random() * 90 + 10)}`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({ posts: communityDb.recent() });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const content: string = (body?.content ?? "").trim();
  const emotion: string = body?.emotion ?? "calm";

  if (!content) {
    return NextResponse.json({ error: "Write something before posting." }, { status: 400 });
  }
  if (content.length > 600) {
    return NextResponse.json({ error: "Keep posts under 600 characters." }, { status: 400 });
  }

  // Crisis-safety net: acute-risk content is redirected to the crisis
  // module instead of being published to the public board.
  if (scanForCrisis(content)) {
    return NextResponse.json({ crisis: true }, { status: 200 });
  }

  const post = {
    id: uuid(),
    pseudonym: randomPseudonym(),
    emotion,
    content,
    createdAt: new Date().toISOString(),
  };

  communityDb.create(post);
  return NextResponse.json({ post }, { status: 201 });
}
