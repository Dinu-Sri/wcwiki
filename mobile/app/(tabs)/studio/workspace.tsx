import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { FlipType, manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image as RNImage,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ProjectPicker } from "@/src/studio/ProjectPicker";
import { cropToImagePixels, stagePointToImagePixel } from "@/src/studio/geometry";
import { sampleColorAt } from "@/src/studio/sampleColor";
import { addStudyToProject, saveStudy } from "@/src/studio/storage";
import {
  StudioViewport,
  type StudioViewportHandle,
} from "@/src/studio/StudioViewport";
import {
  defaultStudioState,
  type SampledColor,
  type SavedStudy,
  type StudioMode,
  type StudioState,
} from "@/src/studio/types";
import { route } from "@/src/navigation";
import { colors, fonts, makeTabBarStyle, radii, spacing } from "@/theme/tokens";

type Tool = "none" | "grid" | "crop" | "color";

const ASPECTS: { label: string; value: number }[] = [
  { label: "Free", value: 0 },
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "16:9", value: 16 / 9 },
];

export default function StudioWorkspace() {
  const params = useLocalSearchParams<{ uri?: string; title?: string; slug?: string }>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const uri = Array.isArray(params.uri) ? params.uri[0] : params.uri;
  const title = Array.isArray(params.title) ? params.title[0] : params.title;
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const [state, setState] = useState<StudioState | null>(
    uri ? defaultStudioState(decodeURIComponent(uri), decodeURIComponent(title || "Study"), slug) : null
  );
  const [tool, setTool] = useState<Tool>("none");
  const [cropAspect, setCropAspect] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sampled, setSampled] = useState<SampledColor | null>(null);
  const [palette, setPalette] = useState<SampledColor[]>([]);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [undo, setUndo] = useState<{ uri: string; flipped: boolean } | null>(null);
  const [lastStudy, setLastStudy] = useState<SavedStudy | null>(null);
  const [projectOpen, setProjectOpen] = useState(false);
  const [modeBeforeColor, setModeBeforeColor] = useState<StudioMode>("values");
  const viewportRef = useRef<StudioViewportHandle>(null);
  const cropMode = tool === "crop";
  const colorMode = tool === "color";

  useFocusEffect(
    useCallback(() => {
      let parent = navigation.getParent();
      while (parent && parent.getState()?.type !== "tab") {
        parent = parent.getParent();
      }
      parent?.setOptions({ tabBarStyle: { display: "none" } });
      return () => {
        parent?.setOptions({
          tabBarStyle: makeTabBarStyle(insets.bottom),
        });
      };
    }, [insets.bottom, navigation])
  );

  useEffect(() => {
    if (!state?.uri) return;
    let cancelled = false;
    RNImage.getSize(
      state.uri,
      (w, h) => {
        if (!cancelled) setNatural({ w, h });
      },
      () => {
        if (!cancelled) setNatural(null);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [state?.uri]);

  const viewState = useMemo(() => {
    if (!state) return state;
    if (cropMode) return { ...state, grid: 0 as const };
    if (colorMode) return { ...state, mode: "original" as const, grid: 0 as const };
    return state;
  }, [colorMode, cropMode, state]);

  if (!state || !viewState) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.missing}>No image selected.</Text>
      </SafeAreaView>
    );
  }

  const showLevels = state.mode !== "original";

  function flip() {
    setState((current) => (current ? { ...current, flipped: !current.flipped } : current));
  }

  function onAspect(value: number) {
    setCropAspect(value);
    viewportRef.current?.applyAspect(value);
  }

  function exitCrop() {
    setTool("none");
  }

  function enterColor() {
    if (!state) return;
    setModeBeforeColor(state.mode);
    setTool("color");
  }

  function exitColor() {
    setTool("none");
    setState((current) => (current ? { ...current, mode: modeBeforeColor } : current));
  }

  async function onSamplePoint(sx: number, sy: number) {
    if (!state || !natural) return;
    const transform = viewportRef.current?.getTransform() ?? { scale: 1, tx: 0, ty: 0 };
    const pixel = stagePointToImagePixel({
      sx,
      sy,
      stageW: stage.w,
      stageH: stage.h,
      imgW: natural.w,
      imgH: natural.h,
      scale: transform.scale,
      tx: transform.tx,
      ty: transform.ty,
      flipped: state.flipped,
    });
    if (!pixel) return;
    try {
      const color = await sampleColorAt(state.uri, pixel.x, pixel.y, natural.w, natural.h);
      if (!color) return;
      setSampled(color);
      setPalette((current) => [color, ...current.filter((item) => item.hex !== color.hex)].slice(0, 6));
    } catch {
      Alert.alert("Color", "Could not sample that spot.");
    }
  }

  async function rotate() {
    if (!state) return;
    setBusy(true);
    try {
      const saved = await manipulateAsync(state.uri, [{ rotate: 90 }], {
        compress: 0.92,
        format: SaveFormat.JPEG,
      });
      setUndo({ uri: state.uri, flipped: state.flipped });
      setState({ ...state, uri: saved.uri });
      viewportRef.current?.resetView();
    } catch {
      Alert.alert("Rotate", "Could not rotate this image.");
    } finally {
      setBusy(false);
    }
  }

  async function applyCrop() {
    if (!state || !natural || stage.w < 8 || stage.h < 8) return;
    const transform = viewportRef.current?.getTransform() ?? { scale: 1, tx: 0, ty: 0 };
    const crop = viewportRef.current?.getCropBox();
    if (!crop) return;
    const pixels = cropToImagePixels({
      crop,
      stageW: stage.w,
      stageH: stage.h,
      imgW: natural.w,
      imgH: natural.h,
      scale: transform.scale,
      tx: transform.tx,
      ty: transform.ty,
      flipped: state.flipped,
    });
    if (!pixels) {
      Alert.alert("Crop", "Move the frame onto the picture, then try again.");
      return;
    }
    setBusy(true);
    try {
      const actions: Parameters<typeof manipulateAsync>[1] = [
        { crop: { originX: pixels.originX, originY: pixels.originY, width: pixels.width, height: pixels.height } },
      ];
      if (state.flipped) {
        actions.push({ flip: FlipType.Horizontal });
      }
      const saved = await manipulateAsync(state.uri, actions, {
        compress: 0.92,
        format: SaveFormat.JPEG,
      });
      setUndo({ uri: state.uri, flipped: state.flipped });
      setState({ ...state, uri: saved.uri, flipped: false });
      viewportRef.current?.resetView();
      setTool("none");
    } catch {
      Alert.alert("Crop", "Could not crop this image.");
    } finally {
      setBusy(false);
    }
  }

  function restoreUndo() {
    if (!state || !undo) return;
    setState({ ...state, uri: undo.uri, flipped: undo.flipped });
    setUndo(null);
    viewportRef.current?.resetView();
  }

  async function onSave() {
    if (!state) return;
    setBusy(true);
    try {
      const study = await saveStudy(state, state.uri);
      setLastStudy(study);
      Alert.alert("Study saved", "Saved on this device. Open Studio to see recent studies.");
      return study;
    } catch {
      Alert.alert("Save failed", "Could not save this study on the device.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function openProjects() {
    if (!lastStudy) {
      const study = await onSave();
      if (!study) return;
      setLastStudy(study);
    }
    setProjectOpen(true);
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.top}>
        {cropMode || colorMode ? (
          <Pressable
            onPress={cropMode ? exitCrop : exitColor}
            style={styles.back}
            accessibilityLabel={cropMode ? "Cancel crop" : "Done sampling"}
          >
            <Text style={styles.topAction}>{colorMode ? "Done" : "Cancel"}</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={22} color="#F8F7F2" />
          </Pressable>
        )}
        <Text style={styles.topTitle} numberOfLines={1}>
          {cropMode ? "Crop & resize" : colorMode ? "Sample color" : state.title}
        </Text>
        {cropMode ? (
          <Pressable
            onPress={applyCrop}
            disabled={busy}
            style={styles.back}
            accessibilityLabel="Apply crop"
          >
            <Text style={[styles.topAction, styles.topActionStrong]}>{busy ? "…" : "Apply"}</Text>
          </Pressable>
        ) : undo ? (
          <Pressable onPress={restoreUndo} style={styles.back} accessibilityLabel="Undo crop">
            <Ionicons name="arrow-undo-outline" size={20} color="#F8F7F2" />
          </Pressable>
        ) : (
          <View style={{ width: 32 }} />
        )}
      </View>

      <View
        style={styles.stage}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          if (width !== stage.w || height !== stage.h) {
            setStage({ w: width, h: height });
          }
        }}
      >
        <StudioViewport
          ref={viewportRef}
          state={viewState}
          width={stage.w}
          height={stage.h}
          cropMode={cropMode}
          cropAspect={cropAspect}
          colorMode={colorMode}
          onSamplePoint={onSamplePoint}
        />
      </View>

      {colorMode ? (
        <View style={styles.cropPanel}>
          <Text style={styles.hint}>Tap the picture to sample a local color from the original</Text>
          {sampled ? (
            <View style={styles.swatchRow}>
              <View style={[styles.swatch, { backgroundColor: sampled.hex }]} />
              <View>
                <Text style={styles.hex}>{sampled.hex}</Text>
                <Text style={styles.rgb}>
                  R {sampled.r} · G {sampled.g} · B {sampled.b}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.rgb}>No sample yet</Text>
          )}
          {palette.length > 0 ? (
            <View style={styles.palette}>
              {palette.map((color) => (
                <Pressable
                  key={color.hex}
                  onPress={() => setSampled(color)}
                  style={[styles.paletteDot, { backgroundColor: color.hex }]}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : cropMode ? (
        <View style={styles.cropPanel}>
          <Text style={styles.hint}>
            Drag the picture inside the frame · pinch or +/− to zoom · drag corners to resize · drag the frame edge to move it
          </Text>
          <View style={styles.sheetRow}>
            {ASPECTS.map((item) => {
              const on = cropAspect === item.value;
              return (
                <Pressable
                  key={item.label}
                  onPress={() => onAspect(item.value)}
                  style={[styles.chip, on && styles.chipOn]}
                >
                  <Text style={[styles.chipLabel, on && styles.chipLabelOn]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.cropActions}>
            <Pressable
              onPress={() => viewportRef.current?.zoomBy(0.85)}
              style={styles.resetBtn}
              accessibilityLabel="Zoom out"
            >
              <Text style={styles.resetLabel}>−</Text>
            </Pressable>
            <Pressable
              onPress={() => viewportRef.current?.zoomBy(1.18)}
              style={styles.resetBtn}
              accessibilityLabel="Zoom in"
            >
              <Text style={styles.resetLabel}>+</Text>
            </Pressable>
            <Pressable
              onPress={() => viewportRef.current?.resetView()}
              style={styles.resetBtn}
              accessibilityLabel="Reset image size"
            >
              <Ionicons name="scan-outline" size={16} color="#D9D6CF" />
              <Text style={styles.resetLabel}>Fit</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.hint}>Pinch to zoom · drag to pan · double-tap to reset</Text>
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

          <View style={styles.sliderRow}>
            <Text style={styles.sliderLabel}>Squint</Text>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={18}
              value={state.squint}
              minimumTrackTintColor={colors.teal}
              maximumTrackTintColor="#4a5056"
              thumbTintColor="#F8F7F2"
              onValueChange={(squint) => setState({ ...state, squint })}
            />
            <Text style={styles.sliderValue}>
              {state.squint < 0.5 ? "off" : `${Math.round(state.squint)}`}
            </Text>
          </View>

          <Segment
            options={[
              { key: "0", label: "Masses off" },
              { key: "3", label: "3" },
              { key: "5", label: "5" },
              { key: "7", label: "7" },
            ]}
            value={String(state.masses)}
            onChange={(key) =>
              setState({ ...state, masses: Number(key) as 0 | 3 | 5 | 7 })
            }
          />

          <View style={styles.tools}>
            <ToolButton
              icon="crop-outline"
              label="Crop"
              onPress={() => {
                setCropAspect(0);
                setTool("crop");
              }}
            />
            <ToolButton icon="grid-outline" label="Grid" onPress={() => setTool("grid")} />
            <ToolButton icon="color-palette-outline" label="Color" onPress={enterColor} />
            <ToolButton icon="swap-horizontal-outline" label="Flip" onPress={flip} />
            <ToolButton icon="refresh-outline" label="Rotate" onPress={rotate} />
          </View>

          <Pressable onPress={onSave} style={[styles.primary, busy && styles.disabled]}>
            <Ionicons name="download-outline" size={18} color="#fff" />
            <Text style={styles.primaryLabel}>{busy ? "Saving…" : "Save study"}</Text>
          </Pressable>
          {slug ? (
            <Pressable
              onPress={() =>
                router.push(route(`/community/publish?reference=${encodeURIComponent(slug)}`))
              }
              style={styles.paintCta}
            >
              <Text style={styles.paintCtaLabel}>I painted this</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={openProjects} style={styles.secondary}>
            <Text style={styles.secondaryLabel}>+ Add to project</Text>
          </Pressable>
        </View>
      )}

      <ProjectPicker
        visible={projectOpen}
        study={lastStudy}
        onClose={() => setProjectOpen(false)}
        onAdded={(project) =>
          Alert.alert("Added to project", `"${project.title}" is on this device.`)
        }
        onAddToProject={async (projectId) => {
          if (!lastStudy) return null;
          return addStudyToProject(projectId, lastStudy);
        }}
      />

      <Modal
        visible={tool === "grid"}
        transparent
        animationType="slide"
        onRequestClose={() => setTool("none")}
      >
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
    minHeight: 44,
  },
  back: {
    minWidth: 56,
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
  topAction: {
    color: "#D9D6CF",
    fontFamily: fonts.sansMedium,
    fontSize: 15,
  },
  topActionStrong: {
    color: colors.canvas,
    fontFamily: fonts.sansSemibold,
    textAlign: "right",
  },
  stage: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  panel: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  cropPanel: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  hint: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: "#8A877E",
    textAlign: "center",
  },
  cropActions: {
    alignItems: "center",
  },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  resetLabel: {
    color: "#D9D6CF",
    fontFamily: fonts.sansMedium,
    fontSize: 13,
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
  swatchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  swatch: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#F8F7F2",
  },
  hex: {
    fontFamily: fonts.sansSemibold,
    fontSize: 20,
    color: "#F8F7F2",
  },
  rgb: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: "#C5C1B8",
    marginTop: 4,
    textAlign: "center",
  },
  palette: {
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
  },
  paletteDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F8F7F2",
  },
  tools: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  tool: {
    width: "18%",
    flexGrow: 1,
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
  paintCta: {
    backgroundColor: colors.gold,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: "center",
  },
  paintCtaLabel: {
    color: colors.textOnTeal,
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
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
    marginBottom: spacing.sm,
    justifyContent: "center",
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
