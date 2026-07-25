import { redirect } from "next/navigation";
import Link from "next/link";
import { NotebookPen, Users } from "lucide-react";
import { getCurrentUser, publicUser } from "@/lib/auth";
import { moodDb } from "@/lib/db";
import AppNav from "@/components/AppNav";
import MoodChart from "@/components/MoodChart";
import { EMOTION_LABELS, EMOTION_COLORS, type Emotion } from "@/lib/sentiment";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const me = publicUser(user);

  const entries = moodDb.forUser(user.id);
  const last7 = entries.filter(
    (e) => Date.now() - new Date(e.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000
  );
  const avgIntensity =
    last7.length > 0
      ? Math.round((last7.reduce((a, e) => a + e.intensity, 0) / last7.length) * 10) / 10
      : null;

  const emotionCounts: Record<string, number> = {};
  last7.forEach((e) => (emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1));
  const topEmotion = (Object.entries(emotionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    null) as Emotion | null;

  return (
    <div className="min-h-screen">
      <AppNav displayName={me.displayName} />

      <main className="mx-auto max-w-6xl px-5 py-8">
        <h1 className="font-display text-2xl" style={{ color: "var(--ink)" }}>
          {me.ghostMode ? "Welcome back." : `Welcome back, ${me.displayName}.`}
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Here&apos;s a quiet look at how the last week has gone.
        </p>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-medium" style={{ color: "var(--ink)" }}>Mood over time</h2>
              <span className="text-xs" style={{ color: "var(--ink-faint)" }}>Last 30 entries</span>
            </div>
            <div className="mt-4">
              <MoodChart entries={entries} />
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-6">
              <p className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>This week&apos;s average</p>
              <p className="font-display mt-1 text-3xl" style={{ color: "var(--ink)" }}>
                {avgIntensity ?? "—"}
                <span className="text-base font-normal" style={{ color: "var(--ink-faint)" }}>/10</span>
              </p>
            </div>
            <div className="card p-6">
              <p className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>Most common feeling</p>
              <div className="mt-2 flex items-center gap-2">
                {topEmotion ? (
                  <>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: EMOTION_COLORS[topEmotion] }}
                    />
                    <span className="font-display text-xl" style={{ color: "var(--ink)" }}>
                      {EMOTION_LABELS[topEmotion]}
                    </span>
                  </>
                ) : (
                  <span className="text-sm" style={{ color: "var(--ink-faint)" }}>Not enough data yet</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link
            href="/journal"
            className="card group flex items-center justify-between p-6 transition-transform hover:-translate-y-0.5"
          >
            <div>
              <h3 className="font-medium" style={{ color: "var(--ink)" }}>Write in your journal</h3>
              <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
                Get a generated voice of comfort or a soundscape for how you feel right now.
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors"
              style={{ background: "var(--teal)" }}
            >
              <NotebookPen size={17} color="white" />
            </div>
          </Link>

          <Link
            href="/community"
            className="card group flex items-center justify-between p-6 transition-transform hover:-translate-y-0.5"
          >
            <div>
              <h3 className="font-medium" style={{ color: "var(--ink)" }}>Visit Katha Karamu / Hittamu</h3>
              <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
                Read anonymous reflections from others, or share your own.
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{ background: "var(--lavender)" }}
            >
              <Users size={17} color="white" />
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
