# Hemin — AI-Powered Adaptive Mental Wellness & Therapeutic Audio Generation

A Next.js implementation of the SRS for the *AI-Powered Adaptive Mental
Wellness & Therapeutic Audio Generation System*. "Hemin" (හෙමින්) is
Sinhala for "slowly, gently."

## Quick start

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local`:
- `SESSION_SECRET` — any long random string (`openssl rand -hex 32`)
- `GEMINI_API_KEY` — get a free key at https://aistudio.google.com/apikey.
  This powers the continuous **Spoken guidance** discussion in the
  Journal. Without it, that mode shows a message asking you to add the
  key; **Ambient soundscape** mode works either way (no key needed).

```bash
npm run dev
```

Open http://localhost:3000. Create an account (ghost mode available for
full anonymity), then go to **Journal**, write or speak how you're
feeling, click **Reflect**, then choose **Spoken guidance** to have an
actual back-and-forth conversation about it — it keeps going, turn by
turn, until you click **Stop**. **Ambient soundscape** instead plays a
generated calming soundscape matched to the detected emotion.

## What's implemented, mapped to the SRS

| SRS section | Feature | Where |
|---|---|---|
| 2.1 / 4.1.1 | Auth + ghost/anonymous mode | `src/lib/auth.ts`, `src/app/signup`, `src/app/login` |
| 4.1.2 | Text or voice input | `src/app/journal/JournalClient.tsx` (Web Speech API) |
| 4.1.3 | Emotion detection | `src/lib/sentiment.ts` |
| 4.1.3 | Speech / music generation, toggle-selectable | `src/lib/audioEngine.ts`, `src/lib/gemini.ts`, `src/app/api/chat/` |
| 2.1 / 4.1.4 | Anonymous community board ("Katha Karamu / Hittamu") | `src/app/community/` |
| 2.1 / 4.2 | Crisis Redirection Module | `src/lib/sentiment.ts` (`scanForCrisis`), `src/components/CrisisOverlay.tsx`, `src/lib/crisisResources.ts` |
| 4.1.3 | User progress / mood dashboard | `src/app/dashboard/`, `src/components/MoodChart.tsx` |
| 4.2 | Soft, desaturated stress-relief palette | `src/app/globals.css` |

## Honest limitations — what's mocked, and how to upgrade it

The SRS's technology stack (Section 3) calls for a Python/FastAPI backend,
PostgreSQL, and OpenAI/Hugging Face models. Building that fully requires
paid API keys and a database this environment doesn't have, so three
things are intentionally substituted with working, inspectable
alternatives:

1. **Sentiment/emotion detection** (`src/lib/sentiment.ts`) is a
   transparent rule-based keyword classifier, not a transformer model.
   It's good enough to route tone/color/audio selection convincingly, but
   it is not a clinical instrument. Swap the body of `analyzeText()` for
   a call to an LLM or a Hugging Face emotion-classification model — the
   return shape (`{ emotion, intensity, crisisFlag }`) is designed to
   stay stable across that change. **The crisis keyword scan should
   always keep running as an independent, deterministic safety net**,
   even after a real model is plugged in — never rely on a single ML
   call for the safety-critical path.

2. **Spoken guidance** (`src/lib/gemini.ts`, `src/app/api/chat/route.ts`)
   is a real, continuous back-and-forth conversation powered by the
   Gemini API (requires your own free `GEMINI_API_KEY`) — not a canned
   line. Every turn (both the person's message and the model's reply)
   is scanned for crisis language server-side before anything is spoken,
   independent of the model. **Ambient soundscape** mode, by contrast,
   generates procedural ambient pads via the Web Audio API (mapped to a
   musical scale/tempo per emotion) — genuinely audible output, but not
   MusicGen; it doesn't need any API key.

3. **Database** (`src/lib/db.ts`) is a JSON-file store under `/data`,
   not PostgreSQL. Every read/write in the app goes through this one
   module, so replacing it with a real Postgres client (Prisma,
   node-postgres) is a contained change.

Auth is a hand-rolled bcrypt + signed-cookie session (`src/lib/auth.ts`),
functional and reasonably safe for a demo, but not a substitute for a
hardened provider like NextAuth.js/Auth.js in production.

## Crisis hotline data

`src/lib/crisisResources.ts` lists Sumithrayo, the National Institute of
Mental Health (1926), and the CCC Foundation. Reverify these numbers
against official sources before any real deployment — hotline numbers
and hours can change.

## Tech stack actually used

Next.js 16 (App Router, TypeScript), Tailwind CSS v4, Recharts, Web Audio
API, Web Speech API (`SpeechRecognition` + `SpeechSynthesis`), bcryptjs,
JSON-file persistence.

## Project structure

```
src/
  app/
    page.tsx              landing page
    signup/, login/        auth pages
    dashboard/             mood tracker
    journal/                core AI interaction (input → sentiment → audio)
    community/              anonymous board
    api/                    auth, sentiment, mood, community routes
  components/
    AppNav.tsx, BreathingOrb.tsx, CrisisOverlay.tsx, MoodChart.tsx
  lib/
    auth.ts, db.ts, sentiment.ts, audioEngine.ts, crisisResources.ts
data/                      JSON data store (created at runtime)
```

## Note on scope

This is a working prototype suitable for demoing the SRS's UX and
architecture end-to-end, not a HIPAA/clinically-validated product. Before
any real users interact with the crisis-detection path, have it reviewed
by a mental health professional and replace the demo hotline list with a
maintained, verified source.
