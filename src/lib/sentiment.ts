/**
 * Sentiment & Emotion Detection (SRS 4.1.3) + Crisis Redirection Module (SRS 2.1, 4.2).
 *
 * This is a transparent, rule-based classifier so the project runs fully
 * offline with no API key. The SRS specifies OpenAI API / Hugging Face
 * (transformer models) as the production AI/ML core — to upgrade this to
 * that stack, replace the body of `analyzeText()` with a call to your
 * model of choice and keep the same return shape, e.g.:
 *
 *   const res = await fetch("https://api.anthropic.com/v1/messages", {
 *     method: "POST",
 *     headers: { "Content-Type": "application/json" },
 *     body: JSON.stringify({
 *       model: "claude-sonnet-4-6",
 *       max_tokens: 200,
 *       messages: [{ role: "user", content: CLASSIFIER_PROMPT + text }],
 *     }),
 *   });
 *
 * The crisis keyword scan (`scanForCrisis`) should always run as a fast,
 * independent, deterministic safety net in front of (or alongside) any
 * ML model — never rely on the model alone for the safety-critical path.
 */

export type Emotion = "grief" | "distress" | "anger" | "overwhelmed" | "calm";

export type SentimentResult = {
  emotion: Emotion;
  intensity: number; // 1-10
  crisisFlag: boolean;
  matchedCrisisTerms: boolean; // never exposes which terms matched — see below
};

// Deliberately coarse, pattern-level term sets — not an exhaustive or
// annotated phrase list. Good enough to route tone/audio selection; not
// a clinical instrument.
const EMOTION_LEXICON: Record<Exclude<Emotion, "calm">, string[]> = {
  grief: ["miss", "loss", "lost", "died", "death", "gone", "grieving", "funeral", "empty without"],
  distress: ["anxious", "anxiety", "worried", "scared", "afraid", "panic", "nervous", "stressed", "overthinking"],
  anger: ["angry", "furious", "hate", "rage", "resent", "frustrated", "mad at", "unfair"],
  overwhelmed: ["overwhelmed", "too much", "can't cope", "cant cope", "exhausted", "burnt out", "burned out", "drowning", "no energy"],
};

const CALM_LEXICON = ["okay", "fine", "peaceful", "grateful", "relieved", "hopeful", "content", "good today"];

// Crisis terms are intentionally handled as a single opaque check rather
// than exposed to callers — see scanForCrisis().
const CRISIS_TERMS = [
  "kill myself",
  "suicide",
  "suicidal",
  "end my life",
  "want to die",
  "better off dead",
  "self harm",
  "self-harm",
  "hurt myself",
  "no reason to live",
  "can't go on",
  "cant go on",
];

function countMatches(text: string, terms: string[]): number {
  const lower = text.toLowerCase();
  return terms.reduce((acc, term) => acc + (lower.includes(term) ? 1 : 0), 0);
}

/**
 * Deterministic safety-net scan. Always runs before/alongside emotion
 * classification. Returns only a boolean — never which term matched — so
 * this signal can't be used to enumerate or reverse-engineer the list.
 */
export function scanForCrisis(text: string): boolean {
  return countMatches(text, CRISIS_TERMS) > 0;
}

export function analyzeText(text: string): SentimentResult {
  const crisisFlag = scanForCrisis(text);

  if (crisisFlag) {
    return {
      emotion: "distress",
      intensity: 10,
      crisisFlag: true,
      matchedCrisisTerms: true,
    };
  }

  const scores: Record<Emotion, number> = {
    grief: countMatches(text, EMOTION_LEXICON.grief),
    distress: countMatches(text, EMOTION_LEXICON.distress),
    anger: countMatches(text, EMOTION_LEXICON.anger),
    overwhelmed: countMatches(text, EMOTION_LEXICON.overwhelmed),
    calm: countMatches(text, CALM_LEXICON),
  };

  let topEmotion: Emotion = "calm";
  let topScore = 0;
  (Object.keys(scores) as Emotion[]).forEach((e) => {
    if (scores[e] > topScore) {
      topScore = scores[e];
      topEmotion = e;
    }
  });

  // No lexicon hits at all → default to a mild "overwhelmed" reading for
  // longer venting text, or "calm" for short/neutral text.
  if (topScore === 0) {
    topEmotion = text.trim().split(/\s+/).length > 25 ? "overwhelmed" : "calm";
  }

  const lengthBoost = Math.min(3, Math.floor(text.trim().length / 120));
  const intensity = Math.max(2, Math.min(9, topScore * 2 + lengthBoost + 2));

  return {
    emotion: topEmotion,
    intensity: topEmotion === "calm" ? Math.min(intensity, 5) : intensity,
    crisisFlag: false,
    matchedCrisisTerms: false,
  };
}

export const EMOTION_LABELS: Record<Emotion, string> = {
  grief: "Grief",
  distress: "Distress",
  anger: "Anger",
  overwhelmed: "Overwhelmed",
  calm: "Calm",
};

export const EMOTION_COLORS: Record<Emotion, string> = {
  grief: "var(--em-grief)",
  distress: "var(--em-distress)",
  anger: "var(--em-anger)",
  overwhelmed: "var(--em-overwhelmed)",
  calm: "var(--em-calm)",
};
