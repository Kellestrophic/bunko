// utils/requirePro.ts
import { getProStatusFast } from "@/utils/proStatus";
import { router } from "expo-router";
import { Alert } from "react-native";

export async function requireProOrRoute(
  featureName: string
): Promise<boolean> {
  const pro = await getProStatusFast();
  if (pro) return true;

  Alert.alert(
    "Premium Feature",
    `${featureName} is available for Bunko Pro.`,
    [
      { text: "Not now", style: "cancel" },
      {
        text: "Upgrade",
        onPress: () => router.push("/upgrade"),
      },
    ]
  );

  return false;
}