import { supabase } from "@/utils/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

const BIOMETRIC_KEY = "biometric_enabled";

export default function BiometricGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const [checking, setChecking] = useState(true);
  const [locked, setLocked] = useState(false);

  async function runBiometricCheck() {
    try {
      setChecking(true);

      /* ---------- wait for UI mount (important for iOS) ---------- */
      await new Promise((r) => setTimeout(r, 500));

      /* ---------- get session safely ---------- */
      const { data } = await supabase.auth.getSession();
      const session = data?.session ?? null;

      if (!session) {
        setLocked(false);
        setChecking(false);
        return;
      }

      /* ---------- biometric enabled? ---------- */
      const enabled = await AsyncStorage.getItem(BIOMETRIC_KEY);

      if (enabled !== "true") {
        setLocked(false);
        setChecking(false);
        return;
      }

      /* ---------- device capability ---------- */
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !enrolled) {
        setLocked(false);
        setChecking(false);
        return;
      }

      /* ---------- authenticate ---------- */
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock Bunko",
        fallbackLabel: "Use Passcode",
        disableDeviceFallback: false,
      });

      setLocked(!result.success);
      setChecking(false);
    } catch (err) {
      console.log("Biometric error:", err);

      /* never crash the app */
      setLocked(false);
      setChecking(false);
    }
  }

  useEffect(() => {
    runBiometricCheck();
  }, []);

  if (checking) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text>Loading...</Text>
      </View>
    );
  }

  if (locked) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 24,
        }}
      >
        <Text style={{ marginBottom: 20 }}>Authentication Required</Text>

        <Pressable
          onPress={runBiometricCheck}
          style={{
            backgroundColor: "#C7A252",
            paddingVertical: 14,
            paddingHorizontal: 20,
            borderRadius: 12,
          }}
        >
          <Text style={{ fontWeight: "700" }}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return <>{children}</>;
}