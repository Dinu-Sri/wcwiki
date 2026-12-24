import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import styles from "@/components/artist-profile/artist-profile.module.css";
import { ClaimForm } from "@/components/artist-profile/ClaimForm";
import { display } from "@/components/artist-profile/fonts";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { claimArtist, claimCode, claimOptions, isLivingArtist } from "@/lib/profiles/claims";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Claim your page", robots: { index: false, follow: false } };

const STEPS = [
  ["You send proof", "It takes about five minutes."],
  ["We check it", "A member of staff compares it with your public accounts."],
  ["Your page is verified", "Add paintings, workshops, links and a way to contact you."],
];

export default async function ClaimPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = await db.artist.findUnique({ where: { slug }, select: claimArtist });
  if (!artist) notFound();
  const userId = (await auth())?.user?.id;
  const back = `/artists/${slug}`;

  let content: ReactNode;
  if (artist.connectedUserId) {
    content = artist.connectedUserId === userId
      ? <><p>This page is verified and you keep it.</p><Link href="/my-page" className={styles.primary}>Edit your page</Link></>
      : <p>This page is already verified. If you think someone else claimed it in your name, use &quot;Report a mistake&quot; on the page.</p>;
  } else if (!isLivingArtist(artist)) {
    content = <p>This page is about a historical artist, so it cannot be claimed.</p>;
  } else if (!userId) {
    redirect(`/auth/login?callbackUrl=${encodeURIComponent(`${back}/claim`)}`);
  } else {
    const [options, claim, other] = await Promise.all([
      claimOptions(),
      db.artistClaim.findUnique({
        where: { artistId_userId: { artistId: artist.id, userId } }, select: { status: true, proof: true, code: true, reviewNote: true },
      }),
      db.artist.findUnique({ where: { connectedUserId: userId }, select: { name: true } }),
    ]);
    content = other
      ? <p>Your account already keeps the page of {other.name}. One account can keep one page.</p>
      : <ClaimForm artistId={artist.id} code={claimCode(userId, artist.id)} options={options} claim={claim} />;
  }

  return (
    <>
      <Header />
      <main lang="en" className={`${styles.page} ${display.variable}`}>
        <div className={`${styles.wrap} ${styles.block} ${styles.claimPage}`}>
          <div className={styles.claimIntro}>
            <Link href={back}>Back to {artist.name}</Link>
            <h1 className={styles.claimTitle}>Claim your page</h1>
            <p className={styles.lead}>Show us you are {artist.name}. Once we confirm it, you can keep the page up to date and the public cannot edit it.</p>
            <ol className={styles.steps}>
              {STEPS.map(([title, text], index) => (
                <li key={title}><span className={styles.year} aria-hidden>{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>
              ))}
            </ol>
          </div>
          <div className={styles.claimBox}>{content}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
