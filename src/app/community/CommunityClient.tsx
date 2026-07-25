"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import CrisisOverlay from "@/components/CrisisOverlay";
import { EMOTION_COLORS, EMOTION_LABELS, type Emotion } from "@/lib/sentiment";
import type { CommunityPost } from "@/lib/db";

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const EMOTIONS: Emotion[] = ["calm", "grief", "distress", "anger", "overwhelmed"];

export default function CommunityClient({ initialPosts }: { initialPosts: CommunityPost[] }) {
  const [posts, setPosts] = useState(initialPosts);
  const [content, setContent] = useState("");
  const [emotion, setEmotion] = useState<Emotion>("calm");
  const [showCrisis, setShowCrisis] = useState(false);
  const [posting, setPosting] = useState(false);

  async function handlePost() {
    if (!content.trim() || posting) return;
    setPosting(true);
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, emotion }),
    });
    const data = await res.json();
    setPosting(false);

    if (data.crisis) {
      setShowCrisis(true);
      setContent("");
      return;
    }
    if (data.post) {
      setPosts((prev) => [data.post, ...prev]);
      setContent("");
    }
  }

  return (
    <div className="mt-6">
      {showCrisis && <CrisisOverlay onDismiss={() => setShowCrisis(false)} />}

      <div className="card p-5">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Say what you're carrying. No one will know it's you."
          rows={3}
          maxLength={600}
          className="w-full resize-none rounded-xl border-0 p-1 text-[15px] outline-none"
          style={{ color: "var(--ink)" }}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {EMOTIONS.map((e) => (
              <button
                key={e}
                onClick={() => setEmotion(e)}
                className="rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  background: emotion === e ? EMOTION_COLORS[e] : "var(--surface-muted)",
                  color: emotion === e ? "white" : "var(--ink-muted)",
                }}
              >
                {EMOTION_LABELS[e]}
              </button>
            ))}
          </div>
          <button
            onClick={handlePost}
            disabled={!content.trim() || posting}
            className="btn-primary flex items-center gap-2 px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <Send size={14} />
            {posting ? "Sharing…" : "Share"}
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {posts.length === 0 && (
          <p className="py-8 text-center text-sm" style={{ color: "var(--ink-faint)" }}>
            No one has shared yet. Be the first.
          </p>
        )}
        {posts.map((post) => (
          <div key={post.id} className="card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: EMOTION_COLORS[(post.emotion as Emotion) || "calm"] }}
                />
                <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>
                  {post.pseudonym}
                </span>
              </div>
              <span className="text-xs" style={{ color: "var(--ink-faint)" }}>{timeAgo(post.createdAt)}</span>
            </div>
            <p className="mt-2.5 text-[15px] leading-relaxed" style={{ color: "var(--ink)" }}>
              {post.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
