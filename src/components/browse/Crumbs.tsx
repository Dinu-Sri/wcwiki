import Link from "next/link";
import { BackLink } from "./BackLink";

/** Where this page is on the site, and the way back to the list the visitor came from. */
export function Crumbs({ path, here }: { path: [name: string, href: string][]; here: string }) {
  return (
    <div className="mb-4 sm:mb-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted flex items-center gap-1.5 min-w-0">
        {[["Home", "/"], ...path].map(([name, href]) => (
          <span key={href} className="shrink-0 flex items-center gap-1.5">
            <Link href={href} className="hover:text-primary transition-colors">{name}</Link>
            <span aria-hidden="true">›</span>
          </span>
        ))}
        <span aria-current="page" className="text-foreground truncate">{here}</span>
      </nav>
      <BackLink />
    </div>
  );
}
