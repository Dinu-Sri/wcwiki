import type { SharedValue } from "react-native-reanimated";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { StyleSheet, View } from "react-native";
import { colors } from "@/theme/tokens";

type Props = {
  boxX: SharedValue<number>;
  boxY: SharedValue<number>;
  boxW: SharedValue<number>;
  boxH: SharedValue<number>;
};

const ARM = 22;
const THICK = 3;

export function CropOverlay({ boxX, boxY, boxW, boxH }: Props) {
  const topDim = useAnimatedStyle(() => ({ height: Math.max(0, boxY.value) }));
  const bottomDim = useAnimatedStyle(() => ({ top: boxY.value + boxH.value }));
  const leftDim = useAnimatedStyle(() => ({
    top: boxY.value,
    height: boxH.value,
    width: Math.max(0, boxX.value),
  }));
  const rightDim = useAnimatedStyle(() => ({
    top: boxY.value,
    height: boxH.value,
    left: boxX.value + boxW.value,
  }));
  const frame = useAnimatedStyle(() => ({
    left: boxX.value,
    top: boxY.value,
    width: boxW.value,
    height: boxH.value,
  }));
  const v1 = useAnimatedStyle(() => ({
    left: boxX.value + boxW.value / 3,
    top: boxY.value,
    height: boxH.value,
  }));
  const v2 = useAnimatedStyle(() => ({
    left: boxX.value + (boxW.value * 2) / 3,
    top: boxY.value,
    height: boxH.value,
  }));
  const h1 = useAnimatedStyle(() => ({
    top: boxY.value + boxH.value / 3,
    left: boxX.value,
    width: boxW.value,
  }));
  const h2 = useAnimatedStyle(() => ({
    top: boxY.value + (boxH.value * 2) / 3,
    left: boxX.value,
    width: boxW.value,
  }));
  const nw = useAnimatedStyle(() => ({
    left: boxX.value - THICK,
    top: boxY.value - THICK,
  }));
  const ne = useAnimatedStyle(() => ({
    left: boxX.value + boxW.value - ARM + THICK,
    top: boxY.value - THICK,
  }));
  const sw = useAnimatedStyle(() => ({
    left: boxX.value - THICK,
    top: boxY.value + boxH.value - ARM + THICK,
  }));
  const se = useAnimatedStyle(() => ({
    left: boxX.value + boxW.value - ARM + THICK,
    top: boxY.value + boxH.value - ARM + THICK,
  }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.dim, topDim]} />
      <Animated.View style={[styles.dim, styles.bottomDim, bottomDim]} />
      <Animated.View style={[styles.dim, leftDim]} />
      <Animated.View style={[styles.dim, styles.rightDim, rightDim]} />

      <Animated.View style={[styles.frame, frame]} />
      <Animated.View style={[styles.thirdV, v1]} />
      <Animated.View style={[styles.thirdV, v2]} />
      <Animated.View style={[styles.thirdH, h1]} />
      <Animated.View style={[styles.thirdH, h2]} />

      <Animated.View style={[styles.arm, styles.nw, nw]} />
      <Animated.View style={[styles.arm, styles.ne, ne]} />
      <Animated.View style={[styles.arm, styles.sw, sw]} />
      <Animated.View style={[styles.arm, styles.se, se]} />
    </View>
  );
}

const styles = StyleSheet.create({
  dim: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  bottomDim: {
    bottom: 0,
  },
  rightDim: {
    right: 0,
  },
  frame: {
    position: "absolute",
    borderWidth: StyleSheet.hairlineWidth + 1,
    borderColor: "rgba(248,247,242,0.7)",
  },
  thirdV: {
    position: "absolute",
    width: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(248,247,242,0.28)",
  },
  thirdH: {
    position: "absolute",
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(248,247,242,0.28)",
  },
  arm: {
    position: "absolute",
    width: ARM,
    height: ARM,
    borderColor: colors.canvas,
  },
  nw: {
    borderTopWidth: THICK,
    borderLeftWidth: THICK,
  },
  ne: {
    borderTopWidth: THICK,
    borderRightWidth: THICK,
  },
  sw: {
    borderBottomWidth: THICK,
    borderLeftWidth: THICK,
  },
  se: {
    borderBottomWidth: THICK,
    borderRightWidth: THICK,
  },
});
