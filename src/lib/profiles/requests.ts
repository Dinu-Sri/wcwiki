import { ArtistRequestKind, type FactKind, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { allowOnly, type Input, requiredText, text, webAddress } from "./inputs";
import { countChange, type Owner } from "./owner";
import type { PublishedProfile } from "./published";
import { changeProfile, recordChange, Refusal, returnToProposed } from "./staff";
import { FACT_FIELDS, type FactValue, parseFactValue } from "./values";

const MAX_OPEN = 30;
export const ANSWER_DAYS = 7;
/** Names and dates are disputes about a fact on the page, and links are the artist's own to change. */
const NOT_NEW: FactKind[] = ["NAME", "BIRTH", "DEATH", "LINK"];
export const NEW_FACT_KINDS = (Object.keys(FACT_FIELDS) as FactKind[]).filter((kind) => !NOT_NEW.includes(kind));

function parseRequest(input: Input, copy: PublishedProfile) {
  allowOnly(input, ["kind", "factKind", "value", "factId", "message", "proofUrl"]);
  const kind = Object.values(ArtistRequestKind).find((item) => item === input.kind);
  if (!kind) throw new Refusal(400, "The kind is not valid");
  const proofUrl = webAddress(input, "proofUrl", "The proof");
  if (kind === "NEW_FACT") {
    const factKind = NEW_FACT_KINDS.find((item) => item === input.factKind);
    if (!factKind) throw new Refusal(400, "Choose the kind of fact");
    const parsed = parseFactValue(factKind, input.value);
    if (!parsed.ok) throw new Refusal(400, parsed.error);
    return { kind, factKind, value: parsed.value, factId: null, proofUrl, message: text(input, "message", "Your message", 2000) ?? "" };
  }
  const message = requiredText(input, "message", "What is wrong", 2000);
  if (message.length < 10) throw new Refusal(400, "Say what is wrong in at least 10 characters");
  const fact = copy.facts.find((item) => item.id === input.factId);
  if (!fact) throw new Refusal(404, "This fact is not on your page");
  return { kind, factKind: fact.kind, value: fact.value, factId: fact.id, proofUrl, message };
}

export async function sendRequest(owner: Owner, input: Input) {
  const { published } = await db.artistProfile.findUniqueOrThrow({ where: { id: owner.profileId }, select: { published: true } });
  const data = parseRequest(input, published as unknown as PublishedProfile);
  countChange(owner);
  return db.$transaction(async (tx) => {
    // One at a time for each page, so the limit holds.
    await tx.$queryRaw`SELECT "id" FROM "ArtistProfile" WHERE "id" = ${owner.profileId} FOR UPDATE`;
    const open = { profileId: owner.profileId, status: "OPEN" as const };
    if ((await tx.artistRequest.count({ where: open })) >= MAX_OPEN) {
      throw new Refusal(429, "Staff are still checking your earlier requests. Try again when they have answered some.");
    }
    if (data.factId && (await tx.artistRequest.count({ where: { ...open, factId: data.factId } }))) {
      throw new Refusal(409, "You already told us about this fact. Staff will answer you.");
    }
    const { id } = await tx.artistRequest.create({ data: { ...data, profileId: owner.profileId, userId: owner.userId } });
    return { id };
  });
}

/** Open requests for staff, oldest first. */
export async function listRequests(now = Date.now()) {
  const requests = await db.artistRequest.findMany({
    where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, take: 200,
    select: {
      id: true, kind: true, factKind: true, value: true, message: true, proofUrl: true, createdAt: true, profile: { select: { id: true, name: true } },
    },
  });
  return requests.map((request) => {
    const dueAt = new Date(request.createdAt.getTime() + ANSWER_DAYS * 24 * 60 * 60 * 1000);
    return { ...request, dueAt, late: dueAt.getTime() < now };
  });
}

/** Accepting changes only the staff draft. The public page changes when staff publish. */
export async function answerRequest(id: string, staffId: string, input: Input) {
  allowOnly(input, ["action", "answer"]);
  const { action } = input;
  if (action !== "accept" && action !== "decline") throw new Refusal(400, "Accept or decline the request");
  const answer = text(input, "answer", "The answer", 2000);
  if (action === "decline" && !answer) throw new Refusal(400, "Write an answer. The artist will read it.");
  const found = await db.artistRequest.findUnique({ where: { id }, select: { profileId: true } });
  if (!found) throw new Refusal(404, "Request not found");

  const finish = async (tx: Prisma.TransactionClient) => {
    const { count } = await tx.artistRequest.updateMany({
      where: { id, status: "OPEN" },
      data: { status: action === "accept" ? "ACCEPTED" : "DECLINED", answer, answeredById: staffId, answeredAt: new Date() },
    });
    if (!count) throw new Refusal(409, "This request is already answered");
    const request = await tx.artistRequest.findUniqueOrThrow({ where: { id } });
    await tx.notification.create({
      data: { userId: request.userId, type: "ARTIST_REQUEST", message: "Staff answered your request about a fact on your page.", link: "/my-page" },
    });
    return request;
  };
  if (action === "decline") {
    await db.$transaction(finish);
    return { id };
  }
  return changeProfile(found.profileId, async (tx) => {
    const { profileId, kind, factId, factKind, value } = await finish(tx);
    if (kind === "NEW_FACT") {
      const data = { kind: factKind!, value: value as FactValue };
      const fact = await tx.profileFact.create({ data: { ...data, profileId } });
      await recordChange(tx, { profileId, userId: staffId, action: "add after request", target: `fact:${fact.id}`, after: data });
    } else {
      await returnToProposed(tx, profileId, { id: factId! });
      await recordChange(tx, { profileId, userId: staffId, action: "check again after dispute", target: `fact:${factId}` });
    }
    return { id };
  });
}
