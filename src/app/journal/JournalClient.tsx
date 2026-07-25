"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Sparkles, Volume2, Music, Pause, Send, CircleAlert } from "lucide-react";
import BreathingOrb from "@/components/BreathingOrb";
import CrisisOverlay from "@/components/CrisisOverlay";
import { EMOTION_LABELS, type SentimentResult } from "@/lib/sentiment";
import {
  synthesizeAmbient,
  speakText,
  stopSpeaking,
  type AmbientHandle,
} from "@/lib/audioEngine";

type GenerationMode = "speech" | "music";
type ChatMessage = { role: "user" | "model"; text: string };

// Minimal ambient typing for the non-standard SpeechRecognition API.
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { results: { transcript: string }[][] }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export default function JournalClient() {
  const [text, setText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<SentimentResult | null>(null);
  const [showCrisis, setShowCrisis] = useState(false);
  const [mode, setMode] = useState<GenerationMode>("speech");
  const [voiceSupported, setVoiceSupported] = useState(false);

  // Ambient music state
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const ambientRef = useRef<AmbientHandle | null>(null);

  // Spoken-discussion (Gemini) state
  const [conversation, setConversation] = useState<ChatMessage[]>([]);
  const [conversationActive, setConversationActive] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [chatError, setChatError] = useState<{ message: string; noKey: boolean } | null>(null);
  const recordingTargetRef = useRef<"journal" | "reply">("journal");

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const w = window as unknown as {
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      SpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Impl = w.SpeechRecognition || w.webkitSpeechRecognition;
    setVoiceSupported(Boolean(Impl));
    return () => {
      ambientRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, isThinking]);

  function stopAllAudio() {
    ambientRef.current?.stop();
    ambientRef.current = null;
    stopSpeaking();
    setIsPlayingMusic(false);
    setIsSpeaking(false);
  }

  function toggleRecording(target: "journal" | "reply") {
    const w = window as unknown as {
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      SpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Impl = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Impl) return;

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    recordingTargetRef.current = target;
    const recognition = new Impl();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(" ");
      if (recordingTargetRef.current === "journal") {
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      } else {
        setReplyText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onend = () => setIsRecording(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  }

  async function handleReflect() {
    if (!text.trim() || isAnalyzing) return;
    stopAllAudio();
    setResult(null);
    setConversation([]);
    setConversationActive(false);
    setChatError(null);
    setIsAnalyzing(true);

    try {
      const res = await fetch("/api/sentiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data: SentimentResult = await res.json();
      setIsAnalyzing(false);

      if (data.crisisFlag) {
        setShowCrisis(true);
        fetch("/api/mood", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emotion: data.emotion, intensity: data.intensity, note: "", crisisFlag: true }),
        }).catch(() => {});
        return;
      }

      setResult(data);
      fetch("/api/mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emotion: data.emotion,
          intensity: data.intensity,
          note: text.slice(0, 140),
          crisisFlag: false,
        }),
      }).catch(() => {});
    } catch {
      setIsAnalyzing(false);
    }
  }

  // Sends the given user turn to /api/chat, speaks the reply, and keeps
  // the discussion open for another turn — repeats until the person
  // clicks Stop or a crisis is flagged.
  async function sendTurn(userMessage: string) {
    if (!result) return;
    const nextHistory: ChatMessage[] = [...conversation, { role: "user", text: userMessage }];
    setConversation(nextHistory);
    setReplyText("");
    setIsThinking(true);
    setChatError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextHistory, emotion: result.emotion }),
      });
      const data = await res.json();
      setIsThinking(false);

      if (data.crisisFlag) {
        stopAllAudio();
        setConversationActive(false);
        setShowCrisis(true);
        return;
      }

      if (!res.ok || data.error) {
        setChatError({ message: data.error || "Something went wrong.", noKey: data.code === "NO_API_KEY" });
        return;
      }

      setConversation((prev) => [...prev, { role: "model", text: data.reply }]);
      setIsSpeaking(true);
      speakText(data.reply, () => setIsSpeaking(false));
    } catch {
      setIsThinking(false);
      setChatError({ message: "Couldn't reach the conversation service.", noKey: false });
    }
  }

  function startDiscussion() {
    if (!result) return;
    stopAllAudio();
    setConversation([]);
    setConversationActive(true);
    sendTurn(text);
  }

  function handleReplySubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!replyText.trim() || isThinking || isSpeaking) return;
    sendTurn(replyText.trim());
  }

  function endDiscussion() {
    stopAllAudio();
    setConversationActive(false);
  }

  function handleGenerateMusic() {
    if (!result) return;
    stopAllAudio();
    ambientRef.current = synthesizeAmbient(result.emotion);
    setIsPlayingMusic(true);
  }

  function startNewEntry() {
    stopAllAudio();
    setResult(null);
    setText("");
    setConversation([]);
    setConversationActive(false);
    setChatError(null);
  }

  return (
    <div className="mt-6">
      {showCrisis && (
        <CrisisOverlay
          onDismiss={() => {
            setShowCrisis(false);
            setText("");
          }}
        />
      )}

      {!conversationActive && (
        <div className="card p-5">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type here, or tap the mic to speak…"
            rows={5}
            className="w-full resize-none rounded-xl border-0 p-1 text-[15px] outline-none"
            style={{ color: "var(--ink)" }}
          />
          <div className="mt-3 flex items-center justify-between">
            {voiceSupported ? (
              <button
                onClick={() => toggleRecording("journal")}
                className="flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-colors"
                style={{
                  background: isRecording ? "var(--crisis)" : "var(--surface-muted)",
                  color: isRecording ? "white" : "var(--teal-deep)",
                }}
              >
                {isRecording ? <Square size={14} /> : <Mic size={14} />}
                {isRecording ? "Stop recording" : "Speak instead"}
              </button>
            ) : (
              <span className="text-xs" style={{ color: "var(--ink-faint)" }}>
                Voice input isn&apos;t supported in this browser
              </span>
            )}

            <button
              onClick={handleReflect}
              disabled={!text.trim() || isAnalyzing}
              className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              <Sparkles size={15} />
              {isAnalyzing ? "Listening…" : "Reflect"}
            </button>
          </div>
        </div>
      )}

      {isAnalyzing && (
        <div className="mt-8 flex flex-col items-center justify-center py-6">
          <BreathingOrb emotion="calm" size={140} />
          <p className="mt-4 text-sm" style={{ color: "var(--ink-muted)" }}>
            Reading what you shared…
          </p>
        </div>
      )}

      {result && !isAnalyzing && !conversationActive && (
        <div className="mt-8 flex flex-col items-center py-4 text-center">
          <BreathingOrb emotion={result.emotion} size={180} active={isPlayingMusic} />
          <p className="mt-5 text-xs font-medium uppercase tracking-wide" style={{ color: "var(--ink-faint)" }}>
            It sounds like
          </p>
          <h2 className="font-display text-2xl" style={{ color: "var(--ink)" }}>
            {EMOTION_LABELS[result.emotion]}
          </h2>

          <div className="mt-6 flex rounded-full p-1" style={{ background: "var(--surface-muted)" }}>
            <button
              onClick={() => {
                setMode("speech");
                stopAllAudio();
              }}
              className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors"
              style={{
                background: mode === "speech" ? "var(--surface)" : "transparent",
                color: mode === "speech" ? "var(--teal-deep)" : "var(--ink-muted)",
                boxShadow: mode === "speech" ? "0 1px 3px rgba(0,0,0,0.06)" : "none",
              }}
            >
              <Volume2 size={14} /> Spoken guidance
            </button>
            <button
              onClick={() => {
                setMode("music");
                stopAllAudio();
              }}
              className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors"
              style={{
                background: mode === "music" ? "var(--surface)" : "transparent",
                color: mode === "music" ? "var(--teal-deep)" : "var(--ink-muted)",
                boxShadow: mode === "music" ? "0 1px 3px rgba(0,0,0,0.06)" : "none",
              }}
            >
              <Music size={14} /> Ambient soundscape
            </button>
          </div>

          <div className="mt-6">
            {mode === "speech" ? (
              <button onClick={startDiscussion} className="btn-primary px-6 py-3 text-sm font-semibold">
                Start talking it through
              </button>
            ) : !isPlayingMusic ? (
              <button onClick={handleGenerateMusic} className="btn-primary px-6 py-3 text-sm font-semibold">
                Generate soundscape
              </button>
            ) : (
              <button onClick={stopAllAudio} className="btn-secondary flex items-center gap-2 px-6 py-3 text-sm font-medium">
                <Pause size={15} /> Stop
              </button>
            )}
          </div>

          <button onClick={startNewEntry} className="mt-8 text-xs font-medium underline" style={{ color: "var(--ink-faint)" }}>
            Start a new entry
          </button>
        </div>
      )}

      {conversationActive && result && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BreathingOrb emotion={result.emotion} size={36} active={isSpeaking} />
              <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>
                Talking it through — {EMOTION_LABELS[result.emotion]}
              </span>
            </div>
            <button
              onClick={endDiscussion}
              className="btn-secondary flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
            >
              <Pause size={13} /> Stop
            </button>
          </div>

          <div className="card flex max-h-96 flex-col gap-3 overflow-y-auto p-5" style={{ minHeight: 200 }}>
            {conversation.map((m, i) => (
              <div
                key={i}
                className="max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed"
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  background: m.role === "user" ? "var(--bg-deep)" : "var(--surface-muted)",
                  color: "var(--ink)",
                  border: m.role === "model" ? "1px solid var(--line)" : "none",
                }}
              >
                {m.text}
              </div>
            ))}
            {isThinking && (
              <div
                className="max-w-[60%] self-start rounded-2xl px-4 py-2.5 text-sm"
                style={{ background: "var(--surface-muted)", color: "var(--ink-faint)" }}
              >
                …
              </div>
            )}
            <div ref={transcriptEndRef} />
          </div>

          {chatError && (
            <div
              className="mt-3 flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
              style={{ background: "var(--crisis-bg)", color: "var(--crisis)" }}
            >
              <CircleAlert size={16} className="mt-0.5 shrink-0" />
              <span>
                {chatError.noKey
                  ? "Ongoing discussion needs a Gemini API key. Add GEMINI_API_KEY to .env.local and restart the server — see README."
                  : chatError.message}
              </span>
            </div>
          )}

          <form onSubmit={handleReplySubmit} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={isSpeaking ? "Listening to the reply…" : "Type your reply, or use the mic…"}
              disabled={isThinking || isSpeaking}
              className="flex-1 rounded-full border px-4 py-2.5 text-sm outline-none disabled:opacity-60"
              style={{ borderColor: "var(--line)", background: "var(--surface)" }}
            />
            {voiceSupported && (
              <button
                type="button"
                onClick={() => toggleRecording("reply")}
                disabled={isThinking || isSpeaking}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50"
                style={{
                  background: isRecording ? "var(--crisis)" : "var(--surface-muted)",
                  color: isRecording ? "white" : "var(--teal-deep)",
                }}
                aria-label="Speak your reply"
              >
                {isRecording ? <Square size={15} /> : <Mic size={15} />}
              </button>
            )}
            <button
              type="submit"
              disabled={!replyText.trim() || isThinking || isSpeaking}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:opacity-50"
              style={{ background: "var(--teal)" }}
              aria-label="Send reply"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
