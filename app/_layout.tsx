import { supabase } from "@/utils/supabase";
import * as Sentry from "@sentry/react-native";
import * as Font from "expo-font";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import BiometricGate from "../components/BiometricGate";

Sentry.init({
  dsn: "https://82629ee81d6823d0750552a143ad7b32@o4511004691202048.ingest.us.sentry.io/4511004697755648",
  sendDefaultPii: true,
  enableLogs: true,
});

function RootLayout() {
  const [appReady, setAppReady] = useState(false);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    let subscription: any = null;

    async function bootstrap() {
      try {
        console.log("🚀 BOOTSTRAP START");

        try {
          await Font.loadAsync({
            Cinzel: require("../assets/fonts/Cinzel-VariableFont_wght.ttf"),
            Orbitron_Regular: require("../assets/fonts/Orbitron_Regular.ttf"),
            Orbitron_Bold: require("../assets/fonts/Orbitron_Bold.ttf"),
          });

          console.log("✅ Fonts loaded");
        } catch (fontError) {
          console.log("⚠️ Font load failed (continuing):", fontError);
          Sentry.captureException(fontError);
        }

        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.log("❌ Supabase session error:", error);
          Sentry.captureException(error);
        }

        setSession(data?.session ?? null);

        const authListener = supabase.auth.onAuthStateChange(
          (_event, nextSession) => {
            console.log("🔄 Auth changed");
            setSession(nextSession ?? null);
          }
        );

        subscription = authListener?.data?.subscription ?? null;

        console.log("✅ Bootstrap finished");
      } catch (err) {
        console.log("🔥 Bootstrap crash:", err);
        Sentry.captureException(err);
      } finally {
        setAppReady(true);
      }
    }

    bootstrap();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  if (!appReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <BiometricGate>
      <Stack screenOptions={{ headerShown: false }} />
    </BiometricGate>
  );
}

export default Sentry.wrap(RootLayout);