import Link from "next/link";

/** Where this page is on the site. The way back to the last list stands in the header. */
export function Crumbs({ path, here }: { path: [name: string, href: string][]; here: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 sm:mb-6 text-xs text-muted flex items-center gap-1.5 min-w-0">
      {[["Home", "/"], ...path].map(([name, href]) => (
        <span key={href} className="shrink-0 flex items-center gap-1.5">
          <Link href={href} className="hover:text-primary transition-colors">{name}</Link>
          <span aria-hidden="true">›</span>
        </span>
        ))}
      <span aria-current="page" className="text-foreground truncate">{here}</span>
    </nav>
  );
}
