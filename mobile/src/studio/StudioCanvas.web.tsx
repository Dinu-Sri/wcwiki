import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import type { StudioState } from "@/src/studio/types";

export function StudioCanvas({ state, width, height }: { state: StudioState; width: number; height: number }) {
  return (
    <View style={{ width, height, backgroundColor: "transparent" }}>
      <Image source={state.uri} style={[styles.image, { width, height }]} contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: "transparent",
  },
});
