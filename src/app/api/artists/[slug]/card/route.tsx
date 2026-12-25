import fs from "fs/promises";
import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { type LivePage, loadPublished } from "@/lib/profiles/load";
import { cardLines, pageVersion, pictureFor } from "@/lib/profiles/share";
import { fontFile, kept, pictureFile } from "@/lib/profiles/share-files";

const WIDTH = 1200;
const HEIGHT = 630;
const TEXT_WIDTH = 552;

/** The largest size at which the longest word and all lines fit. */
function nameSize(name: string, width: number, height: number, largest: number) {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  for (let size = largest; size > 30; size -= 4) {
    const letter = size * 0.52;
    const lines = Math.ceil((name.length * letter * 1.15) / width);
    if (longest * letter <= width && lines * size * 1.05 <= height) return size;
  }
  return 30;
}

async function draw(page: LivePage) {
  const picture = pictureFor(page);
  const painting = picture && (await pictureFile(picture.url, WIDTH - TEXT_WIDTH, HEIGHT));
  const { line, foot } = cardLines(page);
  const colours = painting
    ? { background: "#20323A", name: "#FFFFFF", text: "#D5E1E4" }
    : { background: "#E8EFEF", name: "#20323A", text: "#3E535A" };
  const [regular, semibold, display] = await Promise.all(
    (["Geist-Regular", "Geist-SemiBold", "LibreCaslonDisplay-Regular"] as const).map((name) => fs.readFile(fontFile(name)))
  );
  // Emoji would be fetched from another site.
  const name = page.profile.name.replace(/\p{Extended_Pictographic}/gu, "").slice(0, 160);
  const size = painting ? nameSize(name, TEXT_WIDTH - 112, 300, 92) : nameSize(name, WIDTH - 144, 300, 132);

  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: colours.background, fontFamily: "Geist", color: colours.text }}>
        <div style={{ width: painting ? TEXT_WIDTH : WIDTH, padding: painting ? 56 : 72, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 600, color: colours.name }}>wcWIKI</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Caslon, Geist", fontSize: size, lineHeight: 1.05, color: colours.name, wordBreak: "break-word" }}>{name}</div>
            <div style={{ display: "flex", marginTop: 20, fontSize: painting ? 31 : 36, lineHeight: 1.35 }}>{line.slice(0, 120)}</div>
          </div>
          <div style={{ display: "flex", fontSize: 27, lineHeight: 1.35 }}>{foot}</div>
        </div>
        {painting ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" src={`data:image/jpeg;base64,${painting.toString("base64")}`} width={WIDTH - TEXT_WIDTH} height={HEIGHT} />
        ) : null}
      </div>
    ),
    {
      width: WIDTH, height: HEIGHT,
      fonts: [
        { name: "Geist", data: regular, weight: 400 }, { name: "Geist", data: semibold, weight: 600 }, { name: "Caslon", data: display, weight: 400 },
      ],
    }
  );
  // Some networks refuse large previews, and a painting is much smaller as a JPEG.
  return sharp(Buffer.from(await image.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

// GET /api/artists/[slug]/card — the picture that networks show for a shared link
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const page = await loadPublished((await params).slug);
  if (!page) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const data = await kept(page.slug, pageVersion(page), "jpg", () => draw(page));
  return new NextResponse(new Uint8Array(data), {
    // Artists may ask us to remove an image, so copies elsewhere must expire soon.
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
