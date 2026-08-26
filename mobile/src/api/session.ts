import * as SecureStore from "expo-secure-store";
import type { MeUser } from "@/src/api/types";

const ACCESS = "wcwiki.accessToken";
const REFRESH = "wcwiki.refreshToken";
const USER = "wcwiki.user";

export type StoredSession = {
  accessToken: string;
  refreshToken: string;
  user: MeUser;
};

export async function readSession(): Promise<StoredSession | null> {
  const [accessToken, refreshToken, userJson] = await Promise.all([
    SecureStore.getItemAsync(ACCESS),
    SecureStore.getItemAsync(REFRESH),
    SecureStore.getItemAsync(USER),
  ]);
  if (!accessToken || !refreshToken || !userJson) return null;
  try {
    return { accessToken, refreshToken, user: JSON.parse(userJson) as MeUser };
  } catch {
    return null;
  }
}

export async function writeSession(session: StoredSession) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS, session.accessToken),
    SecureStore.setItemAsync(REFRESH, session.refreshToken),
    SecureStore.setItemAsync(USER, JSON.stringify(session.user)),
  ]);
}

export async function clearSession() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS),
    SecureStore.deleteItemAsync(REFRESH),
    SecureStore.deleteItemAsync(USER),
  ]);
}
