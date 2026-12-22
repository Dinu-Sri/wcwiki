import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { POST as webRegister } from "@/app/api/auth/register/route";
import { PATCH as changeRole } from "@/app/api/admin/users/route";
import { POST as login } from "@/app/api/v1/app/auth/login/route";
import { POST as refresh } from "@/app/api/v1/app/auth/refresh/route";
import { POST as register } from "@/app/api/v1/app/auth/register/route";
import { requireApiKey } from "@/lib/api-auth";
import { secureVerifiedLink } from "@/lib/account-linking";
import { db } from "@/lib/db";
import { createUser, request, signInAs } from "./helpers";

const person = { name: "Ana", email: "Ana@Example.org", password: "long-enough-1", acceptedTerms: true };
const google = { email: "ana@example.org", provider: "google", providerAccountId: "g1" };

describe("registration and sign-in", () => {
  it.each([["website", webRegister], ["app", register]])("%s: creates an ordinary member once", async (_n, post) => {
    expect((await post(request("POST", { ...person, role: "SUPER_ADMIN" }))).status).toBe(201);
    const [user] = await db.user.findMany();
    expect(user).toMatchObject({ role: "USER", emailVerified: null });
    expect(user.hashedPassword).not.toContain(person.password);
    expect((await post(request("POST", { ...person, email: user.email }))).status).toBe(409);
    expect(await db.user.count()).toBe(1);
  });

  it("accepts only the right password", async () => {
    await register(request("POST", person));
    expect((await login(request("POST", { ...person, password: "wrong-password" }))).status).toBe(401);
    expect((await login(request("POST", person))).status).toBe(200);
  });

  it("lets a refresh token be used once", async () => {
    const { refreshToken } = (await (await register(request("POST", person))).json()).data;
    expect((await refresh(request("POST", { refreshToken }))).status).toBe(200);
    expect((await refresh(request("POST", { refreshToken }))).status).toBe(401);
  });

  it("locks out whoever registered an address they did not own", async () => {
    const { refreshToken } = (await (await register(request("POST", person))).json()).data;
    await secureVerifiedLink(google);
    expect((await login(request("POST", person))).status).toBe(401);
    expect((await refresh(request("POST", { refreshToken }))).status).toBe(401);
    expect((await db.user.findFirstOrThrow()).emailVerified).not.toBeNull();
  });
});

describe("roles and API keys", () => {
  it("lets only a super admin change roles", async () => {
    const target = await createUser();
    const change = () => changeRole(request("PATCH", { userId: target.id, role: "EDITOR" }));
    const role = async () => (await db.user.findUniqueOrThrow({ where: { id: target.id } })).role;
    await signInAs("APPROVER");
    expect((await change()).status).toBe(403);
    expect(await role()).toBe("USER");
    await signInAs("SUPER_ADMIN");
    expect((await change()).status).toBe(200);
    expect(await role()).toBe("EDITOR");
  });

  it.each([
    ["working", {}, null],
    ["disabled", { enabled: false }, 401],
    ["expired", { expiresAt: new Date(0) }, 401],
    ["read-only", { permissions: ["read"] }, 403],
  ])("%s key", async (_name, change, refused) => {
    const token = "wk_0123456789abcdef";
    const user = await createUser("EDITOR");
    await db.apiKey.create({
      data: {
        name: "k", keyPrefix: token.slice(0, 11), keyHash: await bcrypt.hash(token, 4),
        userId: user.id, permissions: ["read", "write"], ...change,
      },
    });
    const result = await requireApiKey(request("POST", {}, { Authorization: `Bearer ${token}` }), "write");
    if (refused) expect(result).toMatchObject({ status: refused });
    else expect(result).toMatchObject({ id: user.id });
  });
});
