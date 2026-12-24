import type { ReactNode } from "react";
import { careerParts, careerTitle, newestFirst, pressTitle, recordOf } from "@/lib/profiles/career";
import type { PublishedFact } from "@/lib/profiles/published";
import type { LivePage } from "@/lib/profiles/load";
import { formatDays } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { FactSources } from "./SourcedText";

function Rows({ heading, facts }: { heading?: string; facts: PublishedFact[] }) {
  if (!facts.length) return null;
  return (
    <div>
      {heading ? <h3 className={styles.subheading}>{heading}</h3> : null}
      <ul className={styles.record}>
        {newestFirst(facts).map((fact) => {
          const { name, detail } = recordOf(fact);
          return (
            <li key={fact.id}>
              <span className={styles.year}>{fact.value.year}</span>
              <div>
                <strong>{fact.value.url ? <a href={String(fact.value.url)} rel="noopener">{name}</a> : name}</strong>
                {detail ? <p>{detail}<FactSources fact={fact} /></p> : <FactSources fact={fact} />}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const Section = ({ id, title, tone, children }: { id: string; title: string; tone?: string; children: ReactNode }) => (
  <section id={id} className={tone}>
    <div className={`${styles.wrap} ${styles.block}`}><h2 className={styles.heading}>{title}</h2>{children}</div>
  </section>
);

function Workshops({ workshops }: { workshops: LivePage["workshops"] }) {
  if (!workshops.length) return null;
  return (
    <div className={styles.workshops}>
      <h3 className={styles.subheading}>Upcoming workshops</h3>
      <ul className={styles.record}>
        {workshops.map(({ title, starts, ends, place, url }, index) => (
          <li key={index}>
            <time dateTime={starts}>{formatDays(starts, ends)}</time>
            <div>
              <strong>{url ? <a href={url} rel="noopener ugc nofollow">{title}</a> : title}</strong>
              <p>{place}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CareerSections({ page: { profile: copy, workshops } }: { page: LivePage }) {
  const parts = careerParts(copy);
  const career = careerTitle(parts);
  const press = pressTitle(parts);
  return (
    <>
      {career ? (
        <Section id="career" title={career}>
          <div className={styles.columns}>
            <Rows heading={parts.exhibitions.length ? "Awards and honours" : undefined} facts={parts.awards} />
            <Rows heading={parts.awards.length ? "Exhibitions" : undefined} facts={parts.exhibitions} />
          </div>
        </Section>
      ) : null}
      {parts.teaching.length || workshops.length ? (
        <Section id="teaching" title="Teaching" tone={styles.tint}>
          <Workshops workshops={workshops} />
          <Rows heading={workshops.length ? "Teaching record" : undefined} facts={parts.teaching} />
        </Section>
      ) : null}
      {press ? (
        <Section id="press" title={press}>
          <div className={styles.columns}>
            <Rows heading={parts.press.length ? "Books" : undefined} facts={parts.books} />
            <Rows heading={parts.books.length ? "In the press" : undefined} facts={parts.press} />
          </div>
        </Section>
      ) : null}
    </>
  );
}
