import { EMOTION_COLORS, type Emotion } from "@/lib/sentiment";

export default function BreathingOrb({
  emotion = "calm",
  size = 220,
  active = true,
}: {
  emotion?: Emotion;
  size?: number;
  active?: boolean;
}) {
  const color = EMOTION_COLORS[emotion];
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div
        className="absolute rounded-full drift"
        style={{
          width: size * 0.9,
          height: size * 0.9,
          background: `radial-gradient(circle at 35% 30%, ${color}55, transparent 70%)`,
        }}
      />
      <div
        className={`absolute rounded-full ${active ? "breathing-orb" : ""}`}
        style={{
          width: size * 0.72,
          height: size * 0.72,
          background: `radial-gradient(circle at 38% 32%, ${color}CC, ${color}66 70%)`,
          boxShadow: `0 0 ${size * 0.25}px ${color}44`,
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          width: size * 0.3,
          height: size * 0.3,
          background: `radial-gradient(circle, #ffffffaa, transparent 75%)`,
        }}
      />
    </div>
  );
}
