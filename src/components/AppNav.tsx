"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, NotebookPen, Users, LogOut, Leaf } from "lucide-react";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/journal", label: "Journal", icon: NotebookPen },
  { href: "/community", label: "Katha Karamu", icon: Users },
];

export default function AppNav({ displayName }: { displayName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{ borderColor: "var(--line)", background: "rgba(241,246,247,0.85)" }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full"
            style={{ background: "var(--teal)" }}
          >
            <Leaf size={16} color="white" />
          </div>
          <span className="font-display text-lg" style={{ color: "var(--teal-deep)" }}>
            Hemin
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors"
                style={{
                  color: isActive ? "white" : "var(--ink-muted)",
                  background: isActive ? "var(--teal)" : "transparent",
                }}
              >
                <Icon size={15} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
          <button
            onClick={logout}
            className="ml-1 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium hover:bg-black/5"
            style={{ color: "var(--ink-muted)" }}
            aria-label="Log out"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">{displayName}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
