import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for wcwiki.org and the wcWIKI Android app — what we collect, why, and how you can delete it.",
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        <nav className="text-xs text-muted mb-6 flex items-center gap-1.5">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>›</span>
          <span className="text-foreground">Privacy Policy</span>
        </nav>

        <h1 className="text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted mb-8">Last updated: 24 December 2026</p>

        <div className="space-y-8 text-muted leading-relaxed text-sm">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">1. Who we are</h2>
            <p>
              This policy covers the website <strong className="text-foreground">wcwiki.org</strong> and the
              Android app <strong className="text-foreground">wcWIKI</strong> (package{" "}
              <code>org.wcwiki.app</code>), together the “Services”.
            </p>
            <p className="mt-2">
              The Services are developed and operated by <strong className="text-foreground">Dr. Dinu Sri
              Madusanka</strong>. Development is self-funded through{" "}
              <strong className="text-foreground">Clossyan Technologies Pvt Ltd</strong>. The Android app is
              published on Google Play under Dr. Dinu Sri Madusanka’s personal developer account.
            </p>
            <p className="mt-2">
              Privacy, child-safety, and community reports:{" "}
              <a className="text-primary hover:underline" href="mailto:contact@wcwiki.org">
                contact@wcwiki.org
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">2. What the app and site do</h2>
            <p>
              wcWIKI is a watercolor encyclopedia. People can browse artists, paintings, articles, and painting
              references; study a reference in Studio; publish a finished painting; follow other members; vote
              (appreciate); save work; and leave comments. Encyclopedia catalog pages are editorial. Community
              paintings, comments, follows, and member profiles are user-generated content.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">3. Information we collect</h2>
            <h3 className="text-base font-medium text-foreground mt-3 mb-1">Account</h3>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Name, email, username, password hash (we never store a raw password)</li>
              <li>Optional profile: bio, country, website, specializations, start year, photo (Google sign-in)</li>
              <li>Role (member, editor, community admin, and similar staff flags)</li>
            </ul>
            <h3 className="text-base font-medium text-foreground mt-3 mb-1">Community and Studio</h3>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Photos you pick to publish as a painting (stored as optimized images)</li>
              <li>Titles, notes, comments, follows, appreciates, saves, and reports you submit</li>
              <li>
                Studio studies and projects on the Android device only, in a folder for the signed-in account.
                They do not upload unless you publish a painting.
              </li>
              <li>A sign-in token on the device (Android) or session cookie (website)</li>
            </ul>
            <h3 className="text-base font-medium text-foreground mt-3 mb-1">Artist pages</h3>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                If you claim a page about you: the proof you choose, the address you give, and your messages. Only our staff see these and your
                account email.
              </li>
              <li>
                If we verify you: the statement, links, contact, workshops, and paintings you add. These are public. A contact email you add can be
                seen by anyone, so use one you are happy to share.
              </li>
              <li>What you changed on your page and when, so that a change can be undone</li>
            </ul>
            <h3 className="text-base font-medium text-foreground mt-3 mb-1">Technical</h3>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>IP address, browser or app version, pages or screens used, and search queries — to run and secure the Services</li>
              <li>No advertising identifiers. We do not sell data. We do not show ads.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">4. Why we use it</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Create and sign you in to an account (app functionality)</li>
              <li>Show public member profiles and community paintings you choose to publish</li>
              <li>Let you follow, comment, save, report, and block</li>
              <li>Moderate reports, hide content, and suspend accounts that break the guidelines</li>
              <li>Improve search and keep the encyclopedia accurate</li>
              <li>Comply with law, including child-safety reports if we obtain actual knowledge of CSAM</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">5. Sharing</h2>
            <p>We do not sell or rent personal information. We share only as follows:</p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                <strong className="text-foreground">Public by design:</strong> name, username, profile photo,
                bio, published paintings, comments, and who you follow are visible to other members.
              </li>
              <li>
                <strong className="text-foreground">Google:</strong> if you sign in with Google, Google receives
                the OAuth request. We receive your Google name, email, and avatar.
              </li>
              <li>
                <strong className="text-foreground">Hosting:</strong> the site runs on our VPS; images for
                community and encyclopedia media are stored on Cloudflare R2. Traffic is HTTPS only.
              </li>
              <li>
                <strong className="text-foreground">Google Play:</strong> Google processes installs, crash
                reports you opt into via the Play app, and the store listing. We do not use Firebase Analytics
                or advertising SDKs in the app.
              </li>
              <li>
                <strong className="text-foreground">Legal:</strong> if required by law, or to report confirmed
                child sexual abuse material to NCMEC or the relevant authority.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">6. Photos and device permissions</h2>
            <p>
              The Android app uses the system photo picker when you choose a file for Studio or to publish. It
              does not require Camera, Microphone, or all-files storage access. Photos stay on the device unless
              you publish.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">7. Retention</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Account and public community posts stay until you delete them or we remove them for policy reasons</li>
              <li>Reports are kept long enough to review and document the decision</li>
              <li>
                Claims stay with your account, so that we can check who may edit an artist page. Paintings you remove from your artist page, or
                leave behind when you no longer keep it, are deleted after about 30 days
              </li>
              <li>Session tokens expire; refresh tokens can be revoked on sign-out</li>
              <li>Server logs are kept only as needed for security and operations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">8. Your rights and deletion</h2>
            <p>You can access and edit your profile in the app (You → profile) and on the website.</p>
            <p className="mt-2">
              Delete the account in the Android app: <strong className="text-foreground">Settings → Delete
              account</strong>. On the website: Profile edit → Delete my account, or email contact@wcwiki.org.
            </p>
            <p className="mt-2">
              Deletion removes community paintings, comments, follows, saves, reports you filed, artist claims and what
              you added to your artist page, login, and
              profile. Encyclopedia catalog edits may remain as public knowledge, attributed to a “Deleted
              member”. Studio files on the phone are removed when you uninstall the app or we clear that
              account’s local folder after sign-out of a deleted user.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">9. Children</h2>
            <p>
              The Services are not directed to children under 13. You must be at least 13 to create an account.
              We do not knowingly collect personal information from children under 13. If we learn that we have,
              we will delete it. The app is not enrolled in Designed for Families and contains no ads.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">10. Security</h2>
            <p>
              HTTPS in transit, hashed passwords, access-controlled admin tools, and per-account Studio files on
              the device. No method of transmission is perfectly secure.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">11. International users</h2>
            <p>
              Servers may be located outside your country. By using the Services you understand that information
              is processed where we operate. If you are in the EEA/UK you may request access, correction, deletion,
              or a copy of your data at contact@wcwiki.org.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">12. Changes</h2>
            <p>
              We will post updates on this page and change the date above. Continued use after an update means
              you accept the revised policy.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">13. Contact / child-safety point of contact</h2>
            <p>
              Dr. Dinu Sri Madusanka
              <br />
              wcWIKI / Clossyan Technologies Pvt Ltd (funding)
              <br />
              Email:{" "}
              <a className="text-primary hover:underline" href="mailto:contact@wcwiki.org">
                contact@wcwiki.org
              </a>
            </p>
            <p className="mt-2">
              Related:{" "}
              <Link href="/terms" className="text-primary hover:underline">
                Terms of Use
              </Link>{" "}
              ·{" "}
              <Link href="/community-guidelines" className="text-primary hover:underline">
                Community Guidelines
              </Link>{" "}
              ·{" "}
              <Link href="/child-safety" className="text-primary hover:underline">
                Child Safety
              </Link>{" "}
              ·{" "}
              <Link href="/account-deletion" className="text-primary hover:underline">
                Delete account
              </Link>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
