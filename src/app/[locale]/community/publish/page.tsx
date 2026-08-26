import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublishForm } from "@/components/community/PublishForm";

export const metadata: Metadata = {
  title: "Share a painting",
  description: "Publish a finished watercolor to the wcWIKI community. It appears on the website and in the app.",
};

export default function CommunityPublishPage() {
  return (
    <>
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <nav className="text-xs text-muted mb-4 flex items-center gap-1.5">
          <Link href="/community" className="hover:text-primary">
            Community
          </Link>
          <span>&gt;</span>
          <span className="text-foreground">Share</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Share your painting</h1>
        <p className="text-sm text-muted mb-8 max-w-xl">
          Publish a finished watercolor. Studio studies stay private until you choose to share. The same post shows in the Android app on this account.
        </p>
        <PublishForm />
      </main>
      <Footer />
    </>
  );
}
