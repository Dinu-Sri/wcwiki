/** The countries that have a drawing in public/flags, from country-flag-icons (MIT). */
export const COUNTRY_CODES = (
  "AC AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC " +
  "CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD " +
  "GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IC ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH " +
  "KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX " +
  "MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE " +
  "SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA " +
  "VC VE VG VI VN VU WF WS XA XC XK XO YE YT ZA ZM ZW"
).split(" ");

export type FlagInfo = { code: string; label: string };
type Country = { code: string; name: string };
type Fact = { kind: string; value: unknown };

const names = new Intl.DisplayNames("en", { type: "region" });
const nameOf = (code: string) => names.of(code) ?? code;

/** What people of a country are called, and other names in use for the country. */
const OTHER_NAMES: Record<string, string> = {
  AE: "emirati|uae", AR: "argentine|argentinian", AT: "austrian", AU: "australian", BD: "bangladeshi", BE: "belgian", BG: "bulgarian",
  BR: "brazilian", CA: "canadian", CH: "swiss", CL: "chilean", CN: "chinese", CO: "colombian", CZ: "czech|czech republic", DE: "german",
  DK: "danish", EE: "estonian", EG: "egyptian", ES: "spanish", FI: "finnish", FR: "french",
  GB: "british|english|scottish|welsh|northern irish|uk|england|scotland|wales|northern ireland|great britain", GR: "greek",
  HK: "hong kong", HR: "croatian", HU: "hungarian", ID: "indonesian", IE: "irish", IL: "israeli", IN: "indian", IR: "iranian|persian",
  IS: "icelandic", IT: "italian", JP: "japanese", KR: "korean|south korean", KZ: "kazakh", LK: "sri lankan", LT: "lithuanian", LV: "latvian",
  MA: "moroccan", MM: "burmese|myanmar", MX: "mexican", MY: "malaysian", NL: "dutch|the netherlands|holland", NO: "norwegian", NP: "nepali|nepalese",
  NZ: "new zealander", PE: "peruvian", PH: "filipino|philippine", PK: "pakistani", PL: "polish", PT: "portuguese", RO: "romanian",
  RS: "serbian", RU: "russian", SE: "swedish", SG: "singaporean", SI: "slovenian|slovene", SK: "slovak", TH: "thai", TR: "turkish|turkey",
  TW: "taiwanese", UA: "ukrainian", US: "american|usa|u.s.a.|us|u.s.|united states of america", UY: "uruguayan", UZ: "uzbek",
  VE: "venezuelan", VN: "vietnamese", ZA: "south african",
};

const known = new Map<string, string>([
  ...COUNTRY_CODES.map((code) => [nameOf(code).toLowerCase(), code] as const),
  ...Object.entries(OTHER_NAMES).flatMap(([code, list]) => list.split("|").map((name) => [name, code] as const)),
]);

/** The country named at the end of a text such as "Melbourne, Australia" or "Croatian-born Australian". Null rather than a guess. */
export function countryOf(text: string | null | undefined): Country | null {
  const parts = (text ?? "").toLowerCase().split(",").map((part) => part.trim());
  const last = parts[parts.length - 1];
  // "Atlanta, Georgia" is in the United States.
  if (last === "georgia" && parts.length > 1) return null;
  const words = last.split(/[\s-]+/);
  const code = [last, words.slice(-2).join(" "), words.slice(-1).join()].map((name) => known.get(name)).find(Boolean);
  return code ? { code, name: nameOf(code) } : null;
}

/** The flag of an artist: the nationality on their page, else where they live, else the older record. */
export function flagOf(facts: Fact[], nationality: string | null | undefined): FlagInfo | null {
  const country = (kind: string) =>
    facts.filter((fact) => fact.kind === kind).map((fact) => countryOf((fact.value as { text?: string } | null)?.text)).find(Boolean);
  const own = country("NATIONALITY");
  if (own) return { code: own.code, label: own.name };
  const home = country("RESIDENCE");
  if (home) return { code: home.code, label: `Lives in ${home.name}` };
  const older = countryOf(nationality);
  return older ? { code: older.code, label: older.name } : null;
}
