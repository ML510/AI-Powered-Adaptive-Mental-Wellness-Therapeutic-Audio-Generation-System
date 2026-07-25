import { NextRequest, NextResponse } from "next/server";
import { analyzeText } from "@/lib/sentiment";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const text: string = body?.text ?? "";

  if (!text.trim()) {
    return NextResponse.json({ error: "No input text provided." }, { status: 400 });
  }

  // Simulated processing delay to reflect the NFR latency budget (SRS 4.2:
  // 5-7s end-to-end). Kept short here so local dev/testing stays fast —
  // tune to taste when a real model call replaces analyzeText().
  await new Promise((r) => setTimeout(r, 350));

  const result = analyzeText(text);
  return NextResponse.json(result);
}
