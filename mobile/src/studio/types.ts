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
  squint: number;
  masses: 0 | 3 | 5 | 7;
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

export type PaintingProject = {
  id: string;
  title: string;
  createdAt: string;
  studyIds: string[];
  coverUri?: string;
};

export type SampledColor = {
  hex: string;
  r: number;
  g: number;
  b: number;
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
  squint: 0,
  masses: 0,
});
