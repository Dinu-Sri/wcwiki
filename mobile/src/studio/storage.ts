import * as FileSystem from "expo-file-system/legacy";
import type { PaintingProject, SavedStudy, StudioState } from "@/src/studio/types";

const root = FileSystem.documentDirectory || FileSystem.cacheDirectory || "";
const DIR = `${root}studies/`;
const INDEX = `${DIR}index.json`;
const PROJECTS = `${DIR}projects.json`;

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
  }
}

async function readJson<T>(path: string, fallback: T): Promise<T> {
  try {
    await ensureDir();
    const raw = await FileSystem.readAsStringAsync(path);
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export async function listStudies(): Promise<SavedStudy[]> {
  const parsed = await readJson<SavedStudy[]>(INDEX, []);
  return Array.isArray(parsed) ? parsed : [];
}

export async function saveStudy(state: StudioState, previewUri: string): Promise<SavedStudy> {
  await ensureDir();
  const id = `${Date.now()}`;
  const dest = `${DIR}${id}.jpg`;
  try {
    await FileSystem.copyAsync({ from: previewUri, to: dest });
  } catch {
    await FileSystem.writeAsStringAsync(dest, "", { encoding: FileSystem.EncodingType.UTF8 }).catch(
      () => {}
    );
  }

  const study: SavedStudy = {
    id,
    title:
      state.mode === "notan"
        ? "Notan study"
        : state.mode === "values"
          ? `${state.levels}-value study`
          : "Original",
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

export async function getStudy(id: string): Promise<SavedStudy | null> {
  const studies = await listStudies();
  return studies.find((study) => study.id === id) ?? null;
}

export async function listProjects(): Promise<PaintingProject[]> {
  const parsed = await readJson<PaintingProject[]>(PROJECTS, []);
  return Array.isArray(parsed) ? parsed : [];
}

async function writeProjects(projects: PaintingProject[]) {
  await ensureDir();
  await FileSystem.writeAsStringAsync(PROJECTS, JSON.stringify(projects));
}

export async function createProject(title: string, study?: SavedStudy): Promise<PaintingProject> {
  const project: PaintingProject = {
    id: `${Date.now()}`,
    title: title.trim() || "Untitled project",
    createdAt: new Date().toISOString(),
    studyIds: study ? [study.id] : [],
    coverUri: study?.previewUri || study?.sourceUri,
  };
  const current = await listProjects();
  await writeProjects([project, ...current]);
  return project;
}

export async function addStudyToProject(projectId: string, study: SavedStudy): Promise<PaintingProject | null> {
  const projects = await listProjects();
  const next = projects.map((project) => {
    if (project.id !== projectId) return project;
    const studyIds = project.studyIds.includes(study.id)
      ? project.studyIds
      : [study.id, ...project.studyIds];
    return {
      ...project,
      studyIds,
      coverUri: project.coverUri || study.previewUri || study.sourceUri,
    };
  });
  await writeProjects(next);
  return next.find((project) => project.id === projectId) ?? null;
}

export async function getProject(id: string): Promise<PaintingProject | null> {
  const projects = await listProjects();
  return projects.find((project) => project.id === id) ?? null;
}

export async function studiesForProject(project: PaintingProject): Promise<SavedStudy[]> {
  const studies = await listStudies();
  const byId = new Map(studies.map((study) => [study.id, study]));
  return project.studyIds.map((id) => byId.get(id)).filter((study): study is SavedStudy => Boolean(study));
}
