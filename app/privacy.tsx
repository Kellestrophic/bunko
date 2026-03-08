import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PrivacyScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#1B1F3A" }}>
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 10 }}>

        {/* Back Button */}
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/");
          }}
          style={{ marginBottom: 20 }}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "900", fontSize: 16 }}>
            ← Back
          </Text>
        </Pressable>

        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <Text
            style={{
              color: "#fff",
              fontSize: 22,
              fontWeight: "900",
              marginBottom: 16,
            }}
          >
            Privacy Policy
          </Text>

          <Text style={{ color: "#fff", marginBottom: 12 }}>
            Bunko securely stores your collections using Supabase.
          </Text>

          <Text style={{ color: "#fff", marginBottom: 12 }}>
            We do not sell your personal information.
          </Text>

          <Text style={{ color: "#fff", marginBottom: 12 }}>
            Purchase transactions are processed securely through Apple
            App Store or Google Play.
          </Text>

          <Text style={{ color: "#fff", marginBottom: 12 }}>
            You may permanently delete your account at any time from the Settings screen.
          </Text>
        </ScrollView>

      </View>
    </SafeAreaView>
  );
}