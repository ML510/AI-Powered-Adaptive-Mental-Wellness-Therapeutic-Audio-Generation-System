import Link from "next/link";
import { Leaf, MessageCircleHeart, LineChart, ShieldCheck, Users } from "lucide-react";
import BreathingOrb from "@/components/BreathingOrb";

export default function Home() {
  return (
    <div className="min-h-screen overflow-hidden">
      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "var(--teal)" }}>
            <Leaf size={16} color="white" />
          </div>
          <span className="font-display text-lg" style={{ color: "var(--teal-deep)" }}>Hemin</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-secondary px-4 py-2 text-sm font-medium">Log in</Link>
          <Link href="/signup" className="btn-primary px-4 py-2 text-sm font-medium">Get started</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-5 pb-20 pt-10 md:pt-16">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <span
              className="inline-block rounded-full px-3 py-1 text-xs font-medium tracking-wide"
              style={{ background: "var(--surface)", color: "var(--teal-deep)", border: "1px solid var(--line)" }}
            >
              hemin (හෙමින්) — Sinhala for &ldquo;slowly, gently&rdquo;
            </span>
            <h1 className="font-display mt-5 text-[42px] leading-[1.08] md:text-[56px]" style={{ color: "var(--ink)" }}>
              Say what&apos;s heavy.
              <br />
              <span style={{ color: "var(--teal)" }}>Hear it soften.</span>
            </h1>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              Write or speak what you&apos;re carrying. Hemin listens for the
              feeling underneath it and generates a spoken word of comfort or
              a calming soundscape, shaped to that exact moment.
            </p>
            <div className="mt-8 flex items-center gap-3">
              <Link href="/signup" className="btn-primary px-6 py-3 text-sm font-semibold">
                Begin, privately
              </Link>
              <Link href="/login" className="btn-secondary px-6 py-3 text-sm font-medium">
                I already have an account
              </Link>
            </div>
            <p className="mt-4 text-xs" style={{ color: "var(--ink-faint)" }}>
              Free to use · Ghost mode available · Built with crisis-safe design
            </p>
          </div>

          <div className="relative flex items-center justify-center py-10">
            <div
              className="absolute h-72 w-72 rounded-full drift"
              style={{ background: "radial-gradient(circle, var(--teal-soft)55, transparent 70%)" }}
            />
            <BreathingOrb emotion="calm" size={260} />
          </div>
        </div>
      </section>

      {/* Pillars — mirrors the five core pillars in the brief */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <h2 className="font-display text-2xl" style={{ color: "var(--ink)" }}>Five quiet tools, one steady place.</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: MessageCircleHeart,
              title: "Generated speech & music",
              body: "Tell Hemin what's going on. It replies with soft spoken guidance or an ambient soundscape shaped to how you feel.",
            },
            {
              icon: Leaf,
              title: "Emotion detection",
              body: "Your words are read for the feeling underneath — grief, distress, anger, or being overwhelmed — not just the topic.",
            },
            {
              icon: LineChart,
              title: "Mood tracker",
              body: "A quiet, private timeline of how you've been, day to day and week to week.",
            },
            {
              icon: Users,
              title: "Katha Karamu / Hittamu",
              body: "An anonymous space to say something out loud and read what others are carrying too.",
            },
            {
              icon: ShieldCheck,
              title: "Crisis redirection",
              body: "If what you write signals real danger, Hemin pauses everything and surfaces real, local help immediately.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="card p-6">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{ background: "var(--bg-deep)" }}
              >
                <Icon size={16} color="var(--teal-deep)" />
              </div>
              <h3 className="mt-4 font-medium" style={{ color: "var(--ink)" }}>{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>{body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t px-5 py-8 text-center text-xs" style={{ borderColor: "var(--line)", color: "var(--ink-faint)" }}>
        Hemin is a support tool, not a substitute for professional care. If you&apos;re in immediate danger, contact local emergency services.
      </footer>
    </div>
  );
}
