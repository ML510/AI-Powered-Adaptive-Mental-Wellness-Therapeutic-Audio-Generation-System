import { redirect } from "next/navigation";
import { getCurrentUser, publicUser } from "@/lib/auth";
import { communityDb } from "@/lib/db";
import AppNav from "@/components/AppNav";
import CommunityClient from "./CommunityClient";

export default async function CommunityPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const me = publicUser(user);
  const posts = communityDb.recent();

  return (
    <div className="min-h-screen">
      <AppNav displayName={me.displayName} />
      <main className="mx-auto max-w-2xl px-5 py-8">
        <h1 className="font-display text-2xl" style={{ color: "var(--ink)" }}>Katha Karamu / Hittamu</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          &ldquo;Let&apos;s talk / let&apos;s sit together.&rdquo; Share anonymously. Nothing here is linked back to your account.
        </p>
        <CommunityClient initialPosts={posts} />
      </main>
    </div>
  );
}
