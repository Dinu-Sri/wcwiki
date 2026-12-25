import PDFDocument from "pdfkit";
import { careerParts, careerTitle, newestFirst, pressTitle, recordOf } from "./career";
import type { LivePage } from "./load";
import type { PublishedFact, PublishedImage } from "./published";
import { cardLines, freeImages, ownerLine, pageAddress, pictureFor, qrCode } from "./share";
import { fontFile, pictureFile } from "./share-files";
import { captionOf, creditOf, FACT_NAMES, factText, formatDate, keeperName, keyFacts, otherText, splitMarkers, timeline } from "./wording";

const PAGE = { width: 595.28, height: 841.89 };
const LEFT = 45;
const RIGHT = PAGE.width - 45;
const TOP = 48;
const BOTTOM = PAGE.height - 66;
const FULL = RIGHT - LEFT;
const ASIDE = 165;
const COVER = 202;
const MAX_PAINTINGS = 6;
const INK = "#20323A";
const BODY = "#2C4048";
const QUIET = "#50646B";
const ACCENT = "#2F5D6E";
const LINE = "#C9D4D5";

type Style = { font?: "regular" | "semibold" | "display"; size: number; color?: string; leading?: number; link?: string };
type Word = { text: string; source?: boolean };

const lineHeight = ({ size, leading = 1.5 }: Style) => size * leading;

/** Words with their source numbers kept next to them: [["Born"], ["London.", "1"]] */
function wordsOf(text: string): Word[][] {
  const words: Word[][] = [];
  let open = false;
  for (const part of splitMarkers(text)) {
    if (typeof part === "number") {
      const last = words.at(-1);
      if (last) last.push({ text: last.some((word) => word.source) ? ` ${part}` : String(part), source: true });
      continue;
    }
    const pieces = part.split(/\s+/);
    // Text that goes on right after a source number, such as a comma, belongs to the same word.
    if (open && pieces[0] && words.length) words.at(-1)!.push({ text: pieces[0] });
    for (const piece of open ? pieces.slice(1) : pieces) if (piece) words.push([{ text: piece }]);
    open = !/\s$/.test(part);
  }
  return words;
}

/** A page that fills from top to bottom. Text beside the first page's column becomes full width on the next. */
class Sheet {
  readonly doc = new PDFDocument({ size: "A4", margin: 0, bufferPages: true, font: fontFile("Geist-Regular"), lang: "en" });
  y = TOP;
  width = FULL;
  /** Some letters were left out, because no font here has them. */
  incomplete = false;

  constructor(title: string) {
    this.doc.info.Title = title;
    this.doc.info.Author = "wcWIKI";
    this.doc.registerFont("regular", fontFile("Geist-Regular"));
    this.doc.registerFont("semibold", fontFile("Geist-SemiBold"));
    this.doc.registerFont("display", fontFile("LibreCaslonDisplay-Regular"));
  }

  newPage() {
    this.doc.addPage({ size: "A4", margin: 0 });
    this.y = TOP;
    this.width = FULL;
  }
  /** Start a new page when less than this height is left. */
  need(height: number) {
    if (this.y + height > BOTTOM && this.y > TOP) this.newPage();
  }

  use({ font = "regular", size, color = BODY }: Style) {
    return this.doc.font(font).fontSize(size).fillColor(color);
  }

  private known = new Map<string, boolean>();
  private has(font: string, letter: string) {
    const ready = this.known.get(font + letter);
    if (ready !== undefined) return ready;
    const { _font } = this.doc.font(font) as unknown as { _font: { font: { hasGlyphForCodePoint(code: number): boolean } } };
    const has = /\s/.test(letter) || _font.font.hasGlyphForCodePoint(letter.codePointAt(0)!);
    this.known.set(font + letter, has);
    return has;
  }
  /** The text without letters that would print as empty boxes. */
  clean(text: string) {
    const letters = [...text.normalize("NFC")];
    const known = letters.filter((letter) => this.has("regular", letter));
    if (known.length === letters.length) return letters.join("");
    if (letters.some((letter) => /\p{L}/u.test(letter) && !known.includes(letter))) this.incomplete = true;
    return known.join("").replace(/\(\s*\)/g, "").replace(/\s+([,.;])/g, "$1").replace(/[^\S\n]+/g, " ").replace(/^[\s,.;]+/, "").trimEnd();
  }
  /** One font for the whole text. The display font has fewer letters than the others. */
  private ready(text: string, style: Style) {
    const words = this.clean(text);
    const plain = style.font === "display" && [...words].some((letter) => !this.has("display", letter));
    return { words: wordsOf(words).reverse(), style: plain ? { ...style, font: "semibold" as const } : style };
  }

  /** Widths at size 1, because the same words return many times. */
  private widths = new Map<string, number>();
  private measure(word: Word[], style: Style) {
    let total = 0;
    for (const { text, source } of word) {
      const { font = "regular", size } = source ? { size: style.size * 0.65 } : style;
      const key = `${font} ${text}`;
      let width = this.widths.get(key);
      if (width === undefined) this.widths.set(key, (width = this.use({ font, size: 1 }).widthOfString(text)));
      total += width * size;
    }
    return total;
  }

  /** Cut a word that is wider than the line, such as a long web address. */
  private fit(word: Word[], style: Style, width: number): Word[][] {
    if (this.measure(word, style) <= width) return [word];
    const pieces: Word[][] = [];
    for (const { text, source } of word) {
      let rest = [...text];
      while (rest.length) {
        let count = 0;
        for (let used = 0; count < rest.length; count += 1) {
          used += this.measure([{ text: rest[count], source }], style);
          if (used > width && count) break;
        }
        pieces.push([{ text: rest.slice(0, count).join(""), source }]);
        rest = rest.slice(count);
      }
    }
    return pieces;
  }

  /** Take the words of one line from the end of the list. */
  private takeLine(waiting: Word[][], style: Style, width: number) {
    const space = this.measure([{ text: " " }], style);
    const line: Word[][] = [];
    let used = 0;
    while (waiting.length) {
      const [word, ...rest] = this.fit(waiting.at(-1)!, style, width);
      const wide = this.measure(word, style);
      if (line.length && used + space + wide > width) break;
      waiting.pop();
      waiting.push(...rest.reverse());
      used += (line.length ? space : 0) + wide;
      line.push(word);
    }
    return line;
  }
  /** The height that this text will take. */
  height(text: string, wanted: Style, width: number) {
    const { words, style } = this.ready(text, wanted);
    let lines = 0;
    for (; words.length; lines += 1) this.takeLine(words, style, width);
    return lines * lineHeight(style);
  }

  /** Text that flows over lines and pages. "at" fixes the place, and "whole" keeps it on this page. */
  write(text: string, wanted: Style, at?: { x: number; width: number; whole?: boolean }) {
    const { words, style } = this.ready(text, wanted);
    while (words.length) {
      if (!at?.whole) this.need(lineHeight(style));
      this.draw(this.takeLine(words, style, at?.width ?? this.width), style, at?.x ?? LEFT);
      this.y += lineHeight(style);
    }
  }

  private draw(line: Word[][], style: Style, left: number) {
    const top = this.y + (lineHeight(style) - style.size * 1.2) / 2;
    // Neighbouring words are printed together, so that copied text keeps its spaces.
    const runs: Word[] = [];
    for (const [index, word] of line.entries()) {
      for (const [place, part] of word.entries()) {
        const text = index && !place ? ` ${part.text}` : part.text;
        const last = runs.at(-1);
        if (last && !last.source === !part.source) last.text += text;
        else runs.push({ ...part, text });
      }
    }
    let x = left;
    for (const { text, source } of runs) {
      const look = source ? { size: style.size * 0.65, color: ACCENT } : style;
      const width = this.use(look).widthOfString(text);
      this.doc.text(text, x, source ? top - 1 : top, { lineBreak: false });
      if (style.link && !source) this.doc.link(x, top, width, style.size * 1.2, style.link);
      x += width;
    }
  }

  gap(height: number) {
    this.y += height;
  }
  heading(text: string) {
    this.gap(this.y > TOP ? 20 : 0);
    this.need(80);
    this.write(text, { font: "display", size: 21, color: INK, leading: 1.2 });
    this.gap(8);
  }
  rule(x = LEFT, width = FULL) {
    this.doc.moveTo(x, this.y).lineTo(x + width, this.y).lineWidth(0.6).strokeColor(LINE).stroke();
  }
}

const cites = (fact: PublishedFact) =>
  `${fact.sources.map((number) => `[source:${number}]`).join("")}${fact.result === "ACCORDING_TO_ARTIST" ? " (according to the artist)" : ""}`;
const sourcedFor = (owner: LivePage["owner"]) => (text: string, fact: PublishedFact) =>
  fact.byArtist ? `${text} (added by ${keeperName(owner)})` : `${text}${cites(fact)}`;
type Sourced = ReturnType<typeof sourcedFor>;

/** Rows with the year in front, each under a thin line. */
function rows(sheet: Sheet, items: { year?: unknown; title?: string; text: string }[]) {
  for (const { year, title, text } of items) {
    const at = { x: LEFT + 48, width: FULL - 48 };
    const [strong, plain]: Style[] = [{ font: "semibold", size: 10.5, color: INK, leading: 1.4 }, { size: 10.5, leading: 1.4 }];
    // A row stays whole unless it is very long.
    sheet.need(Math.min(sheet.height(title ?? "", strong, at.width) + sheet.height(text, plain, at.width) + 10, 300));
    sheet.rule();
    sheet.gap(5);
    const start = sheet.y;
    if (year) sheet.write(String(year), { font: "semibold", size: 10.5, color: ACCENT, leading: 1.4 }, { x: LEFT, width: 44, whole: true });
    sheet.y = start;
    if (title) sheet.write(title, strong, at);
    sheet.write(text, plain, at);
    sheet.gap(5);
  }
}

/** Key facts beside the biography. Gives back those that did not fit on the first page. */
function aside(sheet: Sheet, facts: ReturnType<typeof keyFacts>, sourced: Sourced) {
  const x = RIGHT - ASIDE;
  const at = { x, width: ASIDE, whole: true };
  const style: Style = { size: 10.5, color: INK, leading: 1.35 };
  for (const [index, { label, items }] of facts.entries()) {
    const height = 26 + items.reduce((sum, { text, fact }) => sum + sheet.height(sourced(text, fact), style, ASIDE), 0);
    if (sheet.y + height > BOTTOM) return facts.slice(index);
    sheet.rule(x, ASIDE);
    sheet.gap(6);
    sheet.write(label, { size: 9, color: QUIET, leading: 1.35 }, at);
    for (const { text, href, fact } of items) sheet.write(sourced(text, fact), { ...style, link: href }, at);
    sheet.gap(6);
  }
  return [];
}

/** Paintings in rows of three, each row with one height, never cropped. */
async function paintings(sheet: Sheet, images: PublishedImage[]) {
  const loaded: { image: PublishedImage; data: Buffer; ratio: number }[] = [];
  for (const image of images) {
    if (loaded.length === MAX_PAINTINGS) break;
    const data = await pictureFile(image.url, 900, 900, "inside");
    if (data) loaded.push({ image, data, ratio: image.width / image.height });
  }
  if (!loaded.length) return;
  sheet.gap(20);
  sheet.need(260);
  sheet.write("Paintings", { font: "display", size: 21, color: INK, leading: 1.2 });
  sheet.gap(8);
  const gap = 11;
  for (let index = 0; index < loaded.length; index += 3) {
    const row = loaded.slice(index, index + 3);
    const space = FULL - gap * (row.length - 1);
    let height = 190;
    // Narrow pictures keep a column wide enough for their caption, so the row is made lower until it fits.
    const columns = () => row.map(({ ratio }) => Math.max(height * ratio, 70));
    for (let sum = Infinity; (sum = columns().reduce((a, b) => a + b, 0)) > space + 0.01; ) height *= space / sum;
    const widths = columns();
    const [name, credit]: Style[] = [{ size: 9, color: INK, leading: 1.3 }, { size: 7.5, color: QUIET, leading: 1.3 }];
    sheet.need(height + 5 + Math.max(...row.map(({ image }, place) =>
      sheet.height(captionOf(image), name, widths[place]) + sheet.height(creditOf(image), credit, widths[place]))));
    const top = sheet.y;
    let x = LEFT;
    let bottom = top;
    for (const [place, { image, data, ratio }] of row.entries()) {
      sheet.doc.image(data, x, top, { fit: [height * ratio, height] });
      sheet.y = top + height + 5;
      const at = { x, width: widths[place], whole: true };
      sheet.write(captionOf(image), name, at);
      sheet.write(creditOf(image), credit, at);
      bottom = Math.max(bottom, sheet.y);
      x += at.width + gap;
    }
    sheet.y = bottom + 12;
  }
}

function sources(sheet: Sheet, page: LivePage) {
  sheet.heading("Sources");
  for (const [index, source] of page.profile.sources.entries()) {
    sheet.need(40);
    const start = sheet.y;
    sheet.write(`${index + 1}.`, { size: 9, color: QUIET, leading: 1.4 }, { x: LEFT, width: 18, whole: true });
    sheet.y = start;
    const at = { x: LEFT + 20, width: FULL - 20 };
    const details = [source.author, source.publisher, source.publishedOn, source.isbn && `ISBN ${source.isbn}`].filter(Boolean).join(", ");
    sheet.write(`${sheet.clean(source.title) || "Title in other letters"}${details ? `. ${details}` : ""}. Read ${formatDate(source.readAt.slice(0, 10))}.`, { size: 9, leading: 1.4 }, at);
    if (source.url) sheet.write(source.url, { size: 8, color: QUIET, leading: 1.4, link: source.url }, at);
    sheet.gap(4);
  }
}

function lastLines(sheet: Sheet, { profile }: LivePage, address: string) {
  const code = qrCode(address);
  const side = 84;
  sheet.gap(16);
  sheet.need(side + 4);
  const top = sheet.y;
  sheet.doc.save().translate(LEFT, top).scale(side / code.size).path(code.path).fill(INK).restore();
  sheet.y = top + 14;
  const at = { x: LEFT + side + 14, width: FULL - side - 14, whole: true };
  const more = [
    profile.images.filter((image) => image.role === "PAINTING").length > MAX_PAINTINGS && "more paintings", profile.questions.length && "answers to common questions",
  ].filter(Boolean).join(" and ");
  sheet.write("See the live page", { font: "semibold", size: 11, color: INK }, at);
  sheet.write(`Scan the code for the newest version${more ? `, with ${more}` : ""}.`, { size: 9.5 }, at);
  sheet.write(address, { size: 9.5, color: ACCENT, link: address }, at);
  if (sheet.incomplete) sheet.write("Some words are written in letters that this document cannot show. The live page has them.", { size: 9.5 }, at);
  sheet.y = Math.max(sheet.y, top + side);
}

function footers(sheet: Sheet, page: LivePage, address: string) {
  const { start, count } = sheet.doc.bufferedPageRange();
  const y = PAGE.height - 44;
  for (let index = start; index < start + count; index += 1) {
    sheet.doc.switchToPage(index);
    sheet.y = y - 9;
    sheet.rule();
    sheet.use({ size: 8.5, color: QUIET });
    sheet.doc.text(address.replace(/^https?:\/\//, "").slice(0, 60), LEFT, y, { lineBreak: false });
    sheet.doc.text(`Last updated ${formatDate(page.updatedAt.toISOString().slice(0, 10))}`, LEFT, y, { width: FULL, align: "center", lineBreak: false });
    sheet.doc.text(`Page ${index + 1} of ${count}`, LEFT, y, { width: FULL, align: "right", lineBreak: false });
  }
}

/** The page as an A4 document. Commentary images, contact details and dates that pass quickly stay on the page. */
export async function profilePdf(page: LivePage): Promise<Buffer> {
  const { profile: copy, slug, owner, statement } = page;
  const address = pageAddress(slug);
  const sheet = new Sheet(`${copy.name} | wcWIKI`);
  const { doc } = sheet;
  const sourced = sourcedFor(owner);
  const name = sheet.clean(copy.name) || slug.replace(/-/g, " ");
  const parts: Buffer[] = [];
  doc.on("data", (part: Buffer) => parts.push(part));
  const done = new Promise<void>((resolve, reject) => void doc.on("end", resolve).on("error", reject));

  const free = freeImages(page);
  const cover = pictureFor(page);
  const band = cover && cover.width >= 1000 ? await pictureFile(cover.url, 1500, Math.round((1500 * COVER) / PAGE.width)) : null;
  if (band && cover) {
    doc.image(band, 0, 0, { width: PAGE.width, height: COVER });
    sheet.y = COVER + 6;
    sheet.write(`${captionOf(cover)}. ${creditOf(cover)}`, { size: 7.5, color: QUIET, leading: 1.3 });
    sheet.gap(12);
  }
  doc.font("semibold").fontSize(13.5).fillColor(INK).text("wcWIKI", LEFT, sheet.y, { width: FULL, align: "right", lineBreak: false });
  sheet.width = FULL - 70;
  sheet.write(name, { font: "display", size: name.length > 34 ? 27 : 42, color: INK, leading: 1.05 });
  sheet.width = FULL;
  sheet.gap(5);
  sheet.write(cardLines(page).line, { size: 12, color: QUIET });
  if (owner) sheet.write(ownerLine(owner), { font: "semibold", size: 10.5, color: ACCENT });
  sheet.gap(14);

  // The narrow column first, then the text beside it.
  const top = sheet.y;
  const portrait = free.find((image) => image.role === "PORTRAIT");
  const face = portrait && (await pictureFile(portrait.url, 660, 660, "inside"));
  if (face && portrait) {
    const height = Math.min((ASIDE * portrait.height) / portrait.width, 200);
    doc.image(face, RIGHT - ASIDE, top, { fit: [ASIDE, height] });
    sheet.y = top + height + 4;
    sheet.write(creditOf(portrait), { size: 7.5, color: QUIET, leading: 1.3 }, { x: RIGHT - ASIDE, width: ASIDE, whole: true });
    sheet.gap(8);
  }
  const facts = keyFacts(copy)
    .map(({ label, items }) => ({ label, items: items.filter(({ text }) => sheet.clean(text)) }))
    .filter(({ items }) => items.length);
  const left = aside(sheet, facts, sourced);
  const asideEnd = sheet.y;
  sheet.y = top;
  sheet.width = FULL - ASIDE - 27;
  const firstPage = doc.bufferedPageRange().count;

  sheet.write(copy.summary, { size: 12, color: INK, leading: 1.5 });
  if (statement) {
    sheet.gap(12);
    for (const paragraph of statement.split(/\n\s*\n/)) {
      sheet.write(paragraph, { font: "display", size: 15, color: INK, leading: 1.35 });
      sheet.gap(6);
    }
    sheet.write(owner === "representative" ? `Written for wcWIKI by ${name}'s representative` : `${name}, written for wcWIKI`, { size: 9, color: QUIET });
  }
  sheet.heading(copy.kind === "LIVING" ? "About the artist" : "Biography");
  for (const section of copy.biography) {
    sheet.need(50);
    sheet.write(section.heading, { font: "semibold", size: 11.5, color: INK });
    sheet.gap(3);
    for (const paragraph of section.text.split(/\n\s*\n/)) {
      sheet.write(paragraph, { size: 10.9, leading: 1.5 });
      sheet.gap(6);
    }
    sheet.gap(4);
  }
  // Full width again below the narrow column.
  if (doc.bufferedPageRange().count === firstPage) sheet.y = Math.max(sheet.y, asideEnd);
  sheet.width = FULL;

  if (left.length) {
    sheet.heading("More key facts");
    rows(sheet, left.map(({ label, items }) => ({ title: label, text: items.map(({ text, fact }) => sourced(text, fact)).join("; ") })));
  }
  await paintings(sheet, free.filter((image) => image.role === "PAINTING" && !(band && image.id === cover?.id)));

  const events = timeline(copy);
  if (events.length) {
    sheet.heading("A life in dates");
    rows(sheet, events.map(({ year, text, fact }) => ({ year, text: sourced(text, fact) })));
  }
  const career = careerParts(copy);
  const record = (title: string | null, facts: PublishedFact[]) => {
    if (!title || !facts.length) return;
    sheet.heading(title);
    rows(sheet, newestFirst(facts).map((fact) => {
      const [title, detail] = Object.values(recordOf(fact)).map((text) => sheet.clean(text));
      return title && detail ? { year: fact.value.year, title, text: sourced(detail, fact) } : { year: fact.value.year, text: sourced(title || detail, fact) };
    }));
  };
  record(careerTitle({ ...career, exhibitions: [] }), career.awards);
  record("Exhibitions", career.exhibitions);
  record("Teaching", career.teaching);
  record(pressTitle({ ...career, press: [] }), career.books);
  record("Press", career.press);

  const disputed = copy.facts.filter((fact) => fact.result === "DISPUTED");
  if (disputed.length) {
    sheet.heading("Where the sources disagree");
    rows(sheet, disputed.map((fact) => ({
      title: FACT_NAMES[fact.kind],
      text: [
        `${factText(fact)}.${cites(fact)}`,
        ...fact.others.map((other) => `${other.sources.length === 1 ? "Another source gives" : "Other sources give"}: ${otherText(other.value)}.${other.sources.map((number) => `[source:${number}]`).join("")}`),
      ].join(" "),
    })));
  }
  sources(sheet, page);
  lastLines(sheet, page, address);
  footers(sheet, page, address);
  doc.end();
  await done;
  return Buffer.concat(parts);
}
