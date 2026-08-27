import * as FileSystem from "expo-file-system/legacy";
import type { PaintingProject, SavedStudy, StudioState } from "@/src/studio/types";

const root = FileSystem.documentDirectory || FileSystem.cacheDirectory || "";
const LEGACY_DIR = `${root}studies/`;
const LEGACY_INDEX = `${LEGACY_DIR}index.json`;
const LEGACY_PROJECTS = `${LEGACY_DIR}projects.json`;
const LEGACY_OWNER = `${root}studio/legacy-owner.json`;

let ownerId: string | null = null;

export function setStudioOwner(userId: string | null) {
  ownerId = userId;
}

export function getStudioOwner() {
  return ownerId;
}

function ownerDir() {
  if (!ownerId) return null;
  return `${root}studio/${ownerId}/`;
}

function paths() {
  const dir = ownerDir();
  if (!dir) return null;
  return {
    dir,
    index: `${dir}index.json`,
    projects: `${dir}projects.json`,
  };
}

async function ensureDir() {
  const p = paths();
  if (!p) return false;
  const info = await FileSystem.getInfoAsync(p.dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(p.dir, { intermediates: true });
  }
  return true;
}

async function readJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const raw = await FileSystem.readAsStringAsync(path);
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function migrateLegacyIfNeeded() {
  if (!ownerId) return;
  const markerInfo = await FileSystem.getInfoAsync(LEGACY_OWNER);
  if (markerInfo.exists) return;
  const legacyInfo = await FileSystem.getInfoAsync(LEGACY_INDEX);
  if (!legacyInfo.exists) {
    await FileSystem.makeDirectoryAsync(`${root}studio/`, { intermediates: true }).catch(() => null);
    await FileSystem.writeAsStringAsync(LEGACY_OWNER, JSON.stringify({ userId: ownerId, at: new Date().toISOString() }));
    return;
  }
  const p = paths();
  if (!p) return;
  await ensureDir();
  try {
    await FileSystem.copyAsync({ from: LEGACY_INDEX, to: p.index });
  } catch {
    /* ignore */
  }
  const projectsInfo = await FileSystem.getInfoAsync(LEGACY_PROJECTS);
  if (projectsInfo.exists) {
    await FileSystem.copyAsync({ from: LEGACY_PROJECTS, to: p.projects }).catch(() => null);
  }
  const listing = await FileSystem.readDirectoryAsync(LEGACY_DIR).catch(() => []);
  for (const name of listing) {
    if (name === "index.json" || name === "projects.json") continue;
    await FileSystem.copyAsync({ from: `${LEGACY_DIR}${name}`, to: `${p.dir}${name}` }).catch(() => null);
  }
  await FileSystem.writeAsStringAsync(
    LEGACY_OWNER,
    JSON.stringify({ userId: ownerId, at: new Date().toISOString() })
  );
  // Remove the old shared folder so a later account on this phone cannot see it.
  await FileSystem.deleteAsync(LEGACY_DIR, { idempotent: true }).catch(() => null);
}

export async function listStudies(): Promise<SavedStudy[]> {
  if (!ownerId) return [];
  await migrateLegacyIfNeeded();
  const p = paths();
  if (!p) return [];
  await ensureDir();
  const parsed = await readJson<SavedStudy[]>(p.index, []);
  return Array.isArray(parsed) ? parsed : [];
}

export async function saveStudy(state: StudioState, previewUri: string): Promise<SavedStudy> {
  if (!ownerId) {
    throw new Error("Sign in to save a study to your Studio.");
  }
  await migrateLegacyIfNeeded();
  const p = paths();
  if (!p) throw new Error("Sign in to save a study to your Studio.");
  await ensureDir();
  const id = `${Date.now()}`;
  const dest = `${p.dir}${id}.jpg`;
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
  await FileSystem.writeAsStringAsync(p.index, JSON.stringify([study, ...current]));
  return study;
}

export async function getStudy(id: string): Promise<SavedStudy | null> {
  const studies = await listStudies();
  return studies.find((study) => study.id === id) ?? null;
}

export async function deleteStudy(id: string): Promise<boolean> {
  const p = paths();
  if (!p) return false;
  const studies = await listStudies();
  const study = studies.find((item) => item.id === id);
  if (!study) return false;
  const next = studies.filter((item) => item.id !== id);
  await FileSystem.writeAsStringAsync(p.index, JSON.stringify(next));
  if (study.previewUri?.startsWith(p.dir)) {
    await FileSystem.deleteAsync(study.previewUri, { idempotent: true }).catch(() => null);
  }
  const projects = await listProjects();
  const cleaned = projects.map((project) => ({
    ...project,
    studyIds: project.studyIds.filter((studyId) => studyId !== id),
  }));
  await writeProjects(cleaned);
  return true;
}

export async function listProjects(): Promise<PaintingProject[]> {
  if (!ownerId) return [];
  await migrateLegacyIfNeeded();
  const p = paths();
  if (!p) return [];
  await ensureDir();
  const parsed = await readJson<PaintingProject[]>(p.projects, []);
  return Array.isArray(parsed) ? parsed : [];
}

async function writeProjects(projects: PaintingProject[]) {
  const p = paths();
  if (!p) return;
  await ensureDir();
  await FileSystem.writeAsStringAsync(p.projects, JSON.stringify(projects));
}

export async function createProject(title: string, study?: SavedStudy): Promise<PaintingProject> {
  if (!ownerId) {
    throw new Error("Sign in to keep a project in your Studio.");
  }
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

export async function deleteProject(id: string): Promise<boolean> {
  const projects = await listProjects();
  if (!projects.some((project) => project.id === id)) return false;
  await writeProjects(projects.filter((project) => project.id !== id));
  return true;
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
