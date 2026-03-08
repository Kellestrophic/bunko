import { router } from "expo-router";
import { Pressable, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TermsScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#1B1F3A" }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>

        {/* Back Button */}
        <Pressable onPress={() => router.back()}>
          <Text
            style={{
              color: "#fff",
              fontWeight: "900",
              marginTop: 40,
              marginBottom: 20,
            }}
          >
            ← Back
          </Text>
        </Pressable>

        <Text
          style={{
            color: "#fff",
            fontSize: 22,
            fontWeight: "900",
            marginBottom: 16,
          }}
        >
          Terms of Service
        </Text>

        <Text style={{ color: "#fff", marginBottom: 12 }}>
          Bunko Pro is a one-time lifetime purchase that unlocks premium features.
        </Text>

        <Text style={{ color: "#fff", marginBottom: 12 }}>
          All payments are processed through Apple App Store or Google Play.
        </Text>

        <Text style={{ color: "#fff", marginBottom: 12 }}>
          Purchases are non-refundable except as required by law.
        </Text>

        <Text style={{ color: "#fff", marginBottom: 12 }}>
          We reserve the right to update these terms at any time.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}