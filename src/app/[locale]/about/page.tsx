import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ABOUT_SITE, FOUNDED, HOW_CHECKED, REUSE } from "@/lib/site";

export const metadata = {
  title: "About",
  description: ABOUT_SITE,
  alternates: { canonical: `${process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org"}/about` },
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-10">
          <h1 className="text-3xl font-bold text-foreground mb-6">About wcWIKI</h1>

          <div className="prose prose-sm max-w-none text-muted space-y-4">
            <p>
              wcWIKI is a community-driven encyclopedia devoted only to watercolor painting, founded in {FOUNDED}.
              To our knowledge, it is the first open encyclopedia to bring watercolor painters, paintings, articles
              and free reference photos together in one place.
              Our mission is to document, celebrate, and preserve the knowledge of watercolor art —
              from classic masters to contemporary creators around the world.
            </p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-3">Our Mission</h2>
            <p>
              We believe watercolor art deserves a comprehensive, freely accessible knowledge base.
              wcWIKI aims to be the Wikipedia of watercolor — a place where artists, students, collectors,
              and enthusiasts can discover, learn, and contribute.
            </p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-3">Community-Driven</h2>
            <p>
              Like Wikipedia, wcWIKI is built by its community. Registered users with Editor access
              can suggest edits to any artist profile, painting entry, or article. All changes go through
              a review process to maintain quality and accuracy.
            </p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-3">How we check what we publish</h2>
            <ul className="list-disc space-y-1 pl-5">{HOW_CHECKED.map((line) => <li key={line}>{line}</li>)}</ul>
            <p>If you find a mistake, please tell us.</p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-3">Using what you find here</h2>
            <ul className="list-disc space-y-1 pl-5">{REUSE.map((line) => <li key={line}>{line}</li>)}</ul>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-3">Who runs wcWIKI</h2>
            <p>
              wcWIKI is developed by Dr. Dinu Sri Madusanka and funded through Clossyan Technologies
              Pvt Ltd. The Android app is listed on Google Play under that personal developer account.
              Community paintings, comments, and follows are moderated: members can report and block, and
              community admins can hide work or suspend accounts. Contact: contact@wcwiki.org.
            </p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-3">Educational Use</h2>
            <p>
              All artworks featured on wcWIKI are displayed for educational and informational purposes only.
              Full credit and attribution are given to the respective artists. If you are an artist and
              would like your work removed or updated, please contact us.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
