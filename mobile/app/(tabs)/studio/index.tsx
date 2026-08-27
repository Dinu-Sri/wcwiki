import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { deleteStudy, listProjects, listStudies } from "@/src/studio/storage";
import type { PaintingProject, SavedStudy } from "@/src/studio/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function StudioLanding() {
  const { user } = useAuth();
  const [studies, setStudies] = useState<SavedStudy[]>([]);
  const [projects, setProjects] = useState<PaintingProject[]>([]);

  useFocusEffect(
    useCallback(() => {
      listStudies().then(setStudies).catch(() => setStudies([]));
      listProjects().then(setProjects).catch(() => setProjects([]));
    }, [user?.id])
  );

  async function pickDevicePhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    router.push(
      route(
        `/studio/workspace?uri=${encodeURIComponent(asset.uri)}&title=${encodeURIComponent("Device photo")}`
      )
    );
  }

  return (
    <Screen>
      <Text style={styles.kicker}>Studio</Text>
      <Text style={styles.title}>Study before you paint.</Text>
      <Text style={styles.body}>
        Open a reference or a photo from this device. Value and notan tools stay
        on the picture, not in a dashboard.
      </Text>

      <Text style={styles.section}>Start with</Text>
      <Pressable onPress={pickDevicePhoto} style={styles.row}>
        <Text style={styles.rowTitle}>Photo from device</Text>
        <Text style={styles.rowMeta}>Camera roll or files</Text>
      </Pressable>
      <Pressable onPress={() => router.push(route("/studio/picker"))} style={styles.row}>
        <Text style={styles.rowTitle}>wcWIKI reference</Text>
        <Text style={styles.rowMeta}>Approved painting references</Text>
      </Pressable>
      <Pressable onPress={() => router.push(route("/studio/projects"))} style={styles.row}>
        <Text style={styles.rowTitle}>Existing project</Text>
        <Text style={styles.rowMeta}>
          {projects.length > 0
            ? `${projects.length} ${projects.length === 1 ? "project" : "projects"} in your Studio`
            : "Group studies for one painting"}
        </Text>
      </Pressable>

      {studies.length > 0 ? (
        <>
          <Text style={styles.section}>Recent studies (long-press to delete)</Text>
          <View style={styles.recent}>
            {studies.slice(0, 6).map((study) => (
              <Pressable
                key={study.id}
                onPress={() =>
                  router.push(
                    route(
                      `/studio/workspace?uri=${encodeURIComponent(study.sourceUri)}&title=${encodeURIComponent(study.title)}`
                    )
                  )
                }
                onLongPress={() =>
                  Alert.alert("Delete this study?", "Only you can see studies in your Studio.", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () =>
                        deleteStudy(study.id).then(() =>
                          listStudies().then(setStudies).catch(() => setStudies([]))
                        ),
                    },
                  ])
                }
                style={styles.thumbWrap}
              >
                <Image source={study.previewUri || study.sourceUri} style={styles.thumb} contentFit="cover" />
                <Text style={styles.thumbLabel} numberOfLines={1}>
                  {study.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.teal,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    lineHeight: 38,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  section: {
    fontFamily: fonts.sansSemibold,
    fontSize: 12,
    letterSpacing: 0.8,
    color: colors.textTertiary,
    textTransform: "uppercase",
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  row: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  rowMuted: {
    opacity: 0.7,
  },
  rowTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  rowMeta: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  recent: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  thumbWrap: {
    width: "30%",
  },
  thumb: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: radii.sm,
    backgroundColor: colors.subtle,
  },
  thumbLabel: {
    fontFamily: fonts.sansRegular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
