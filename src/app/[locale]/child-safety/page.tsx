import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Child Safety Standards",
  description:
    "wcWIKI publicly prohibits child sexual abuse and exploitation (CSAE) and how we take action.",
};

export default function ChildSafetyPage() {
  return (
    <>
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        <nav className="text-xs text-muted mb-6 flex items-center gap-1.5">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>›</span>
          <span className="text-foreground">Child Safety</span>
        </nav>
        <h1 className="text-3xl font-bold text-foreground mb-2">Child Safety Standards</h1>
        <p className="text-sm text-muted mb-8">Last updated: 27 August 2026</p>
        <div className="space-y-6 text-muted leading-relaxed text-sm">
          <p>
            wcWIKI (the website and the Android app) strictly prohibits child sexual abuse and
            exploitation (CSAE), including child sexual abuse material (CSAM). This page is our
            publicly available standard for Google Play’s Child Safety Standards policy.
          </p>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">What is prohibited</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Creating, uploading, sharing, or soliciting CSAM or any sexual content involving minors</li>
              <li>Grooming, sexualization of minors, or content that facilitates the exploitation of children</li>
              <li>Any attempt to use Community, comments, or profiles for those purposes</li>
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">Age</h2>
            <p>
              You must be at least 13 to create an account. The Services are not directed to children
              under 13 and are not enrolled in Designed for Families.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">How to report</h2>
            <p>
              In the Android app and on the website you can report a painting, a comment, or a member.
              Choose the reason <strong className="text-foreground">Child safety</strong> when that is
              the issue. You can also email the child-safety contact below.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">What we do</h2>
            <p>
              When we obtain actual knowledge of CSAM or CSAE we remove the content, suspend the
              account, and report it to the National Center for Missing &amp; Exploited Children
              (NCMEC) or the relevant regional authority. Community admins use the same report queue
              as other policy violations.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">Child-safety point of contact</h2>
            <p>
              Dr. Dinu Sri Madusanka
              <br />
              Email:{" "}
              <a className="text-primary hover:underline" href="mailto:contact@wcwiki.org">
                contact@wcwiki.org
              </a>
            </p>
            <p className="mt-2">
              Related:{" "}
              <Link href="/community-guidelines" className="text-primary hover:underline">
                Community Guidelines
              </Link>{" "}
              ·{" "}
              <Link href="/terms" className="text-primary hover:underline">
                Terms
              </Link>{" "}
              ·{" "}
              <Link href="/privacy" className="text-primary hover:underline">
                Privacy
              </Link>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
