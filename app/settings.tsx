// app/settings.tsx

import { exportLibraryJson, importLibraryJson } from "@/utils/libraryBackup";
import { getProStatusFast } from "@/utils/proStatus";
import { requireProOrRoute } from "@/utils/requirePro";
import { supabase } from "@/utils/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
const BIOMETRIC_KEY = "biometric_enabled";
const REMEMBER_KEY = "auth:remember";

export default function SettingsScreen() {
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [bioEnabled, setBioEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        // 1) Load saved biometric toggle
        const saved = await AsyncStorage.getItem(BIOMETRIC_KEY);
        const enabled = saved === "true";
        if (alive) setBioEnabled(enabled);

        // 2) Load plan from profiles (safe default: free)
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData.session?.user?.id;

        if (userId) {

const pro = await getProStatusFast();
setPlan(pro ? "pro" : "free");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  async function runBiometric(promptMessage: string) {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware) {
      Alert.alert("Not available", "This device does not support Face ID / Touch ID.");
      return { ok: false as const };
    }

    if (!enrolled) {
      Alert.alert(
        "Not set up",
        "You have no Face ID / Touch ID enrolled on this device. Set it up in iPhone Settings first."
      );
      return { ok: false as const };
    }

    const res = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: "Use Passcode",
      cancelLabel: "Cancel",
    });

    if (!res.success) return { ok: false as const };
    return { ok: true as const };
  }

  async function toggleBiometrics() {
    if (busy) return;
    setBusy(true);

    try {
      if (!bioEnabled) {
        // Turning ON → immediately verify Face ID works
        const check = await runBiometric("Enable Face ID for Collector?");
        if (!check.ok) return;

        await AsyncStorage.setItem(BIOMETRIC_KEY, "true");
        setBioEnabled(true);
        Alert.alert("Enabled", "Face ID is now enabled for this app.");
      } else {
        // Turning OFF
        await AsyncStorage.setItem(BIOMETRIC_KEY, "false");
        setBioEnabled(false);
        Alert.alert("Disabled", "Face ID is now disabled.");
      }
    } finally {
      setBusy(false);
    }
  }
async function onExportLibrary() {
  try {
    const res = await exportLibraryJson();
    alert(res.shared ? "Export shared!" : `Export saved: ${res.fileUri}`);
  } catch (e: any) {
    alert(e?.message ?? "Export failed.");
  }
}
  async function testBiometrics() {
    if (busy) return;
    setBusy(true);
    try {
      const check = await runBiometric("Unlock Collector");
      if (check.ok) Alert.alert("Success", "Face ID worked.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (busy) return;

    Alert.alert("Log out?", "You’ll need to sign in again.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          setBusy(true);
          try {
            // 1) Supabase sign out
            await supabase.auth.signOut();

            // 2) Clear remember + biometric flags (recommended)
            await AsyncStorage.removeItem(REMEMBER_KEY);
            await AsyncStorage.setItem(BIOMETRIC_KEY, "false");

            // 3) Go to login
            router.replace("/login");
          } catch (e: any) {
            Alert.alert("Logout failed", e?.message ?? "Unknown error");
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }
async function deleteAccount() {
  if (busy) return;

  Alert.alert(
    "Delete Account?",
    "This will permanently delete your account and all collections. This cannot be undone.",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setBusy(true);
          try {
            const { data: sessionData } = await supabase.auth.getSession();
            const userId = sessionData.session?.user?.id;

            if (!userId) throw new Error("Not logged in.");

            // Delete collections
            const { data: collections } = await supabase
              .from("collections")
              .select("id")
              .eq("user_id", userId);

            const ids = (collections ?? []).map(c => c.id);

            if (ids.length > 0) {
              await supabase.from("cards").delete().in("collection_id", ids);
              await supabase.from("nodes").delete().in("collection_id", ids);
            }

            await supabase.from("collections").delete().eq("user_id", userId);

            // Sign out
            await supabase.auth.signOut();

            Alert.alert("Account deleted");
            router.replace("/login");
          } catch (e: any) {
            Alert.alert("Delete failed", e?.message ?? "Unknown error");
          } finally {
            setBusy(false);
          }
        },
      },
    ]
  );
}
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator />
          <Text style={styles.loadingText}>Loading Settings…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const planLabel = plan === "pro" ? "Premium" : "Free";

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <Text style={styles.title}>Settings</Text>

        <View style={{ width: 70 }} />
      </View>

      {/* Cards */}
      <ScrollView
  contentContainerStyle={styles.container}
  showsVerticalScrollIndicator={false}
>
        {/* Plan */}
<View style={styles.card}>
  <Text style={styles.cardTitle}>Account</Text>

  {plan !== "pro" ? (
    <Pressable
      onPress={() => router.push("/upgrade")}
      style={({ pressed }) => [
        styles.upgradeButton,
        pressed && { opacity: 0.9 },
      ]}
    >
      <Text style={styles.upgradeTitle}>Upgrade to Bunko Pro</Text>
      <Text style={styles.upgradeSub}>
        Unlock backup, themes, and premium tools
      </Text>
    </Pressable>
  ) : (
    <View style={styles.row}>
      <Text style={styles.label}>Status</Text>
      <View style={[styles.pill, styles.pillPro]}>
        <Text style={styles.pillText}>Premium</Text>
      
      </View>
      
    </View>
  )}
  
</View>
{/* Export */}
<Pressable
 onPress={async () => {
  if (busy) return;

  const ok = await requireProOrRoute("Backup & restore");
  if (!ok) return;

  onExportLibrary();
}}

  style={[
    styles.rowButton,
    plan !== "pro" && { opacity: 0.5 }
  ]}
>
<Text style={styles.rowTitle}>
  Export Library {plan !== "pro" ? "🔒" : ""}
</Text>
<Text style={styles.rowHint}>{plan === "pro" ? "JSON" : "Pro"}</Text>
</Pressable>

{/* Import */}
<Pressable
  onPress={async () => {
    if (busy) return;

    const ok = await requireProOrRoute("Backup & restore");
    if (!ok) return;

    Alert.alert(
      "Import Library",
      "Choose how to import your backup.",
      [
        {
          text: "Overwrite Existing",
          style: "destructive",
          onPress: async () => {
            if (busy) return;
            setBusy(true);
            try {
              await importLibraryJson("overwrite");
              Alert.alert("Import complete");
            } catch (e: any) {
              Alert.alert("Import failed", e?.message ?? "Unknown error");
            } finally {
              setBusy(false);
            }
          },
        },
        {
          text: "Merge With Existing",
          onPress: async () => {
            if (busy) return;
            setBusy(true);
            try {
              await importLibraryJson("merge");
              Alert.alert("Import complete");
            } catch (e: any) {
              Alert.alert("Import failed", e?.message ?? "Unknown error");
            } finally {
              setBusy(false);
            }
          },
        },
        { text: "Cancel", style: "cancel" },
      ]
    );
  }}
  style={[
    styles.rowButton,
    plan !== "pro" && { opacity: 0.5 }
  ]}
>
<Text style={styles.rowTitle}>
  Import Library {plan !== "pro" ? "🔒" : ""}
</Text>
<Text style={styles.rowHint}>Pro</Text>
</Pressable>
        {/* Biometrics */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Security</Text>

          <Pressable
            onPress={toggleBiometrics}
            style={({ pressed }) => [
              styles.rowBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <View>
              <Text style={styles.label}>Face ID Lock</Text>
              <Text style={styles.subLabel}>
                Require Face ID when opening the app.
              </Text>
            </View>

            <View style={[styles.switch, bioEnabled ? styles.switchOn : styles.switchOff]}>
              <View style={[styles.knob, bioEnabled ? styles.knobOn : styles.knobOff]} />
            </View>
          </Pressable>

          {bioEnabled && (
            <Pressable
              onPress={testBiometrics}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && { opacity: 0.9 },
              ]}
            >
              <Text style={styles.secondaryBtnText}>Test Face ID</Text>
            </Pressable>
          )}
        </View>

{/* Logout */}
<View style={styles.card}>
  <Pressable
    onPress={logout}
    style={({ pressed }) => [
      styles.dangerBtn,
      pressed && { opacity: 0.9 },
    ]}
  >
    <Text style={styles.dangerBtnText}>
      {busy ? "Working…" : "Log out"}
    </Text>
  </Pressable>
</View>

{/* Delete Account */}
<View style={styles.card}>
  <Pressable
    onPress={deleteAccount}
    style={({ pressed }) => [
      styles.dangerBtn,
      pressed && { opacity: 0.9 },
    ]}
  >
    <Text style={styles.dangerBtnText}>
      Delete Account
    </Text>
  </Pressable>
</View>
{/* Help */}
<Pressable
  onPress={() => router.push("/help")}
  style={styles.rowButton}
>
  <Text style={styles.rowTitle}>Help & Guide</Text>
</Pressable>

{/* Terms */}
<Pressable
  onPress={() => router.push("/terms")}
  style={styles.rowButton}
>
  <Text style={styles.rowTitle}>Terms of Service</Text>
</Pressable>

{/* Privacy */}
<Pressable
  onPress={() => router.push("/privacy")}
  style={styles.rowButton}
>
  <Text style={styles.rowTitle}>Privacy Policy</Text>
</Pressable>
        <Text style={styles.footerText}>
          BUNKO • v1.0
        </Text>
  </ScrollView>

      {busy && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingTextOverlay}>
            Processing Backup...
          </Text>
        </View>
      )}

    </SafeAreaView>
  );
}

const NAVY = "#1B1F3A";
const GOLD = "#C7A252";

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: NAVY },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 12, color: "#EAEAF2", fontWeight: "700" },

  topBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: { width: 70, paddingVertical: 8 },
  backText: { color: "#EAEAF2", fontWeight: "800" },
  title: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },

  container: { paddingHorizontal: 16, paddingTop: 6 },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: "900", marginBottom: 12, color: "#111827" },
upgradeButton: {
  backgroundColor: GOLD,
  borderRadius: 14,
  paddingVertical: 14,
  paddingHorizontal: 16,
},

upgradeTitle: {
  fontWeight: "900",
  fontSize: 16,
  color: "#111827",
},

upgradeSub: {
  marginTop: 4,
  fontSize: 12,
  fontWeight: "600",
  color: "#111827",
},
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { fontSize: 14, fontWeight: "800", color: "#111827" },
  subLabel: { marginTop: 4, fontSize: 12, color: "#6B7280", fontWeight: "600" },

  pill: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  pillFree: { backgroundColor: "#E5E7EB" },
  pillPro: { backgroundColor: "#FEF3C7" },
  pillText: { fontWeight: "900", color: "#111827" },

  rowBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },

  switch: {
    width: 54,
    height: 30,
    borderRadius: 999,
    padding: 3,
    justifyContent: "center",
  },
  switchOff: { backgroundColor: "#E5E7EB" },
  switchOn: { backgroundColor: GOLD },
  knob: { width: 24, height: 24, borderRadius: 999, backgroundColor: "#FFFFFF" },
  knobOff: { alignSelf: "flex-start" },
  knobOn: { alignSelf: "flex-end" },

  secondaryBtn: {
    marginTop: 12,
    backgroundColor: NAVY,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryBtnText: { color: "#FFFFFF", fontWeight: "900" },

  dangerBtn: {
    backgroundColor: "#DC2626",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  dangerBtnText: { color: "#FFFFFF", fontWeight: "900" },
rowButton: {
  backgroundColor: "#FFFFFF",
  borderRadius: 18,
  paddingVertical: 14,
  paddingHorizontal: 16,
  marginBottom: 14,
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  shadowColor: "#000",
  shadowOpacity: 0.6,
  shadowRadius: 8,
  elevation: 6,
},

rowTitle: {
  fontSize: 15,
  fontWeight: "800",
  color: "#111827",
},

rowHint: {
  fontSize: 12,
  fontWeight: "700",
  color: "#6B7280",
},
  footerText: {
    textAlign: "center",
    color: "#EAEAF2",
    opacity: 0.75,
    marginTop: 4,
    fontWeight: "700",
  },
  loadingOverlay: {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "rgba(0,0,0,0.65)",
  justifyContent: "center",
  alignItems: "center",
},

loadingTextOverlay: {
  marginTop: 12,
  color: "#FFFFFF",
  fontWeight: "800",
  fontSize: 16,
  
},
});