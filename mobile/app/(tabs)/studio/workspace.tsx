import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  Alert,
  Image as RNImage,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StudioCanvas } from "@/src/studio/StudioCanvas";
import { saveStudy } from "@/src/studio/storage";
import { defaultStudioState, type StudioMode, type StudioState } from "@/src/studio/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Tool = "none" | "grid" | "crop" | "color";

export default function StudioWorkspace() {
  const params = useLocalSearchParams<{ uri?: string; title?: string; slug?: string }>();
  const uri = Array.isArray(params.uri) ? params.uri[0] : params.uri;
  const title = Array.isArray(params.title) ? params.title[0] : params.title;
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { width } = useWindowDimensions();
  const [state, setState] = useState<StudioState | null>(
    uri ? defaultStudioState(decodeURIComponent(uri), decodeURIComponent(title || "Study"), slug) : null
  );
  const [tool, setTool] = useState<Tool>("none");
  const [busy, setBusy] = useState(false);
  const [sampled, setSampled] = useState<string | null>(null);

  const canvasSize = useMemo(() => {
    const w = width - spacing.xl * 2;
    return { width: w, height: Math.round(w * 0.72) };
  }, [width]);

  if (!state) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.missing}>No image selected.</Text>
      </SafeAreaView>
    );
  }

  const showLevels = state.mode !== "original";

  async function flip() {
    setState((current) => (current ? { ...current, flipped: !current.flipped } : current));
  }

  async function applyCrop(ratio: number | null) {
    if (!state || ratio == null) {
      setTool("none");
      return;
    }
    setBusy(true);
    try {
      const size = await new Promise<{ w: number; h: number }>((resolve, reject) => {
        RNImage.getSize(state.uri, (w, h) => resolve({ w, h }), reject);
      });
      const current = size.w / size.h;
      let cropW = size.w;
      let cropH = size.h;
      if (current > ratio) {
        cropW = Math.round(size.h * ratio);
      } else {
        cropH = Math.round(size.w / ratio);
      }
      const originX = Math.round((size.w - cropW) / 2);
      const originY = Math.round((size.h - cropH) / 2);
      const saved = await manipulateAsync(
        state.uri,
        [{ crop: { originX, originY, width: cropW, height: cropH } }],
        { compress: 0.9, format: SaveFormat.JPEG }
      );
      setState({ ...state, uri: saved.uri });
    } catch {
      Alert.alert("Crop", "Could not crop this image.");
    } finally {
      setBusy(false);
      setTool("none");
    }
  }

  async function onSave() {
    if (!state) return;
    setBusy(true);
    try {
      await saveStudy(state, state.uri);
      Alert.alert("Study saved", "Saved on this device. Open Studio to see recent studies.");
    } catch {
      Alert.alert("Save failed", "Could not save this study on the device.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color="#F8F7F2" />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          {state.title}
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.stage}>
        <StudioCanvas state={state} width={canvasSize.width} height={canvasSize.height} />
      </View>

      <View style={styles.panel}>
        <Segment
          options={[
            { key: "original", label: "Original" },
            { key: "values", label: "Values" },
            { key: "notan", label: "Notan" },
          ]}
          value={state.mode}
          onChange={(mode) =>
            setState({
              ...state,
              mode: mode as StudioMode,
              levels: mode === "notan" ? 2 : state.levels === 2 ? 3 : state.levels,
            })
          }
        />

        {showLevels && state.mode === "values" ? (
          <Segment
            options={[
              { key: "2", label: "2" },
              { key: "3", label: "3" },
              { key: "5", label: "5" },
              { key: "7", label: "7" },
            ]}
            value={String(state.levels)}
            onChange={(key) => setState({ ...state, levels: Number(key) as 2 | 3 | 5 | 7 })}
          />
        ) : null}

        {showLevels ? (
          <View style={styles.sliderRow}>
            <Text style={styles.sliderLabel}>Threshold</Text>
            <Slider
              style={styles.slider}
              minimumValue={0.15}
              maximumValue={0.85}
              value={state.threshold}
              minimumTrackTintColor={colors.teal}
              maximumTrackTintColor="#4a5056"
              thumbTintColor="#F8F7F2"
              onValueChange={(threshold) => setState({ ...state, threshold })}
            />
            <Text style={styles.sliderValue}>{Math.round(state.threshold * 100)}%</Text>
          </View>
        ) : null}

        <View style={styles.tools}>
          <ToolButton icon="crop-outline" label="Crop" onPress={() => setTool("crop")} />
          <ToolButton icon="grid-outline" label="Grid" onPress={() => setTool("grid")} />
          <ToolButton
            icon="color-palette-outline"
            label="Color"
            onPress={() => setTool("color")}
          />
          <ToolButton icon="swap-horizontal-outline" label="Flip" onPress={flip} />
        </View>

        <Pressable onPress={onSave} style={[styles.primary, busy && styles.disabled]}>
          <Ionicons name="download-outline" size={18} color="#fff" />
          <Text style={styles.primaryLabel}>{busy ? "Saving…" : "Save study"}</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            Alert.alert(
              "Add to project",
              "Painting projects ship next. Your study can still be saved on this device."
            )
          }
          style={styles.secondary}
        >
          <Text style={styles.secondaryLabel}>+ Add to project</Text>
        </Pressable>
      </View>

      <Modal visible={tool !== "none"} transparent animationType="slide" onRequestClose={() => setTool("none")}>
        <Pressable style={styles.sheetScrim} onPress={() => setTool("none")} />
        <View style={styles.sheet}>
          {tool === "grid" ? (
            <>
              <Text style={styles.sheetTitle}>Grid</Text>
              <View style={styles.sheetRow}>
                {([0, 2, 3, 4] as const).map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setState({ ...state, grid: n })}
                    style={[styles.chip, state.grid === n && styles.chipOn]}
                  >
                    <Text style={[styles.chipLabel, state.grid === n && styles.chipLabelOn]}>
                      {n === 0 ? "Off" : `${n}×${n}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.sliderLabel}>Opacity</Text>
              <Slider
                minimumValue={0.15}
                maximumValue={0.9}
                value={state.gridOpacity}
                minimumTrackTintColor={colors.teal}
                onValueChange={(gridOpacity) => setState({ ...state, gridOpacity })}
              />
            </>
          ) : null}
          {tool === "crop" ? (
            <>
              <Text style={styles.sheetTitle}>Crop</Text>
              <View style={styles.sheetRow}>
                <Pressable onPress={() => applyCrop(1)} style={styles.chip}>
                  <Text style={styles.chipLabel}>1:1</Text>
                </Pressable>
                <Pressable onPress={() => applyCrop(4 / 3)} style={styles.chip}>
                  <Text style={styles.chipLabel}>4:3</Text>
                </Pressable>
                <Pressable onPress={() => applyCrop(3 / 2)} style={styles.chip}>
                  <Text style={styles.chipLabel}>3:2</Text>
                </Pressable>
                <Pressable onPress={() => applyCrop(16 / 9)} style={styles.chip}>
                  <Text style={styles.chipLabel}>16:9</Text>
                </Pressable>
              </View>
            </>
          ) : null}
          {tool === "color" ? (
            <>
              <Text style={styles.sheetTitle}>Color</Text>
              <Text style={styles.sheetBody}>
                {sampled
                  ? `Last sampled ${sampled}`
                  : "Color sampling from a tap ships with the next studio pass. Use Values and Notan to judge light first."}
              </Text>
            </>
          ) : null}
          <Pressable onPress={() => setTool("none")} style={styles.sheetClose}>
            <Text style={styles.sheetCloseLabel}>Done</Text>
          </Pressable>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Segment({
  options,
  value,
  onChange,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((option) => {
        const on = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            style={[styles.segmentItem, on && styles.segmentOn]}
          >
            <Text style={[styles.segmentLabel, on && styles.segmentLabelOn]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ToolButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.tool}>
      <Ionicons name={icon} size={20} color="#D9D6CF" />
      <Text style={styles.toolLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.studio,
  },
  missing: {
    color: "#F8F7F2",
    textAlign: "center",
    marginTop: 48,
    fontFamily: fonts.sansRegular,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  back: {
    width: 32,
    height: 32,
    justifyContent: "center",
  },
  topTitle: {
    flex: 1,
    textAlign: "center",
    color: "#F8F7F2",
    fontFamily: fonts.serifSemibold,
    fontSize: 16,
  },
  stage: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  panel: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: "#1f2327",
    borderRadius: radii.pill,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  segmentOn: {
    backgroundColor: "#F8F7F2",
  },
  segmentLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: "#C5C1B8",
  },
  segmentLabelOn: {
    color: colors.teal,
  },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  slider: {
    flex: 1,
    height: 36,
  },
  sliderLabel: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: "#C5C1B8",
    width: 72,
  },
  sliderValue: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: "#F8F7F2",
    width: 40,
    textAlign: "right",
  },
  tools: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  tool: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#1f2327",
    borderRadius: 14,
    paddingVertical: spacing.md,
    gap: 4,
  },
  toolLabel: {
    fontFamily: fonts.sansRegular,
    fontSize: 11,
    color: "#D9D6CF",
  },
  primary: {
    backgroundColor: colors.teal,
    borderRadius: radii.pill,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
  },
  primaryLabel: {
    color: "#fff",
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.teal,
    borderRadius: radii.pill,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryLabel: {
    color: colors.teal,
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
  },
  disabled: {
    opacity: 0.6,
  },
  sheetScrim: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    backgroundColor: "#2A2E32",
    padding: spacing.xxl,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sheetTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: "#F8F7F2",
    marginBottom: spacing.lg,
  },
  sheetBody: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: "#C5C1B8",
  },
  sheetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  chip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "#4a5056",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  chipOn: {
    backgroundColor: "#F8F7F2",
    borderColor: "#F8F7F2",
  },
  chipLabel: {
    color: "#D9D6CF",
    fontFamily: fonts.sansMedium,
  },
  chipLabelOn: {
    color: colors.teal,
  },
  sheetClose: {
    marginTop: spacing.lg,
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  sheetCloseLabel: {
    color: colors.teal,
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
  },
});
