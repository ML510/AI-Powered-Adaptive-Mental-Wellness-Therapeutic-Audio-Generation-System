import type { Emotion } from "./sentiment";

/**
 * AI Speech & Music Generation (SRS 4.1.3 / 2.1 core feature).
 *
 * The SRS specifies OpenAI API / Hugging Face MusicGen + TTS as the
 * production generation suite. Those require paid API keys this project
 * doesn't have, so this module generates real, audible output using the
 * browser's own Web Audio API (procedural ambient pads, mapped to a
 * musical scale + tempo per emotion) and SpeechSynthesis API (spoken
 * guidance). It is a genuine substitute, not a silent stub — swap
 * `synthesizeAmbient` / `speakGuidance` for calls to a hosted model and
 * every call site (JournalClient) keeps working unchanged.
 */

type ScaleProfile = {
  baseFreq: number;
  intervals: number[]; // semitone offsets from base, defines the mood's scale
  noteDurationMs: number;
  waveform: OscillatorType;
  filterHz: number;
};

const EMOTION_PROFILES: Record<Emotion, ScaleProfile> = {
  calm: { baseFreq: 220, intervals: [0, 4, 7, 12, 16], noteDurationMs: 2200, waveform: "sine", filterHz: 1200 },
  grief: { baseFreq: 196, intervals: [0, 3, 7, 10, 12], noteDurationMs: 2600, waveform: "sine", filterHz: 900 },
  distress: { baseFreq: 208, intervals: [0, 2, 5, 7, 10], noteDurationMs: 1800, waveform: "triangle", filterHz: 1000 },
  anger: { baseFreq: 196, intervals: [0, 3, 5, 8, 10], noteDurationMs: 2000, waveform: "sine", filterHz: 700 },
  overwhelmed: { baseFreq: 174, intervals: [0, 5, 7, 12], noteDurationMs: 3000, waveform: "sine", filterHz: 850 },
};

export type AmbientHandle = {
  stop: () => void;
};

function semitoneToFreq(base: number, semitones: number): number {
  return base * Math.pow(2, semitones / 12);
}

/**
 * Starts a soft generative ambient pad tailored to the given emotion.
 * Runs entirely client-side via Web Audio; returns a handle to stop it.
 */
export function synthesizeAmbient(emotion: Emotion): AmbientHandle {
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const profile = EMOTION_PROFILES[emotion];

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 1.2);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = profile.filterHz;
  filter.connect(master);

  let stopped = false;
  const activeNodes: OscillatorNode[] = [];

  function playNote(freq: number, duration: number, delay: number) {
    if (stopped) return;
    const osc = ctx.createOscillator();
    osc.type = profile.waveform;
    osc.frequency.value = freq;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    osc.connect(gain);
    gain.connect(filter);

    const startAt = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(0.5, startAt + duration / 1000 / 2);
    gain.gain.linearRampToValueAtTime(0, startAt + duration / 1000);

    osc.start(startAt);
    osc.stop(startAt + duration / 1000 + 0.05);
    activeNodes.push(osc);
  }

  let loopTimer: ReturnType<typeof setInterval> | null = null;
  let cursor = 0;

  function scheduleLoop() {
    const semis = profile.intervals[cursor % profile.intervals.length];
    const octaveShift = Math.floor(cursor / profile.intervals.length) % 2 === 0 ? 0 : 12;
    playNote(semitoneToFreq(profile.baseFreq, semis + octaveShift), profile.noteDurationMs, 0);
    // occasional harmony note
    if (cursor % 2 === 0) {
      const harmonySemis = profile.intervals[(cursor + 2) % profile.intervals.length];
      playNote(semitoneToFreq(profile.baseFreq / 2, harmonySemis), profile.noteDurationMs * 1.4, 0.3);
    }
    cursor += 1;
  }

  scheduleLoop();
  loopTimer = setInterval(scheduleLoop, profile.noteDurationMs * 0.7);

  return {
    stop: () => {
      stopped = true;
      if (loopTimer) clearInterval(loopTimer);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      setTimeout(() => {
        activeNodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            /* already stopped */
          }
        });
        ctx.close();
      }, 900);
    },
  };
}

const GUIDANCE_SCRIPTS: Record<Emotion, string[]> = {
  calm: [
    "This is a good moment. Let yourself stay in it a little longer.",
    "Notice how steady your breath is right now. That steadiness is yours to keep.",
  ],
  grief: [
    "What you lost mattered. It's alright to sit with that, for as long as you need.",
    "Grief moves in waves. This one will pass through you, and you'll still be here.",
  ],
  distress: [
    "You're safe right now, in this moment. Let your shoulders drop, just a little.",
    "Breathe in for four counts, hold, and let it go slowly. You've done this before.",
  ],
  anger: [
    "That frustration makes sense. Let it move through you without judgment.",
    "You don't have to solve this right now. Just breathe, and give it some space.",
  ],
  overwhelmed: [
    "You don't have to carry all of it at once. One small piece is enough for now.",
    "Everything can wait a few minutes. Right now, just this breath.",
  ],
};

export function pickGuidanceLine(emotion: Emotion): string {
  const lines = GUIDANCE_SCRIPTS[emotion];
  return lines[Math.floor(Math.random() * lines.length)];
}

export function speakGuidance(emotion: Emotion, onEnd?: () => void): void {
  if (!("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  const line = pickGuidanceLine(emotion);
  const utter = new SpeechSynthesisUtterance(line);
  utter.rate = 0.86;
  utter.pitch = 0.95;
  utter.volume = 0.9;
  utter.onend = () => onEnd?.();
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

/**
 * Speaks arbitrary text (e.g. a Gemini-generated conversational reply),
 * used by the "Spoken guidance" discussion flow in JournalClient.
 */
export function speakText(text: string, onEnd?: () => void): void {
  if (!("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.92;
  utter.pitch = 0.97;
  utter.volume = 0.9;
  utter.onend = () => onEnd?.();
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

export function stopSpeaking(): void {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
