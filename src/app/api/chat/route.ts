import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { scanForCrisis } from "@/lib/sentiment";
import { generateReply, type ChatMessage } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const messages: ChatMessage[] = Array.isArray(body?.messages) ? body.messages : [];
  const emotion: string = body?.emotion ?? "calm";

  if (messages.length === 0) {
    return NextResponse.json({ error: "No conversation history provided." }, { status: 400 });
  }

  // Crisis-safety net runs on every turn, independent of the model —
  // never rely solely on the LLM for the safety-critical path.
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (lastUser && scanForCrisis(lastUser.text)) {
    return NextResponse.json({ crisisFlag: true });
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not set on the server. Add it to .env.local (see .env.example) and restart the dev server to enable ongoing discussion.",
        code: "NO_API_KEY",
      },
      { status: 501 }
    );
  }

  try {
    const reply = await generateReply(messages, emotion);
    if (scanForCrisis(reply)) {
      return NextResponse.json({ crisisFlag: true });
    }
    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed." },
      { status: 502 }
    );
  }
}
