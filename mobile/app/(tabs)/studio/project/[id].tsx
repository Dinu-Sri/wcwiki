import { Image } from "expo-image";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { route } from "@/src/navigation";
import { getProject, studiesForProject } from "@/src/studio/storage";
import type { PaintingProject, SavedStudy } from "@/src/studio/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function StudioProject() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectId = Array.isArray(id) ? id[0] : id;
  const [project, setProject] = useState<PaintingProject | null>(null);
  const [studies, setStudies] = useState<SavedStudy[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!projectId) return;
      setLoading(true);
      getProject(projectId)
        .then(async (found) => {
          setProject(found);
          setStudies(found ? await studiesForProject(found) : []);
        })
        .catch(() => {
          setProject(null);
          setStudies([]);
        })
        .finally(() => setLoading(false));
    }, [projectId])
  );

  return (
    <Screen>
      <DetailHeader />
      {loading ? (
        <StatusBlock loading />
      ) : !project ? (
        <StatusBlock emptyTitle="Project not found" emptyBody="This project is not on this device." />
      ) : (
        <>
          <Text style={styles.title}>{project.title}</Text>
          <Text style={styles.body}>
            {studies.length} {studies.length === 1 ? "study" : "studies"} on this device.
          </Text>
          {studies.length === 0 ? (
            <StatusBlock
              emptyTitle="No studies in this project"
              emptyBody="Open a reference in Studio, save a study, then add it here."
            />
          ) : (
            <View style={styles.grid}>
              {studies.map((study) => (
                <Pressable
                  key={study.id}
                  onPress={() =>
                    router.push(
                      route(
                        `/studio/workspace?uri=${encodeURIComponent(study.sourceUri)}&title=${encodeURIComponent(study.title)}`
                      )
                    )
                  }
                  style={styles.thumbWrap}
                >
                  <Image
                    source={study.previewUri || study.sourceUri}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                  <Text style={styles.thumbLabel} numberOfLines={1}>
                    {study.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  grid: {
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
