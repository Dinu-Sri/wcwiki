import { Image } from "expo-image";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { deleteProject, deleteStudy, getProject, studiesForProject } from "@/src/studio/storage";
import type { PaintingProject, SavedStudy } from "@/src/studio/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function StudioProject() {
  const { user } = useAuth();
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
    }, [projectId, user?.id])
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
            {studies.length} {studies.length === 1 ? "study" : "studies"} in your Studio. Long-press to delete.
          </Text>
          <Pressable
            onPress={() =>
              Alert.alert("Delete this project?", "Studies stay in Studio unless you delete those too.", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete project",
                  style: "destructive",
                  onPress: async () => {
                    if (!projectId) return;
                    await deleteProject(projectId);
                    router.back();
                  },
                },
              ])
            }
            style={styles.deleteProject}
          >
            <Text style={styles.deleteProjectLabel}>Delete project</Text>
          </Pressable>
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
                  onLongPress={() =>
                    Alert.alert("Delete this study?", "It will leave this project and your Studio.", [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete",
                        style: "destructive",
                        onPress: async () => {
                          await deleteStudy(study.id);
                          const found = await getProject(projectId || "");
                          setProject(found);
                          setStudies(found ? await studiesForProject(found) : []);
                        },
                      },
                    ])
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
  deleteProject: {
    marginBottom: spacing.xl,
  },
  deleteProjectLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    color: colors.error,
  },
});
