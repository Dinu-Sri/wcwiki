import { createHash, randomBytes } from "crypto";
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import * as jose from "jose";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { appError, publicAssetUrl } from "@/lib/app-api";
import { secureVerifiedLink } from "@/lib/account-linking";
import { slugify } from "@/lib/utils";

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

type AppUser = {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  image: string | null;
  role: string;
  bio: string | null;
  country: string | null;
  specializations: string[];
  mediaInterests: string[];
  watercolorStartYear: number | null;
  isArtist: boolean;
  artistVerified: boolean;
};

function jwtSecret() {
  const secret = process.env.APP_JWT_SECRET || process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("APP_JWT_SECRET or NEXTAUTH_SECRET must be set");
  }
  return new TextEncoder().encode(secret);
}

function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function serializeMe(user: AppUser) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    imageUrl: publicAssetUrl(user.image),
    role: user.role,
    bio: user.bio,
    country: user.country,
    specializations: user.specializations,
    mediaInterests: user.mediaInterests,
    watercolorStartYear: user.watercolorStartYear,
    isArtist: user.isArtist,
    artistVerified: user.artistVerified,
  };
}

export async function uniqueUsername(seed: string) {
  const base = slugify(seed).replace(/[^a-z0-9-]/g, "").slice(0, 24) || "artist";
  let candidate = base;
  let n = 0;
  while (true) {
    const existing = await db.user.findFirst({ where: { username: candidate } });
    if (!existing) return candidate;
    n += 1;
    candidate = `${base.slice(0, 20)}${n}`;
  }
}

export async function issueAppSession(user: AppUser, req?: NextRequest) {
  const accessToken = await new jose.SignJWT({ sub: user.id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(jwtSecret());

  const refreshToken = randomBytes(32).toString("hex");
  await db.refreshToken.create({
    data: {
      tokenHash: hashRefreshToken(refreshToken),
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      userAgent: req?.headers.get("user-agent")?.slice(0, 200) || null,
    },
  });

  return {
    user: serializeMe(user),
    accessToken,
    refreshToken,
    expiresIn: ACCESS_TTL_SECONDS,
  };
}

export async function rotateRefreshToken(refreshToken: string, req?: NextRequest) {
  const tokenHash = hashRefreshToken(refreshToken);
  const stored = await db.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: true,
    },
  });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    return null;
  }

  await db.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  return issueAppSession(stored.user, req);
}

export async function revokeRefreshToken(refreshToken: string) {
  const tokenHash = hashRefreshToken(refreshToken);
  await db.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getAppUserId(req: NextRequest): Promise<string | null> {
  const header = req.headers.get("authorization") || req.headers.get("Authorization");
  if (header?.startsWith("Bearer ")) {
    const token = header.slice(7).trim();
    if (token && !token.startsWith("wk_")) {
      try {
        const { payload } = await jose.jwtVerify(token, jwtSecret());
        if (typeof payload.sub === "string") return payload.sub;
      } catch {
        // Fall through to the website session.
      }
    }
  }

  try {
    const session = await auth();
    if (session?.user?.id) return session.user.id;
  } catch {
    return null;
  }
  return null;
}

export async function requireAppUser(req: NextRequest) {
  const userId = await getAppUserId(req);
  if (!userId) {
    return appError("UNAUTHORIZED", "Sign in to continue.", 401);
  }
  return { id: userId };
}

const userSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  image: true,
  role: true,
  bio: true,
  country: true,
  specializations: true,
  mediaInterests: true,
  watercolorStartYear: true,
  isArtist: true,
  artistVerified: true,
} as const;

export async function loadAppUser(id: string) {
  return db.user.findUnique({ where: { id }, select: userSelect });
}

export async function registerWithPassword(input: {
  name: string;
  email: string;
  password: string;
  username?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const password = input.password;

  if (!name || !email || !password) {
    return { error: appError("INVALID_INPUT", "Name, email, and password are required.", 400) };
  }
  if (password.length < 8) {
    return { error: appError("WEAK_PASSWORD", "Password must be at least 8 characters.", 400) };
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { error: appError("EMAIL_TAKEN", "An account with this email already exists.", 409) };
  }

  let username: string;
  if (input.username?.trim()) {
    username = slugify(input.username).slice(0, 24);
    if (!username) {
      return { error: appError("INVALID_USERNAME", "Choose a simpler username.", 400) };
    }
    const taken = await db.user.findFirst({ where: { username } });
    if (taken) {
      return { error: appError("USERNAME_TAKEN", "That username is already taken.", 409) };
    }
  } else {
    username = await uniqueUsername(name || email.split("@")[0]);
  }
  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await db.user.create({
    data: {
      acceptedTermsAt: new Date(),
      name,
      email,
      username,
      hashedPassword,
    },
    select: userSelect,
  });

  return { user };
}

export async function loginWithPassword(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase();
  if (!email || !password) {
    return { error: appError("INVALID_INPUT", "Email and password are required.", 400) };
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user?.hashedPassword) {
    return { error: appError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401) };
  }

  const valid = await bcrypt.compare(password, user.hashedPassword);
  if (!valid) {
    return { error: appError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401) };
  }

  const loaded = await loadAppUser(user.id);
  if (!loaded) {
    return { error: appError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401) };
  }
  return { user: loaded };
}

export async function loginWithGoogleIdToken(idToken: string) {
  const audiences = [
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_ID_ANDROID,
    process.env.GOOGLE_CLIENT_ID_IOS,
  ].filter(Boolean) as string[];

  if (audiences.length === 0) {
    return { error: appError("GOOGLE_NOT_CONFIGURED", "Google sign-in is not configured.", 503) };
  }

  const JWKS = jose.createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
  let payload: jose.JWTPayload;
  try {
    const verified = await jose.jwtVerify(idToken, JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: audiences,
    });
    payload = verified.payload;
  } catch {
    return { error: appError("INVALID_GOOGLE_TOKEN", "Google sign-in could not be verified.", 401) };
  }

  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  if (!email || payload.email_verified !== true) {
    return { error: appError("GOOGLE_EMAIL_UNVERIFIED", "Google email is not verified.", 401) };
  }

  const name = typeof payload.name === "string" ? payload.name : email.split("@")[0];
  const image = typeof payload.picture === "string" ? payload.picture : null;
  const providerAccountId = typeof payload.sub === "string" ? payload.sub : "";

  if (!providerAccountId) {
    return { error: appError("INVALID_GOOGLE_TOKEN", "Google sign-in could not be verified.", 401) };
  }
  await secureVerifiedLink({ email, provider: "google", providerAccountId });

  let user = await db.user.findUnique({ where: { email } });
  if (!user) {
    user = await db.user.create({
      data: {
        name,
        email,
        image,
        emailVerified: new Date(),
        username: await uniqueUsername(name || email.split("@")[0]),
      },
    });
  } else {
    await db.user.update({
      where: { id: user.id },
      data: {
        ...(user.image || !image ? {} : { image }),
        ...(user.username ? {} : { username: await uniqueUsername(name || email.split("@")[0]) }),
      },
    });
  }

  if (providerAccountId) {
    const existingAccount = await db.account.findFirst({
      where: { provider: "google", providerAccountId },
    });
    if (!existingAccount) {
      await db.account.create({
        data: {
          userId: user.id,
          type: "oidc",
          provider: "google",
          providerAccountId,
        },
      });
    }
  }

  const loaded = await loadAppUser(user.id);
  if (!loaded) {
    return { error: appError("INVALID_GOOGLE_TOKEN", "Google sign-in could not be verified.", 401) };
  }
  return { user: loaded };
}
