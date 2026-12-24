import { redirect } from "next/navigation";
import { ProfileList } from "@/components/admin/profiles/ProfileList";
import { auth } from "@/lib/auth";
import { isReviewer } from "@/lib/content-visibility";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminProfilesPage() {
  if (!isReviewer((await auth())?.user)) redirect("/dashboard?error=forbidden");
  const artists = await db.artist.findMany({
    where: { profile: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return <ProfileList artists={artists} />;
}
