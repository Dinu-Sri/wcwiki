export type StudioMode = "original" | "values" | "notan";

export type StudioState = {
  uri: string;
  title: string;
  referenceSlug?: string;
  mode: StudioMode;
  levels: 2 | 3 | 5 | 7;
  threshold: number;
  flipped: boolean;
  grid: 0 | 2 | 3 | 4;
  gridOpacity: number;
};

export type SavedStudy = {
  id: string;
  title: string;
  createdAt: string;
  sourceUri: string;
  previewUri: string;
  mode: StudioMode;
  levels: number;
  threshold: number;
  flipped: boolean;
  grid: number;
  referenceSlug?: string;
};

export const defaultStudioState = (
  uri: string,
  title: string,
  referenceSlug?: string
): StudioState => ({
  uri,
  title,
  referenceSlug,
  mode: "values",
  levels: 3,
  threshold: 0.58,
  flipped: false,
  grid: 0,
  gridOpacity: 0.45,
});
