import { auth } from "@/lib/auth";
import { isCmsAdmin, isCommunityAdmin } from "@/lib/moderation";

export async function getStaffSession() {
  const session = await auth();
  if (!session?.user) return null;
  return session;
}

export function canOpenAdmin(role?: string | null) {
  return isCommunityAdmin(role) || isCmsAdmin(role);
}
