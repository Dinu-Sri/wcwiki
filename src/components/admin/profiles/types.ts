import type {
  ArtistProfile, FactEvidence, ProfileFact, ProfileImage, ProfileSource,
} from "@prisma/client";
import type { Verdict } from "@/lib/profiles/rules";
import type { BiographySection, ProfileQuestion } from "@/lib/profiles/text";
import type { FactValue } from "@/lib/profiles/values";

/** Dates arrive from the API as text. */
type Sent<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] };

export type SourceItem = Sent<ProfileSource>;
export type FactItem = Omit<Sent<ProfileFact>, "value"> & {
  value: FactValue;
  verdict: Verdict;
  evidence: (Sent<FactEvidence> & { source: SourceItem })[];
};
export type ImageItem = Sent<ProfileImage>;
export type ProfileItem = Omit<Sent<ArtistProfile>, "biography" | "questions" | "published" | "artistBefore"> & {
  live: boolean;
  /** What still stops publishing. */
  problems: string[];
  biography: BiographySection[];
  questions: ProfileQuestion[];
  sources: SourceItem[];
  facts: FactItem[];
  images: ImageItem[];
};

/** Sends a change and reloads the profile. Gives back the error text, or null when it worked. */
export type Send = (method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown) => Promise<string | null>;
