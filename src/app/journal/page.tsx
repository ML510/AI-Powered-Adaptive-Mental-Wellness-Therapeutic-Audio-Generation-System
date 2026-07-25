import { redirect } from "next/navigation";
import { getCurrentUser, publicUser } from "@/lib/auth";
import AppNav from "@/components/AppNav";
import JournalClient from "./JournalClient";

export default async function JournalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const me = publicUser(user);

  return (
    <div className="min-h-screen">
      <AppNav displayName={me.displayName} />
      <main className="mx-auto max-w-2xl px-5 py-8">
        <h1 className="font-display text-2xl" style={{ color: "var(--ink)" }}>What&apos;s on your mind?</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Write it out, or record your voice. Hemin will listen and respond.
        </p>
        <JournalClient />
      </main>
    </div>
  );
}
