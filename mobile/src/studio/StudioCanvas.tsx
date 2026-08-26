import {
  Canvas,
  Fill,
  Group,
  ImageShader,
  Rect,
  Shader,
  Skia,
  useImage,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import type { StudioState } from "@/src/studio/types";

const SKSL = `
uniform shader image;
uniform float levels;
uniform float threshold;
uniform float active;

half4 main(float2 xy) {
  half4 c = image.eval(xy);
  if (active < 0.5) {
    return c;
  }
  float luma = dot(c.rgb, half3(0.299, 0.587, 0.114));
  float shifted = clamp(luma + (threshold - 0.5) * 0.55, 0.0, 1.0);
  float denom = max(levels - 1.0, 1.0);
  float q = floor(shifted * levels + 0.0001) / denom;
  return half4(q, q, q, c.a);
}
`;

const effect = Skia?.RuntimeEffect?.Make(SKSL) ?? null;

type Props = {
  state: StudioState;
  width: number;
  height: number;
};

export function StudioCanvas({ state, width, height }: Props) {
  const image = useImage(state.uri);
  const uniforms = useMemo(
    () => ({
      levels: state.mode === "notan" ? 2 : state.levels,
      threshold: state.threshold,
      active: state.mode === "original" ? 0 : 1,
    }),
    [state.levels, state.mode, state.threshold]
  );

  if (!image || width < 8 || height < 8) {
    return <View style={[styles.fallback, { width, height }]} />;
  }

  const srcW = image.width();
  const srcH = image.height();
  const scale = Math.min(width / srcW, height / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const x = (width - drawW) / 2;
  const y = (height - drawH) / 2;

  return (
    <View style={{ width, height }}>
      <Canvas style={{ width, height }}>
        <Group
          transform={[{ translateX: x + drawW / 2 }, { translateY: y + drawH / 2 }, { scaleX: state.flipped ? -1 : 1 }, { translateX: -drawW / 2 }, { translateY: -drawH / 2 }]}
        >
          {effect && state.mode !== "original" ? (
            <Rect x={0} y={0} width={drawW} height={drawH}>
              <Shader source={effect} uniforms={uniforms}>
                <ImageShader
                  image={image}
                  fit="fill"
                  rect={{ x: 0, y: 0, width: drawW, height: drawH }}
                />
              </Shader>
            </Rect>
          ) : (
            <Rect x={0} y={0} width={drawW} height={drawH}>
              <Fill>
                <ImageShader
                  image={image}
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
        <View
          key={`v-${i}`}
          style={[styles.vLine, { left: `${(i / cols) * 100}%` }]}
        />
      ))}
      {lines.map((i) => (
        <View
          key={`h-${i}`}
          style={[styles.hLine, { top: `${(i / cols) * 100}%` }]}
        />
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
