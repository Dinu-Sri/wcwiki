import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Delete your wcWIKI account",
  description: "How to delete a wcWIKI account in the Android app or on the website.",
};

export default function AccountDeletionPage() {
  return (
    <>
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        <nav className="text-xs text-muted mb-6 flex items-center gap-1.5">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>›</span>
          <span className="text-foreground">Delete account</span>
        </nav>
        <h1 className="text-3xl font-bold text-foreground mb-2">Delete your account</h1>
        <p className="text-sm text-muted mb-8">
          Google Play requires a way to delete an account both in the app and on the web.
        </p>
        <div className="space-y-6 text-muted leading-relaxed text-sm">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">In the Android app</h2>
            <ol className="list-decimal pl-6 space-y-1">
              <li>Sign in</li>
              <li>Open <strong className="text-foreground">You → Settings → Delete account</strong></li>
              <li>Confirm</li>
            </ol>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">On the website</h2>
            <ol className="list-decimal pl-6 space-y-1">
              <li>
                Sign in at{" "}
                <Link href="/auth/login" className="text-primary hover:underline">
                  wcwiki.org
                </Link>
              </li>
              <li>
                Open{" "}
                <Link href="/profile/edit" className="text-primary hover:underline">
                  Profile → Delete my account
                </Link>
              </li>
              <li>Confirm</li>
            </ol>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">If you cannot sign in</h2>
            <p>
              Email{" "}
              <a className="text-primary hover:underline" href="mailto:contact@wcwiki.org">
                contact@wcwiki.org
              </a>{" "}
              from the address on the account. We will delete it.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">What is removed</h2>
            <p>
              Community paintings, comments, follows, saves, reports, login, and profile. Encyclopedia
              catalog edits may remain as public knowledge, attributed to a deleted member. Studio
              studies live on the phone and go away when you uninstall or sign out of a deleted
              account.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
