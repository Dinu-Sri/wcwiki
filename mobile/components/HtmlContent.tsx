import { Image } from "expo-image";
import { Linking, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  html: string;
  fallback?: string;
};

type Block =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; html: string }
  | { type: "quote"; html: string }
  | { type: "li"; html: string }
  | { type: "image"; src: string; alt?: string };

export function HtmlContent({ html, fallback }: Props) {
  const source = html?.trim() || "";
  const blocks = source ? parseBlocks(source) : [];

  if (blocks.length === 0) {
    const text = fallback?.trim();
    if (!text) return null;
    return <Text style={styles.paragraph}>{text}</Text>;
  }

  return (
    <View style={styles.wrap}>
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <Text key={index} style={block.level === 1 ? styles.h1 : block.level === 2 ? styles.h2 : styles.h3}>
              {block.text}
            </Text>
          );
        }
        if (block.type === "image") {
          return (
            <View key={index} style={styles.figure}>
              <Image source={block.src} style={styles.image} contentFit="cover" />
              {block.alt ? <Text style={styles.caption}>{block.alt}</Text> : null}
            </View>
          );
        }
        if (block.type === "li") {
          return (
            <View key={index} style={styles.liRow}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.liText}>
                <Inline html={block.html} />
              </Text>
            </View>
          );
        }
        if (block.type === "quote") {
          return (
            <View key={index} style={styles.quote}>
              <Text style={styles.quoteText}>
                <Inline html={block.html} />
              </Text>
            </View>
          );
        }
        return (
          <Text key={index} style={styles.paragraph}>
            <Inline html={block.html} />
          </Text>
        );
      })}
    </View>
  );
}

function Inline({ html }: { html: string }) {
  const parts = splitInline(html);
  return (
    <>
      {parts.map((part, index) => {
        if (part.href) {
          return (
            <Text
              key={index}
              style={styles.link}
              onPress={() => Linking.openURL(part.href!).catch(() => {})}
            >
              {part.text}
            </Text>
          );
        }
        return (
          <Text
            key={index}
            style={[part.bold && styles.bold, part.italic && styles.italic]}
          >
            {part.text}
          </Text>
        );
      })}
    </>
  );
}

function parseBlocks(html: string): Block[] {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const blocks: Block[] = [];
  const pattern =
    /<(h[1-3]|p|li|blockquote|figure|img)(\s[^>]*)?>([\s\S]*?)<\/\1>|<img([^>]*?)\/?>/gi;
  let match: RegExpExecArray | null;
  let last = 0;
  while ((match = pattern.exec(cleaned))) {
    const gap = stripTags(cleaned.slice(last, match.index)).trim();
    if (gap) blocks.push({ type: "paragraph", html: gap });
    last = match.index + match[0].length;

    const imgOnly = match[4];
    if (imgOnly != null || (match[1] && match[1].toLowerCase() === "img")) {
      const attrs = imgOnly || match[2] || match[0];
      const src = attr(attrs, "src");
      if (src) blocks.push({ type: "image", src, alt: attr(attrs, "alt") || undefined });
      continue;
    }

    const tag = match[1].toLowerCase();
    const inner = match[3] || "";
    if (tag === "h1" || tag === "h2" || tag === "h3") {
      blocks.push({
        type: "heading",
        level: Number(tag[1]) as 1 | 2 | 3,
        text: stripTags(inner).trim(),
      });
    } else if (tag === "li") {
      blocks.push({ type: "li", html: inner });
    } else if (tag === "blockquote") {
      blocks.push({ type: "quote", html: inner });
    } else if (tag === "figure") {
      const src = attr(inner, "src") || /src=["']([^"']+)["']/i.exec(inner)?.[1];
      if (src) {
        const alt = /alt=["']([^"']*)["']/i.exec(inner)?.[1];
        blocks.push({ type: "image", src, alt });
      } else {
        const text = stripTags(inner).trim();
        if (text) blocks.push({ type: "paragraph", html: text });
      }
    } else {
      const text = inner.trim();
      if (text) blocks.push({ type: "paragraph", html: text });
    }
  }
  const tail = stripTags(cleaned.slice(last)).trim();
  if (tail) blocks.push({ type: "paragraph", html: tail });
  return blocks.filter((block) => {
    if (block.type === "image") return Boolean(block.src);
    if (block.type === "heading") return Boolean(block.text);
    return Boolean(stripTags("html" in block ? block.html : "").trim() || ("text" in block && block.text));
  });
}

function splitInline(html: string) {
  const pieces: { text: string; bold?: boolean; italic?: boolean; href?: string }[] = [];
  const pattern = /<(strong|b|em|i|a)(\s[^>]*)?>([\s\S]*?)<\/\1>|<br\s*\/?>/gi;
  let match: RegExpExecArray | null;
  let last = 0;
  while ((match = pattern.exec(html))) {
    const before = decode(stripTags(html.slice(last, match.index)));
    if (before) pieces.push({ text: before });
    last = match.index + match[0].length;
    if (/^<br/i.test(match[0])) {
      pieces.push({ text: "\n" });
      continue;
    }
    const tag = match[1].toLowerCase();
    const text = decode(stripTags(match[3] || ""));
    if (!text) continue;
    if (tag === "a") {
      pieces.push({ text, href: attr(match[2] || "", "href") || undefined });
    } else if (tag === "strong" || tag === "b") {
      pieces.push({ text, bold: true });
    } else {
      pieces.push({ text, italic: true });
    }
  }
  const tail = decode(stripTags(html.slice(last)));
  if (tail) pieces.push({ text: tail });
  return pieces;
}

function attr(source: string, name: string) {
  const match = new RegExp(`${name}=["']([^"']+)["']`, "i").exec(source);
  return match?.[1] ?? "";
}

function stripTags(value: string) {
  return value.replace(/<[^>]+>/g, " ");
}

function decode(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
  },
  h1: {
    fontFamily: fonts.serifBold,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  h2: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    lineHeight: 28,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  h3: {
    fontFamily: fonts.serifSemibold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  paragraph: {
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  liRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingLeft: spacing.xs,
  },
  bullet: {
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    lineHeight: 26,
    color: colors.teal,
  },
  liText: {
    flex: 1,
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: colors.teal,
    paddingLeft: spacing.md,
  },
  quoteText: {
    fontFamily: fonts.serifItalic,
    fontSize: 16,
    lineHeight: 26,
    color: colors.textSecondary,
  },
  figure: {
    marginVertical: spacing.sm,
  },
  image: {
    width: "100%",
    height: 200,
    borderRadius: radii.md,
    backgroundColor: colors.subtle,
  },
  caption: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },
  link: {
    color: colors.teal,
    textDecorationLine: "underline",
  },
  bold: {
    fontFamily: fonts.sansSemibold,
  },
  italic: {
    fontFamily: fonts.serifItalic,
  },
});
