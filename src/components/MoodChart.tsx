"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { EMOTION_COLORS, EMOTION_LABELS, type Emotion } from "@/lib/sentiment";
import type { MoodEntry } from "@/lib/db";

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function MoodChart({ entries }: { entries: MoodEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="flex h-56 flex-col items-center justify-center text-center">
        <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
          No entries yet. Your first journal entry will start your timeline.
        </p>
      </div>
    );
  }

  const data = entries.slice(-30).map((e) => ({
    day: formatDay(e.createdAt),
    intensity: e.intensity,
    emotion: e.emotion as Emotion,
  }));

  const lastEmotion = data[data.length - 1].emotion;

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={EMOTION_COLORS[lastEmotion]} stopOpacity={0.35} />
              <stop offset="100%" stopColor={EMOTION_COLORS[lastEmotion]} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 11, fill: "var(--ink-faint)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "var(--ink-faint)" }} axisLine={false} tickLine={false} width={24} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid var(--line)",
              fontSize: 12,
            }}
            formatter={(value, _name, props: { payload?: { emotion?: Emotion } }) => [
              `${value}/10`,
              EMOTION_LABELS[props.payload?.emotion ?? "calm"],
            ]}
          />
          <Area
            type="monotone"
            dataKey="intensity"
            stroke={EMOTION_COLORS[lastEmotion]}
            strokeWidth={2.5}
            fill="url(#moodFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
