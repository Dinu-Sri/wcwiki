import { redirect } from "next/navigation";
import { ProfileEditor } from "@/components/admin/profiles/ProfileEditor";
import { auth } from "@/lib/auth";
import { isReviewer } from "@/lib/content-visibility";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage({ params }: { params: Promise<{ id: string }> }) {
  if (!isReviewer((await auth())?.user)) redirect("/dashboard?error=forbidden");
  return <ProfileEditor id={(await params).id} />;
}
