"use client";

import { Phone, X } from "lucide-react";
import { SRI_LANKA_CRISIS_RESOURCES } from "@/lib/crisisResources";

export default function CrisisOverlay({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(36, 52, 58, 0.55)" }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="crisis-title"
    >
      <div
        className="w-full max-w-lg rounded-3xl p-8 md:p-10 shadow-2xl"
        style={{ background: "var(--crisis-bg)", border: "1px solid #E9C9BE" }}
      >
        <div className="flex items-start justify-between gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
            style={{ background: "var(--crisis)" }}
          >
            <Phone size={22} color="white" />
          </div>
          <button
            onClick={onDismiss}
            aria-label="Close"
            className="rounded-full p-1.5 hover:bg-black/5"
          >
            <X size={20} color="var(--ink-muted)" />
          </button>
        </div>

        <h2
          id="crisis-title"
          className="font-display mt-5 text-2xl md:text-[28px] leading-snug"
          style={{ color: "var(--crisis)" }}
        >
          Let's pause here for a moment.
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed" style={{ color: "var(--ink)" }}>
          What you shared sounds really heavy, and you don&apos;t have to carry it
          alone. Trained people are available right now, free of charge, to
          talk it through with you.
        </p>

        <div className="mt-6 space-y-3">
          {SRI_LANKA_CRISIS_RESOURCES.map((r) => (
            <a
              key={r.name}
              href={`tel:${r.phone.replace(/\s+/g, "")}`}
              className="flex items-center justify-between rounded-2xl px-5 py-4 transition-colors"
              style={{ background: "var(--surface)", border: "1px solid #E9C9BE" }}
            >
              <div>
                <div className="font-medium" style={{ color: "var(--ink)" }}>
                  {r.name}
                  {r.localName ? (
                    <span style={{ color: "var(--ink-muted)" }}> · {r.localName}</span>
                  ) : null}
                </div>
                <div className="text-sm mt-0.5" style={{ color: "var(--ink-muted)" }}>
                  {r.description}
                </div>
              </div>
              <div
                className="font-mono text-base font-medium shrink-0 pl-4"
                style={{ color: "var(--crisis)" }}
              >
                {r.phone}
              </div>
            </a>
          ))}
        </div>

        <p className="mt-6 text-xs leading-relaxed" style={{ color: "var(--ink-faint)" }}>
          If there is immediate danger to your life, please contact local
          emergency services right away. This screen will stay available
          whenever you need it — nothing you wrote here is shared publicly.
        </p>
      </div>
    </div>
  );
}
