"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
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
          <h1 className="font-display text-xl" style={{ color: "var(--ink)" }}>Welcome back</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>Glad you're here.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                style={{ borderColor: "var(--line)", background: "var(--surface)" }}
              />
            </div>

            {error && <p className="text-sm" style={{ color: "var(--crisis)" }}>{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm font-semibold disabled:opacity-60">
              {loading ? "Signing in…" : "Log in"}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-sm" style={{ color: "var(--ink-muted)" }}>
          New here?{" "}
          <Link href="/signup" className="font-medium" style={{ color: "var(--teal)" }}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}
