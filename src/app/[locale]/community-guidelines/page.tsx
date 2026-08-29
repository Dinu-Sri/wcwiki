import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Community Guidelines",
  description: "Rules for paintings, comments, follows, reports, and blocks on wcWIKI.",
};

export default function CommunityGuidelinesPage() {
  return (
    <>
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        <nav className="text-xs text-muted mb-6 flex items-center gap-1.5">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>›</span>
          <span className="text-foreground">Community Guidelines</span>
        </nav>
        <h1 className="text-3xl font-bold text-foreground mb-2">Community Guidelines</h1>
        <p className="text-sm text-muted mb-8">Last updated: 27 August 2026</p>
        <div className="space-y-6 text-muted leading-relaxed text-sm">
          <p>
            wcWIKI Community is for sharing watercolor studies and finished paintings. You must accept these
            guidelines, the{" "}
            <Link href="/terms" className="text-primary hover:underline">
              Terms of Use
            </Link>
            , and the{" "}
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>{" "}
            before you publish or comment.
          </p>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">Not allowed</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Child sexual abuse or exploitation material of any kind — zero tolerance</li>
              <li>Sexually explicit content, especially involving anyone who appears to be a minor</li>
              <li>Harassment, hate, threats, bullying, or impersonation</li>
              <li>Spam, scams, or misleading posts</li>
              <li>Uploading someone else’s painting as your own, or copyright-infringing files</li>
              <li>Illegal content</li>
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">How you keep the community safe</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                <strong className="text-foreground">Report</strong> a painting, a comment, or a member from
                that screen in the app or on the website.
              </li>
              <li>
                <strong className="text-foreground">Block</strong> a member. You will not see their posts, and
                you will not follow each other.
              </li>
              <li>There is no private chat or direct messages.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">What we do with reports</h2>
            <p>
              Community admins review an open queue. They can hide a painting, delete a comment, dismiss a
              report, or suspend an account (which hides that member’s public paintings). Confirmed CSAM is
              removed and reported to NCMEC or the relevant authority. Child-safety contact:{" "}
              <a className="text-primary hover:underline" href="mailto:contact@wcwiki.org">
                contact@wcwiki.org
              </a>
              .
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">Age</h2>
            <p>You must be 13 or older. The Services are not directed to children under 13.</p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
