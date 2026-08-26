import {
  AlphaType,
  Canvas,
  ColorType,
  Fill,
  Group,
  ImageShader,
  Rect,
  Shader,
  Skia,
  useImage,
  type SkImage,
} from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { applyMassMap } from "@/src/studio/masses";
import type { StudioState } from "@/src/studio/types";

const SKSL = `
uniform shader image;
uniform float levels;
uniform float threshold;
uniform float active;
uniform float masses;
uniform float blur;

half4 sampleBlur(float2 xy) {
  if (blur < 0.45) {
    return image.eval(xy);
  }
  float s = blur;
  half4 acc = image.eval(xy);
  acc += image.eval(xy + float2(s, 0.0));
  acc += image.eval(xy + float2(-s, 0.0));
  acc += image.eval(xy + float2(0.0, s));
  acc += image.eval(xy + float2(0.0, -s));
  acc += image.eval(xy + float2(s, s));
  acc += image.eval(xy + float2(-s, s));
  acc += image.eval(xy + float2(s, -s));
  acc += image.eval(xy + float2(-s, -s));
  return acc / 9.0;
}

half4 main(float2 xy) {
  half4 c = sampleBlur(xy);
  if (active > 0.5) {
    float luma = dot(c.rgb, half3(0.299, 0.587, 0.114));
    float shifted = clamp(luma + (threshold - 0.5) * 0.55, 0.0, 1.0);
    float denom = max(levels - 1.0, 1.0);
    float q = floor(shifted * levels + 0.0001) / denom;
    c = half4(q, q, q, c.a);
  }
  if (masses > 1.5) {
    float m = masses;
    float denom = max(m - 1.0, 1.0);
    float luma = dot(c.rgb, half3(0.299, 0.587, 0.114));
    float q = floor(luma * m + 0.0001) / denom;
    half3 massColor = mix(c.rgb, half3(q, q, q), 0.5);
    massColor.r = floor(massColor.r * m + 0.0001) / denom;
    massColor.g = floor(massColor.g * m + 0.0001) / denom;
    massColor.b = floor(massColor.b * m + 0.0001) / denom;
    c.rgb = massColor;
  }
  return c;
}
`;

let effect = null as ReturnType<NonNullable<typeof Skia.RuntimeEffect>["Make"]> | null;
try {
  effect = Skia?.RuntimeEffect?.Make(SKSL) ?? null;
} catch {
  effect = null;
}

type Props = {
  state: StudioState;
  width: number;
  height: number;
};

export function StudioCanvas({ state, width, height }: Props) {
  const image = useImage(state.uri);
  const [massImage, setMassImage] = useState<SkImage | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!image || state.masses < 2) {
      setMassImage(null);
      return;
    }
    try {
      const w = image.width();
      const h = image.height();
      const pixels = image.readPixels();
      if (!pixels) {
        setMassImage(null);
        return;
      }
      const bytes = pixels instanceof Uint8Array ? pixels : new Uint8Array(pixels.buffer);
      applyMassMap(bytes, w, h, state.masses);
      const data = Skia.Data.fromBytes(bytes);
      const made =
        Skia.Image.MakeImage(
          {
            width: w,
            height: h,
            colorType: ColorType.RGBA_8888,
            alphaType: AlphaType.Unpremul,
          },
          data,
          w * 4
        ) ?? null;
      if (!cancelled) setMassImage(made);
    } catch {
      if (!cancelled) setMassImage(null);
    }
    return () => {
      cancelled = true;
    };
  }, [image, state.masses]);

  const source = massImage ?? image;
  const uniforms = useMemo(
    () => ({
      levels: state.mode === "notan" ? 2 : state.levels,
      threshold: state.threshold,
      active: state.mode === "original" ? 0 : 1,
      masses: massImage ? 0 : state.masses,
      blur: state.squint,
    }),
    [massImage, state.levels, state.masses, state.mode, state.squint, state.threshold]
  );

  const needsShader =
    Boolean(effect) &&
    (state.mode !== "original" || state.squint > 0.4 || (!massImage && state.masses > 1));

  if (!source || width < 8 || height < 8) {
    return <View style={[styles.fallback, { width, height }]} />;
  }

  const srcW = source.width();
  const srcH = source.height();
  const scale = Math.min(width / srcW, height / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const x = (width - drawW) / 2;
  const y = (height - drawH) / 2;

  return (
    <View style={{ width, height }}>
      <Canvas style={{ width, height }}>
        <Group
          transform={[
            { translateX: x + drawW / 2 },
            { translateY: y + drawH / 2 },
            { scaleX: state.flipped ? -1 : 1 },
            { translateX: -drawW / 2 },
            { translateY: -drawH / 2 },
          ]}
        >
          {needsShader && effect ? (
            <Rect x={0} y={0} width={drawW} height={drawH}>
              <Shader source={effect} uniforms={uniforms}>
                <ImageShader
                  image={source}
                  fit="fill"
                  rect={{ x: 0, y: 0, width: drawW, height: drawH }}
                />
              </Shader>
            </Rect>
          ) : (
            <Rect x={0} y={0} width={drawW} height={drawH}>
              <Fill>
                <ImageShader
                  image={source}
                  fit="fill"
                  rect={{ x: 0, y: 0, width: drawW, height: drawH }}
                />
              </Fill>
            </Rect>
          )}
        </Group>
      </Canvas>
      {state.grid > 1 ? <GridOverlay cols={state.grid} opacity={state.gridOpacity} /> : null}
    </View>
  );
}

function GridOverlay({ cols, opacity }: { cols: number; opacity: number }) {
  const lines = Array.from({ length: cols - 1 }, (_, i) => i + 1);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      {lines.map((i) => (
        <View key={`v-${i}`} style={[styles.vLine, { left: `${(i / cols) * 100}%` }]} />
      ))}
      {lines.map((i) => (
        <View key={`h-${i}`} style={[styles.hLine, { top: `${(i / cols) * 100}%` }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: "transparent",
  },
  vLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth + 1,
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  hLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth + 1,
    backgroundColor: "rgba(255,255,255,0.55)",
  },
});
