/**
 * Conversational AI layer (upgrade of SRS 4.1.3's "articulate, soft-spoken
 * guidance speech" from a single canned line into an actual back-and-forth
 * discussion) using the Gemini API.
 *
 * Requires GEMINI_API_KEY in the server environment (.env.local). Get a
 * free key at https://aistudio.google.com/apikey — this module never runs
 * client-side, so the key is never exposed to the browser.
 */

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

export type ChatMessage = { role: "user" | "model"; text: string };

const EMOTION_CONTEXT: Record<string, string> = {
  grief: "They seem to be grieving a loss.",
  distress: "They seem anxious or afraid right now.",
  anger: "They seem frustrated or angry.",
  overwhelmed: "They seem overwhelmed, like they're carrying too much at once.",
  calm: "They seem relatively calm right now.",
};

function buildSystemInstruction(emotion: string): string {
  const context = EMOTION_CONTEXT[emotion] || EMOTION_CONTEXT.calm;
  return [
    "You are Hemin, a warm, calm spoken companion inside a mental wellness app.",
    context,
    "Have a real, gentle back-and-forth conversation about whatever they've brought up — don't just deliver one generic affirmation and stop.",
    "Ask a short, specific follow-up question when it helps them think it through, and reflect back what they actually said, not a generic script.",
    "Keep every reply short: 1-3 sentences, since it will be read aloud by text-to-speech. Plain spoken language, no bullet points, no markdown, no emojis.",
    "You are supportive, not a therapist and not a doctor — never diagnose, never suggest medication, never claim certainty about their situation.",
    "If they seem to be finding some clarity or relief, gently ask whether they feel a bit better or want to keep talking, rather than assuming the conversation is over.",
    "If anything suggests they may be in danger of harming themselves or others, respond with brief warmth and encourage them to reach out to a crisis line — the app will also surface one automatically.",
  ].join(" ");
}

export async function generateReply(history: ChatMessage[], emotion: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemInstruction(emotion) }] },
        contents: history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: { temperature: 0.85, maxOutputTokens: 200 },
      }),
    }
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini request failed (${res.status}): ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const text: string =
    data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") ?? "";

  if (!text.trim()) {
    throw new Error("Gemini returned an empty response.");
  }
  return text.trim();
}
