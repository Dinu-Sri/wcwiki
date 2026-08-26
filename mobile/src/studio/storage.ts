import * as FileSystem from "expo-file-system/legacy";
import type { SavedStudy, StudioState } from "@/src/studio/types";

const root = FileSystem.documentDirectory || FileSystem.cacheDirectory || "";
const DIR = `${root}studies/`;
const INDEX = `${DIR}index.json`;

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
  }
}

export async function listStudies(): Promise<SavedStudy[]> {
  try {
    await ensureDir();
    const raw = await FileSystem.readAsStringAsync(INDEX);
    const parsed = JSON.parse(raw) as SavedStudy[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveStudy(state: StudioState, previewUri: string): Promise<SavedStudy> {
  await ensureDir();
  const id = `${Date.now()}`;
  const dest = `${DIR}${id}.jpg`;
  try {
    await FileSystem.copyAsync({ from: previewUri, to: dest });
  } catch {
    await FileSystem.writeAsStringAsync(dest, "", { encoding: FileSystem.EncodingType.UTF8 }).catch(() => {});
  }

  const study: SavedStudy = {
    id,
    title: state.mode === "notan" ? "Notan study" : state.mode === "values" ? `${state.levels}-value study` : "Original",
    createdAt: new Date().toISOString(),
    sourceUri: state.uri,
    previewUri: dest,
    mode: state.mode,
    levels: state.levels,
    threshold: state.threshold,
    flipped: state.flipped,
    grid: state.grid,
    referenceSlug: state.referenceSlug,
  };

  const current = await listStudies();
  await FileSystem.writeAsStringAsync(INDEX, JSON.stringify([study, ...current]));
  return study;
}
