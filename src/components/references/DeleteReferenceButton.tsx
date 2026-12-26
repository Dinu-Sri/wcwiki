"use client";

import { useRouter } from "next/navigation";
import { ActionButton } from "@/components/admin/profiles/ActionButton";

export function DeleteReferenceButton({ id }: { id: string }) {
  const router = useRouter();
  async function remove() {
    try {
      const response = await fetch(`/api/admin/painting-references/${id}`, { method: "DELETE" });
      if (!response.ok) return ((await response.json().catch(() => ({}))).error as string | undefined) ?? "The photo was not deleted.";
      router.refresh();
      return null;
    } catch {
      return "Network error.";
    }
  }
  return <ActionButton confirm="Delete this photo for good?" action={remove}>Delete</ActionButton>;
}
