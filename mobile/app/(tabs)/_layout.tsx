import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { colors, fonts } from "@/theme/tokens";

const tabs: {
  name: string;
  title: string;
  active: keyof typeof Ionicons.glyphMap;
  inactive: keyof typeof Ionicons.glyphMap;
}[] = [
  { name: "index", title: "Home", active: "home", inactive: "home-outline" },
  {
    name: "discover",
    title: "Discover",
    active: "compass",
    inactive: "compass-outline",
  },
  { name: "studio", title: "Studio", active: "brush", inactive: "brush-outline" },
  {
    name: "community",
    title: "Community",
    active: "people",
    inactive: "people-outline",
  },
  { name: "you", title: "You", active: "person", inactive: "person-outline" },
];

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: {
          fontFamily: fonts.sansMedium,
          fontSize: 11,
        },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: Platform.OS === "ios" ? 84 : 64,
          paddingTop: 6,
        },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? tab.active : tab.inactive}
                size={22}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
