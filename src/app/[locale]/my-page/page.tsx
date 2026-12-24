import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MyPageEditor } from "@/components/my-page/MyPageEditor";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your artist page", robots: { index: false, follow: false } };

export default async function MyPage() {
  const userId = (await auth())?.user?.id;
  if (!userId) redirect("/auth/login?callbackUrl=/my-page");
  const artist = await db.artist.findUnique({ where: { connectedUserId: userId }, select: { profile: { select: { publishedAt: true } } } });
  return (
    <>
      <Header />
      <main lang="en" className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
          {artist?.profile?.publishedAt ? <MyPageEditor /> : (
            <div className="space-y-3">
              <h1 className="text-2xl font-bold text-foreground">Your artist page</h1>
              {artist ? <p>Our staff are preparing your page. You can edit it here once it is public.</p> : (
                <>
                  <p>Your account does not keep an artist page. If there is a page about you, open it and choose “Claim this page”.</p>
                  <p><Link href="/artists" className="text-primary underline">Find your page</Link></p>
                </>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
