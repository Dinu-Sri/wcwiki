import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { CropOverlay } from "@/src/studio/CropOverlay";
import {
  HANDLE_HIT,
  MAX_SCALE,
  MIN_SCALE,
  applyAspect,
  clamp,
  defaultCropBox,
  hitTestCrop,
  moveCrop,
  resizeCrop,
  type DragKind,
  type Rect,
} from "@/src/studio/geometry";
import { StudioCanvas } from "@/src/studio/StudioCanvas";
import type { StudioState } from "@/src/studio/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export type ViewTransform = { scale: number; tx: number; ty: number };

export type StudioViewportHandle = {
  getTransform: () => ViewTransform;
  getCropBox: () => Rect;
  applyAspect: (aspect: number) => void;
  resetView: () => void;
  zoomBy: (factor: number) => void;
};

type Props = {
  state: StudioState;
  width: number;
  height: number;
  cropMode: boolean;
  cropAspect: number;
  colorMode?: boolean;
  onSamplePoint?: (x: number, y: number) => void;
};

export const StudioViewport = forwardRef<StudioViewportHandle, Props>(function StudioViewport(
  { state, width, height, cropMode, cropAspect, colorMode = false, onSamplePoint },
  ref
) {
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startScale = useSharedValue(1);
  const startTx = useSharedValue(0);
  const startTy = useSharedValue(0);
  const boxX = useSharedValue(0);
  const boxY = useSharedValue(0);
  const boxW = useSharedValue(width);
  const boxH = useSharedValue(height);
  const sw = useSharedValue(width);
  const sh = useSharedValue(height);
  const aspectSv = useSharedValue(cropAspect);
  const cropOn = useSharedValue(cropMode ? 1 : 0);
  const colorOn = useSharedValue(colorMode ? 1 : 0);
  const kind = useSharedValue<DragKind>("image");
  const sampleRef = useRef(onSamplePoint);
  sampleRef.current = onSamplePoint;
  const [zoomLabel, setZoomLabel] = useState("100%");
  const [showZoom, setShowZoom] = useState(false);

  useEffect(() => {
    sw.value = width;
    sh.value = height;
  }, [height, sh, sw, width]);

  useEffect(() => {
    aspectSv.value = cropAspect;
  }, [aspectSv, cropAspect]);

  useEffect(() => {
    colorOn.value = colorMode ? 1 : 0;
  }, [colorMode, colorOn]);

  const lastStage = useRef({ w: 0, h: 0, crop: false });
  useEffect(() => {
    cropOn.value = cropMode ? 1 : 0;
    if (!cropMode) {
      lastStage.current = { w: width, h: height, crop: false };
      return;
    }
    if (width < 8 || height < 8) return;
    const stageChanged =
      !lastStage.current.crop ||
      lastStage.current.w !== width ||
      lastStage.current.h !== height;
    lastStage.current = { w: width, h: height, crop: true };
    if (!stageChanged) return;
    const box = defaultCropBox(width, height, cropAspect);
    boxX.value = box.x;
    boxY.value = box.y;
    boxW.value = box.w;
    boxH.value = box.h;
  }, [boxH, boxW, boxX, boxY, cropAspect, cropMode, cropOn, height, width]);

  useAnimatedReaction(
    () => Math.round(scale.value * 100),
    (value, previous) => {
      if (value === previous) return;
      runOnJS(setZoomLabel)(`${value}%`);
      runOnJS(setShowZoom)(value !== 100);
    }
  );

  useImperativeHandle(ref, () => ({
    getTransform: () => ({ scale: scale.value, tx: tx.value, ty: ty.value }),
    getCropBox: () => ({ x: boxX.value, y: boxY.value, w: boxW.value, h: boxH.value }),
    applyAspect: (aspect: number) => {
      aspectSv.value = aspect;
      const current = { x: boxX.value, y: boxY.value, w: boxW.value, h: boxH.value };
      if (aspect <= 0) return;
      const next = applyAspect(current, aspect, sw.value, sh.value);
      boxX.value = next.x;
      boxY.value = next.y;
      boxW.value = next.w;
      boxH.value = next.h;
    },
    resetView: () => {
      scale.value = withTiming(1, { duration: 180 });
      tx.value = withTiming(0, { duration: 180 });
      ty.value = withTiming(0, { duration: 180 });
      startScale.value = 1;
      startTx.value = 0;
      startTy.value = 0;
    },
    zoomBy: (factor: number) => {
      const next = clamp(scale.value * factor, MIN_SCALE, MAX_SCALE);
      const ratio = scale.value === 0 ? 1 : next / scale.value;
      const cx = sw.value / 2;
      const cy = sh.value / 2;
      scale.value = next;
      tx.value = cx - (cx - tx.value) * ratio;
      ty.value = cy - (cy - ty.value) * ratio;
      startScale.value = next;
      startTx.value = tx.value;
      startTy.value = ty.value;
    },
  }));

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      startScale.value = scale.value;
      startTx.value = tx.value;
      startTy.value = ty.value;
      kind.value = "image";
    })
    .onUpdate((event) => {
      const next = clamp(startScale.value * event.scale, MIN_SCALE, MAX_SCALE);
      const cx = sw.value / 2;
      const cy = sh.value / 2;
      const ratio = startScale.value === 0 ? 1 : next / startScale.value;
      scale.value = next;
      tx.value = event.focalX - cx - (event.focalX - cx - startTx.value) * ratio;
      ty.value = event.focalY - cy - (event.focalY - cy - startTy.value) * ratio;
    })
    .onEnd(() => {
      startScale.value = scale.value;
      startTx.value = tx.value;
      startTy.value = ty.value;
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .maxPointers(2)
    .minDistance(6)
    .onBegin((event) => {
      startTx.value = tx.value;
      startTy.value = ty.value;
      if (cropOn.value < 0.5) {
        kind.value = "image";
        return;
      }
      kind.value = hitTestCrop(event.x, event.y, {
        x: boxX.value,
        y: boxY.value,
        w: boxW.value,
        h: boxH.value,
      }, HANDLE_HIT);
    })
    .onChange((event) => {
      if (event.numberOfPointers > 1 || kind.value === "image") {
        tx.value += event.changeX;
        ty.value += event.changeY;
        return;
      }
      const current = { x: boxX.value, y: boxY.value, w: boxW.value, h: boxH.value };
      const drag = kind.value;
      const next =
        drag === "move"
          ? moveCrop(current, event.changeX, event.changeY, sw.value, sh.value)
          : resizeCrop(
              current,
              drag,
              event.changeX,
              event.changeY,
              sw.value,
              sh.value,
              aspectSv.value
            );
      boxX.value = next.x;
      boxY.value = next.y;
      boxW.value = next.w;
      boxH.value = next.h;
    })
    .onEnd(() => {
      startTx.value = tx.value;
      startTy.value = ty.value;
      kind.value = "image";
    });

  function emitSample(x: number, y: number) {
    sampleRef.current?.(x, y);
  }

  const sampleTap = Gesture.Tap()
    .maxDuration(240)
    .onEnd((event) => {
      if (colorOn.value < 0.5 || cropOn.value > 0.5) return;
      runOnJS(emitSample)(event.x, event.y);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .enabled(!colorMode)
    .onEnd((event) => {
      if (scale.value > 1.05) {
        scale.value = withTiming(1, { duration: 180 });
        tx.value = withTiming(0, { duration: 180 });
        ty.value = withTiming(0, { duration: 180 });
        startScale.value = 1;
        startTx.value = 0;
        startTy.value = 0;
        return;
      }
      const next = 2.4;
      const cx = sw.value / 2;
      const cy = sh.value / 2;
      scale.value = withTiming(next, { duration: 180 });
      tx.value = withTiming(-(event.x - cx) * (next - 1), { duration: 180 });
      ty.value = withTiming(-(event.y - cy) * (next - 1), { duration: 180 });
      startScale.value = next;
    });

  const composed = colorMode
    ? Gesture.Simultaneous(pinch, pan, sampleTap)
    : Gesture.Simultaneous(pinch, pan, doubleTap);

  if (width < 8 || height < 8) {
    return <View style={[styles.stage, { width, height }]} />;
  }

  return (
    <View style={[styles.stage, { width, height }]}>
      <GestureDetector gesture={composed}>
        <View collapsable={false} style={styles.fill}>
          <Animated.View pointerEvents="none" style={[styles.fill, imageStyle]}>
            <StudioCanvas state={state} width={width} height={height} />
          </Animated.View>
          {cropMode ? (
            <CropOverlay boxX={boxX} boxY={boxY} boxW={boxW} boxH={boxH} />
          ) : null}
        </View>
      </GestureDetector>
      {showZoom ? (
        <View pointerEvents="none" style={styles.zoomBadge}>
          <Text style={styles.zoomLabel}>{zoomLabel}</Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  stage: {
    overflow: "hidden",
    backgroundColor: colors.studio,
    borderRadius: 8,
  },
  fill: {
    flex: 1,
  },
  zoomBadge: {
    position: "absolute",
    top: spacing.md,
    alignSelf: "center",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  zoomLabel: {
    backgroundColor: "rgba(0,0,0,0.55)",
    color: colors.canvas,
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    overflow: "hidden",
  },
});
