import Link from "next/link";
import { FollowButton } from "@/components/community/FollowButton";

export type MemberRow = {
  id: string;
  name: string;
  username: string | null;
  imageUrl: string | null;
  bio?: string | null;
  youFollow?: boolean;
  isSelf?: boolean;
};

export function MemberList({
  members,
  signedIn,
  callbackUrl,
  empty,
}: {
  members: MemberRow[];
  signedIn: boolean;
  callbackUrl: string;
  empty: string;
}) {
  if (members.length === 0) {
    return <p className="rounded-xl border border-border bg-card px-4 py-6 text-sm text-muted">{empty}</p>;
  }

  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {members.map((member) => (
        <li key={member.id} className="flex items-center gap-3 px-4 py-3">
          {member.username ? (
            <Link href={`/members/${member.username}`} className="flex min-w-0 flex-1 items-center gap-3">
              {member.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={member.imageUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm text-primary">
                  {member.name[0]}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate font-medium text-foreground">{member.name}</span>
                <span className="block truncate text-xs text-muted">
                  {member.username ? `@${member.username}` : ""}
                  {member.bio ? ` · ${member.bio}` : ""}
                </span>
              </span>
            </Link>
          ) : (
            <span className="flex-1 font-medium">{member.name}</span>
          )}
          <FollowButton
            username={member.username}
            initialYouFollow={Boolean(member.youFollow)}
            isSelf={Boolean(member.isSelf)}
            signedIn={signedIn}
            callbackUrl={callbackUrl}
            compact
          />
        </li>
      ))}
    </ul>
  );
}
