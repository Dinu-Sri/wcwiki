import { Libre_Caslon_Display } from "next/font/google";
import Link from "next/link";
import { Fragment } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import type { LivePage } from "@/lib/profiles/load";
import type { PublishedProfile } from "@/lib/profiles/published";
import { factText, formatDate, keyFacts, timeline } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { careerParts, CareerSections, careerTitle, pressTitle } from "./CareerSections";
import { ProfileHero } from "./ProfileHero";
import { ProfilePaintings } from "./ProfilePaintings";
import { ProfileSources } from "./ProfileSources";
import { ReportForm } from "./ReportForm";
import { Cites, FactSources, Paragraphs } from "./SourcedText";

const display = Libre_Caslon_Display({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });

const FACT_NAMES: Partial<Record<string, string>> = {
  NAME: "Full name", BIRTH: "Born", DEATH: "Died", NATIONALITY: "Nationality", RESIDENCE: "Based in", TRAINING: "Training",
  MEMBERSHIP: "Membership", AWARD: "Award", EXHIBITION: "Exhibition", COLLECTION: "Collection", BOOK: "Book", PRESS: "Press",
  TEACHING: "Teaching", TECHNIQUE: "Technique", EVENT: "Event", LINK: "Link",
};
/** Dates from sources that disagree are typed as "1776" or "1776-05-02". */
const otherText = (value: string) => (/^\d{4}(-\d{2}){0,2}$/.test(value) ? formatDate(value) : value);

function sectionsOf(copy: PublishedProfile, events: number) {
  const career = careerParts(copy);
  return [
    ["biography", copy.kind === "LIVING" ? "About" : "Biography"],
    ["paintings", copy.images.some((image) => image.role === "PAINTING") && "Paintings"],
    ["timeline", events > 0 && "Timeline"],
    ["career", careerTitle(career)],
    ["teaching", career.teaching.length > 0 && "Teaching"],
    ["press", pressTitle(career)],
    ["questions", copy.questions.length > 0 && "Questions"],
    ["sources", "Sources"],
  ].filter((item): item is [string, string] => !!item[1]);
}

export function ArtistProfilePage({ page, preview }: { page: LivePage; preview?: boolean }) {
  const { profile: copy, slug } = page;
  const facts = keyFacts(copy);
  const events = timeline(copy);
  const disputed = copy.facts.filter((fact) => fact.result === "DISPUTED");

  return (
    <>
      <Header />
      <main lang="en" className={`${styles.page} ${display.variable}`}>
        {preview ? <p className={styles.preview}>Preview. Visitors cannot see this version.</p> : null}
        {page.claimable ? (
          <div className={styles.sand}>
            <div className={`${styles.wrap} ${styles.claim}`}>
              <p><strong>Is this you?</strong> wcWIKI staff wrote this page from public sources. Claim it to correct it and add your own work.</p>
              {preview ? null : <Link href={`/artists/${slug}/claim`} className={styles.primary}>Claim this page</Link>}
            </div>
          </div>
        ) : null}

        <ProfileHero page={page} />

        <div className={styles.bar}>
          <nav aria-label="On this page" className={styles.wrap}>
            {sectionsOf(copy, events.length).map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
          </nav>
        </div>

        <section id="biography" className={`${styles.wrap} ${styles.block} ${styles.life}`}>
          <article className={styles.prose}>
            <h2 className={styles.heading}>{copy.kind === "LIVING" ? "About the artist" : "Biography"}</h2>
            {copy.biography.map((section, index) => (
              <Fragment key={index}>
                <h3 className={styles.subheading}>{section.heading}</h3>
                <Paragraphs text={section.text} />
              </Fragment>
            ))}
          </article>
          {facts.length ? (
            <aside aria-label="Key facts" className={styles.facts}>
              <h2>Key facts</h2>
              <dl>
                {facts.map(({ label, items }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    {items.map(({ text, href, fact }) => (
                      <dd key={fact.id}>{href ? <a href={href} rel="noopener">{text}</a> : text}<FactSources fact={fact} /></dd>
                    ))}
                  </div>
                ))}
              </dl>
            </aside>
          ) : null}
        </section>

        <ProfilePaintings page={page} preview={preview} />

        {events.length ? (
          <section id="timeline" className={`${styles.wrap} ${styles.block} ${styles.split}`}>
            <h2 className={styles.heading}>A life in dates</h2>
            <ol className={styles.record}>
              {events.map(({ year, text, fact }) => (
                <li key={fact.id}><span className={styles.year}>{year}</span><p>{text}<FactSources fact={fact} /></p></li>
              ))}
            </ol>
          </section>
        ) : null}

        <CareerSections copy={copy} />

        {disputed.length ? (
          <section id="disagree" className={styles.sand}>
            <div className={`${styles.wrap} ${styles.block} ${styles.split}`}>
              <div>
                <h2 className={styles.heading}>Where the sources disagree</h2>
                <p className={styles.small}>We show both versions instead of choosing one quietly.</p>
              </div>
              <dl className={styles.disagree}>
                {disputed.map((fact) => (
                  <div key={fact.id}>
                    <dt className={styles.subheading}>{FACT_NAMES[fact.kind]}</dt>
                    <dd>{factText(fact)}.<Cites sources={fact.sources} /></dd>
                    {fact.others.map((other) => (
                      <dd key={other.value}>
                        {other.sources.length === 1 ? "Another source gives" : "Other sources give"}: {otherText(other.value)}.<Cites sources={other.sources} />
                      </dd>
                    ))}
                  </div>
                ))}
              </dl>
            </div>
          </section>
        ) : null}

        {copy.questions.length ? (
          <section id="questions" className={`${styles.wrap} ${styles.block}`}>
            <h2 className={styles.heading}>Questions people ask</h2>
            <div className={styles.columns}>
              {copy.questions.map(({ question, answer }, index) => (
                <div key={index} className={styles.answer}><h3 className={styles.subheading}>{question}</h3><Paragraphs text={answer} /></div>
              ))}
            </div>
          </section>
        ) : null}

        {page.paintings.length ? (
          <section className={`${styles.wrap} ${styles.block}`}>
            <h2 className={styles.heading}>More on wcWIKI</h2>
            <ul className={styles.more}>
              {page.paintings.map((painting) => (
                <li key={painting.slug}><Link href={`/paintings/${painting.slug}`}>{painting.title}</Link>{painting.year ? `, ${painting.year}` : ""}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section id="sources" className={styles.tint}>
          <div className={`${styles.wrap} ${styles.block} ${styles.split}`}>
            <div>
              <h2 className={styles.heading}>Sources</h2>
              <p className={styles.small}>Written and reviewed by wcWIKI staff writers. Each key fact links to the source it came from.</p>
              {preview ? null : <ReportForm slug={slug} />}
            </div>
            <ProfileSources sources={copy.sources} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
