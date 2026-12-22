import sanitizeHtml from "sanitize-html";

const LENGTH = /^-?[\d.]+(px|em|rem|%)?$/;
const MARGIN = /^(-?[\d.]+(px|em|rem|%)?|auto)(\s+(-?[\d.]+(px|em|rem|%)?|auto)){0,3}$/;

const options: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "div", "span",
    "strong", "b", "em", "i", "u", "s", "del", "mark", "small", "sub", "sup",
    "ul", "ol", "li", "blockquote", "pre", "code", "a", "img", "figure", "figcaption",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption",
  ],
  allowedAttributes: {
    "*": ["style"],
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    ol: ["start"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
  },
  allowedStyles: {
    "*": {
      "text-align": [/^(left|right|center|justify)$/],
      width: [LENGTH, /^auto$/],
      height: [LENGTH, /^auto$/],
      "max-width": [LENGTH],
      margin: [MARGIN],
      float: [/^(left|right|none)$/],
      display: [/^(block|inline|inline-block|flex)$/],
      "border-radius": [LENGTH],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: attribs.target ? { ...attribs, rel: "noopener noreferrer" } : attribs,
    }),
  },
};

/** Clean stored rich text before it is rendered as HTML. */
export function sanitizeRichHtml(html: string | null | undefined): string {
  return sanitizeHtml(html ?? "", options);
}
