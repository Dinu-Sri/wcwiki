import { Stack } from "expo-router";
import { colors } from "@/theme/tokens";

export default function StudioStack() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="picker" />
      <Stack.Screen name="projects" />
      <Stack.Screen name="project/[id]" />
      <Stack.Screen
        name="workspace"
        options={{ contentStyle: { backgroundColor: colors.studio } }}
      />
    </Stack>
  );
}
