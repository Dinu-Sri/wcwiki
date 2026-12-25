import path from "path";
import { describe, expect, it } from "vitest";
import { returnPath, slugify } from "@/lib/utils";
import { canViewArticle } from "@/lib/content-visibility";
import { parseEdit } from "@/lib/editable-fields";
import { resolvePublicUpload } from "@/lib/public-uploads";
import { sanitizeRichHtml } from "@/lib/safe-html";
import { highlightHtml, jsonLdHtml } from "@/lib/safe-text";

describe("slugify", () => {
  it.each([
    ["Albrecht Dürer", "albrecht-durer"], ["Eugène Delacroix", "eugene-delacroix"], ["Bjørn Łukasz Groß", "bjorn-lukasz-gross"],
    ["  J.M.W. Turner ", "jmw-turner"], ["Rouen, View from Bon-Secours", "rouen-view-from-bon-secours"], ["簡忠威", ""],
  ])("writes %s as %s", (text, slug) => expect(slugify(text)).toBe(slug));
});

describe("parseEdit", () => {
  it.each([
    ["ARTICLE", "status"], ["ARTICLE", "authorId"], ["ARTICLE", "slug"],
    ["ARTIST", "connectedUserId"], ["PAINTING", "artistId"], ["ARTIST", "constructor"], ["ARTIST", "body"],
  ] as const)("refuses %s.%s", (type, field) => {
    expect(parseEdit(type, field, "x").ok).toBe(false);
  });

  it("accepts every field the edit forms send", () => {
    const refs = JSON.stringify([{ title: "Book" }, { title: "Site", url: "https://example.org" }]);
    for (const [type, field, value] of [
      ["ARTIST", "bio", null], ["ARTIST", "nationality", "British"], ["ARTIST", "website", "https://example.org"],
      ["ARTIST", "socialLinks", '{"instagram":"https://instagram.com/a","x":""}'], ["ARTIST", "references", refs],
      ["PAINTING", "description", "d"], ["PAINTING", "medium", "m"], ["PAINTING", "surface", null],
      ["PAINTING", "images", '["/uploads/paintings/a.webp"]'],
      ["ARTICLE", "title", "t"], ["ARTICLE", "body", "<p>b</p>"], ["ARTICLE", "excerpt", null], ["ARTICLE", "references", refs],
    ] as const) {
      expect(parseEdit(type, field, value), `${type}.${field}`).toMatchObject({ ok: true });
    }
  });

  it("refuses script links, broken JSON and empty titles", () => {
    expect(parseEdit("ARTIST", "website", "javascript:alert(1)").ok).toBe(false);
    expect(parseEdit("ARTIST", "socialLinks", '{"x":"javascript:alert(1)"}').ok).toBe(false);
    expect(parseEdit("ARTICLE", "references", '[{"url":"javascript:alert(1)"}]').ok).toBe(false);
    expect(parseEdit("PAINTING", "images", "{oops").ok).toBe(false);
    expect(parseEdit("ARTICLE", "title", "  ").ok).toBe(false);
  });
});

describe("canViewArticle", () => {
  const draft = { status: "DRAFT", authorId: "author" };
  it("shows drafts to the author and editing staff only", () => {
    expect(canViewArticle(draft, null)).toBe(false);
    expect(canViewArticle(draft, { id: "other", role: "USER" })).toBe(false);
    expect(canViewArticle(draft, { id: "author", role: "USER" })).toBe(true);
    expect(canViewArticle(draft, { id: "other", role: "EDITOR" })).toBe(true);
    expect(canViewArticle({ ...draft, status: "APPROVED" }, null)).toBe(true);
  });
});

describe("resolvePublicUpload", () => {
  it("serves images, including subfolders", () => {
    const found = resolvePublicUpload("uploads", ["references", "thumbs", "a.webp"]);
    expect(found?.filePath).toBe(path.resolve("uploads/references/thumbs/a.webp"));
    expect(found?.contentType).toBe("image/webp");
  });
  it.each([
    [["logs", "app-2026-01-01.jsonl"]], [["LOGS", "a.webp"]], [["a.jsonl"]], [[".hidden.webp"]],
    [["..", "secret.webp"]], [["..", "uploads-old", "a.webp"]], [["../../etc/a.png"]], [[]],
  ])("refuses %j", (parts) => {
    expect(resolvePublicUpload("uploads", parts)).toBeNull();
  });
});

describe("sanitizeRichHtml", () => {
  it("removes scripts, handlers, frames and script links", () => {
    const html = sanitizeRichHtml(
      '<p onclick="a()">Hi</p><script>a()</script><img src=x onerror=a()><iframe src="https://e.org"></iframe><a href="java&#10;script:a()">l</a><svg onload=a()>'
    );
    expect(html).not.toMatch(/script|onclick|onerror|onload|iframe|svg/i);
    expect(html).toContain("<p>Hi</p>");
  });
  it("keeps resized images, alignment, links and entities", () => {
    const html = sanitizeRichHtml(
      '<p style="text-align: center">1775&ndash;1851</p><img src="/uploads/articles/a.webp" alt="A" style="width: 320px; height: auto; margin: 0 auto;"><a href="https://e.org" target="_blank">l</a>'
    );
    expect(html).toContain("text-align:center");
    expect(html).toMatch(/1775(–|&ndash;)1851/);
    expect(html).toContain('src="/uploads/articles/a.webp"');
    expect(html).toContain("width:320px");
    expect(html).toContain("margin:0 auto");
    expect(html).toContain('rel="noopener noreferrer"');
  });
  it("handles missing text", () => expect(sanitizeRichHtml(null)).toBe(""));
});

describe("safe text", () => {
  it("keeps highlights and entities, drops other markup", () => {
    expect(highlightHtml("<p>1775&ndash;1851 <mark>Turner</mark></p>").trim()).toBe("1775&ndash;1851 <mark>Turner</mark>");
  });
  it("cannot be broken by tags split around a highlight", () => {
    const html = highlightHtml('<img src=x onerror="<mark>alert</mark>(1)">');
    expect(html.replace(/<\/?mark>/g, "")).not.toMatch(/[<>]/);
  });
  it("cannot close a JSON-LD script", () => {
    const html = jsonLdHtml({ name: "</script><script>a()" });
    expect(html).not.toContain("<");
    expect(JSON.parse(html).name).toBe("</script><script>a()");
  });
});

describe("returnPath", () => {
  it.each([["/artists/x/claim", "/artists/x/claim"], [null, "/"], ["", "/"], ["https://example.org", "/"], ["//example.org", "/"], ["/\\example.org", "/"], ["javascript:alert(1)", "/"], ["/\t/example.org", "/"], ["/\n\\example.org", "/"], ["/a?b=/c#d", "/a?b=/c#d"]])(
    "%s goes to %s", (given, expected) => expect(returnPath(given)).toBe(expected)
  );
});
