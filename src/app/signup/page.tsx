"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, Ghost } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [ghostMode, setGhostMode] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, displayName, ghostMode }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Something went wrong.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "var(--teal)" }}>
            <Leaf size={16} color="white" />
          </div>
          <span className="font-display text-lg" style={{ color: "var(--teal-deep)" }}>Hemin</span>
        </Link>

        <div className="card p-7">
          <h1 className="font-display text-xl" style={{ color: "var(--ink)" }}>Create your space</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
            Everything you write here stays private to you.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {!ghostMode && (
              <div>
                <label className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
                  Display name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="What should we call you?"
                  className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--line)", background: "var(--surface)" }}
                />
              </div>
            )}
            <div>
              <label className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                style={{ borderColor: "var(--line)", background: "var(--surface)" }}
              />
            </div>
            <div>
              <label className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                style={{ borderColor: "var(--line)", background: "var(--surface)" }}
              />
            </div>

            <label
              className="flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3"
              style={{ background: "var(--surface-muted)" }}
            >
              <input
                type="checkbox"
                checked={ghostMode}
                onChange={(e) => setGhostMode(e.target.checked)}
                className="h-4 w-4"
              />
              <Ghost size={16} color="var(--teal-deep)" />
              <span className="text-sm" style={{ color: "var(--ink)" }}>
                Ghost mode — use Hemin under complete anonymity
              </span>
            </label>

            {error && (
              <p className="text-sm" style={{ color: "var(--crisis)" }}>{error}</p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm font-semibold disabled:opacity-60">
              {loading ? "Creating your space…" : "Create account"}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-sm" style={{ color: "var(--ink-muted)" }}>
          Already have an account?{" "}
          <Link href="/login" className="font-medium" style={{ color: "var(--teal)" }}>Log in</Link>
        </p>
      </div>
    </div>
  );
}
