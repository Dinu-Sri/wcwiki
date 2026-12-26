import { Prisma, type ArtistProfile } from "@prisma/client";
import { type NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/api-auth";
import { auth } from "@/lib/auth";
import { isReviewer } from "@/lib/content-visibility";
import { db } from "@/lib/db";
import { assessFact } from "./rules";
import type { FactValue } from "./values";

type Tx = Prisma.TransactionClient;

/** Thrown inside a change to undo it and answer with this status. */
export class Refusal extends Error {
  constructor(readonly status: number, message: string, readonly reasons?: string[]) {
    super(message);
  }
}

/** Staff writers are approvers and super admins. Editor accounts come from public applications. */
export async function requireStaff(): Promise<{ id: string } | NextResponse> {
  const user = (await auth())?.user;
  if (!user?.id) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!isReviewer(user)) return NextResponse.json({ error: "Only wcWIKI staff can do this" }, { status: 403 });
  return { id: user.id };
}

const isUniqueConflict = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

/** Run the work, and turn a Refusal into its answer. */
export async function answerWith(work: () => Promise<unknown>, status = 200) {
  try {
    return NextResponse.json({ data: await work() }, { status });
  } catch (error) {
    if (error instanceof Refusal) {
      return NextResponse.json({ error: error.message, reasons: error.reasons }, { status: error.status });
    }
    if (isUniqueConflict(error)) {
      return NextResponse.json({ error: "This already exists" }, { status: 409 });
    }
    throw error;
  }
}

export async function staffRoute(work: (user: { id: string }) => Promise<unknown>, status = 200) {
  const user = await requireStaff();
  return user instanceof NextResponse ? user : answerWith(() => work(user), status);
}

/** Who makes a change. "via" names the API key when a tool works for this person. */
export type Writer = { id: string; via?: string };

/**
 * Staff, or a tool whose key has the permission and belongs to staff. "profiles" prepares drafts,
 * "references" publishes reference photos. Everything that decides or deletes stays with staffRoute.
 */
export async function writerRoute(
  req: NextRequest, work: (writer: Writer) => Promise<unknown>, status = 200, permission: "profiles" | "references" = "profiles"
) {
  if (!req.headers.has("Authorization")) return staffRoute(work, status);
  return answerWith(async () => {
    const key = await validateApiKey(req);
    if (!key) throw new Refusal(401, "Invalid or missing API key");
    if (!key.permissions.includes(permission)) {
      throw new Refusal(403, permission === "profiles" ? "This key cannot prepare artist profiles" : "This key cannot publish reference photos");
    }
    const owner = await db.user.findUnique({ where: { id: key.id }, select: { role: true, suspendedAt: true } });
    if (!owner || owner.suspendedAt || !isReviewer(owner)) throw new Refusal(403, "The owner of this key is not wcWIKI staff");
    return work({ id: key.id, via: key.name });
  }, status);
}

/** For any signed-in person whose account is active. */
export function memberRoute(work: (user: { id: string }) => Promise<unknown>, status = 200) {
  return answerWith(async () => {
    const id = (await auth())?.user?.id;
    const user = id ? await db.user.findUnique({ where: { id }, select: { id: true, suspendedAt: true } }) : null;
    if (!user) throw new Refusal(401, "Sign in first");
    if (user.suspendedAt) throw new Refusal(403, "This account is suspended");
    return work({ id: user.id });
  }, status);
}

/**
 * Change one profile in a transaction that holds its row, so two staff cannot
 * pass a rule on information the other is changing at the same moment.
 */
export function changeProfile<T>(profileId: string, work: (tx: Tx, profile: ArtistProfile) => Promise<T>) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "ArtistProfile" WHERE "id" = ${profileId} FOR UPDATE`;
    const profile = await tx.artistProfile.findUnique({ where: { id: profileId } });
    if (!profile) throw new Refusal(404, "Profile not found");
    const result = await work(tx, profile);
    // Visitors keep seeing the published copy. What staff changed needs a new review.
    if (profile.state === "PUBLISHED") {
      await tx.artistProfile.updateMany({ where: { id: profileId, state: "PUBLISHED" }, data: { state: "DRAFT" } });
    }
    // Child changes also count as a change to the profile.
    await tx.artistProfile.updateMany({ where: { id: profileId }, data: { updatedAt: new Date() } });
    return result;
  });
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const body: unknown = await req.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Refusal(400, "Invalid request");
  return body as Record<string, unknown>;
}

const json = (value: unknown) =>
  value === undefined ? undefined : (JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue);

export async function recordChange(
  tx: Tx,
  entry: { profileId: string; userId: string; via?: string; artistUserId?: string; action: string; target: string; before?: unknown; after?: unknown }
) {
  await tx.profileChange.create({ data: { ...entry, before: json(entry.before), after: json(entry.after) } });
}

export const withEvidence = {
  evidence: { include: { source: true }, orderBy: { id: "asc" } },
} satisfies Prisma.ProfileFactInclude;

type FactWithEvidence = Prisma.ProfileFactGetPayload<{ include: typeof withEvidence }>;

export const verdictOf = (fact: FactWithEvidence, profileKind: ArtistProfile["kind"]) =>
  assessFact({ kind: fact.kind, value: fact.value as FactValue }, profileKind, fact.evidence);

/** Approval covers the fact as it was. Any change to it or its evidence needs a new review. */
export async function returnToProposed(tx: Tx, profileId: string, where: Prisma.ProfileFactWhereInput) {
  await tx.profileFact.updateMany({
    where: { ...where, profileId, status: "APPROVED" },
    data: { status: "PROPOSED", approvedById: null, approvedAt: null },
  });
}

export async function findFact(tx: Tx, profileId: string, factId: string) {
  const fact = await tx.profileFact.findFirst({ where: { id: factId, profileId }, include: withEvidence });
  if (!fact) throw new Refusal(404, "Fact not found");
  return fact;
}

export async function findSource(tx: Tx, profileId: string, sourceId: string) {
  const source = await tx.profileSource.findFirst({ where: { id: sourceId, profileId } });
  if (!source) throw new Refusal(404, "Source not found");
  return source;
}
