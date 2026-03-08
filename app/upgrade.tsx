// app/upgrade.tsx

import {
  purchasePro,
  restorePurchases,
} from "@/utils/purchases";

import {
  getProStatusFast,
  refreshProStatus,
} from "@/utils/proStatus";

import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

export default function UpgradeScreen() {
  const [loading, setLoading] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const pro = await getProStatusFast();
        if (mounted) setIsPro(pro);
      } catch (e: any) {
        if (mounted)
          setError(e?.message ?? "Failed to check purchase status.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  async function onBuy() {
    setWorking(true);
    setError(null);
    try {
      await purchasePro();
      const proNow = await refreshProStatus();
      setIsPro(proNow);

      if (proNow) {
        router.back();
      }
    } catch (e: any) {
      setError(e?.message ?? "Purchase failed.");
    } finally {
      setWorking(false);
    }
  }

  async function onRestore() {
    setWorking(true);
    setError(null);
    try {
      await restorePurchases();
      const proNow = await refreshProStatus();
      setIsPro(proNow);

      if (proNow) {
        router.back();
      }
    } catch (e: any) {
      setError(e?.message ?? "Restore failed.");
    } finally {
      setWorking(false);
    }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#1B1F3A" }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: "#fff", fontWeight: "900", marginTop: 40 }}>
            ← Back
          </Text>
        </Pressable>

        <View
          style={{
            marginTop: 30,
            backgroundColor: "#fff",
            borderRadius: 18,
            padding: 20,
          }}
        >
          <Text
            style={{ fontSize: 24, fontWeight: "900", marginBottom: 10 }}
          >
            Bunko Pro (Lifetime)
          </Text>

          <Text style={{ marginBottom: 14 }}>
            A one-time purchase that permanently unlocks:
          </Text>

          <Text style={{ marginBottom: 6 }}>• Unlimited collections</Text>
          <Text style={{ marginBottom: 6 }}>
            • Unlimited chapters per collection
          </Text>
          <Text style={{ marginBottom: 6 }}>
            • Unlimited pages per chapter
          </Text>
          <Text style={{ marginBottom: 6 }}>• Premium library themes</Text>
          <Text style={{ marginBottom: 6 }}>
            • Backup & restore (export/import)
          </Text>

          {/* Lifetime clarification */}
          <Text style={{ fontSize: 12, opacity: 0.6, marginTop: 12 }}>
            This is a one-time lifetime unlock. No recurring payments.
          </Text>

          {isPro && (
            <Text
              style={{
                color: "green",
                fontWeight: "800",
                marginTop: 16,
              }}
            >
              ✅ You already own Bunko Pro.
            </Text>
          )}

          {!!error && (
            <Text style={{ color: "crimson", marginTop: 12 }}>
              {error}
            </Text>
          )}

          {!isPro && (
            <Pressable
              onPress={onBuy}
              disabled={working}
              style={{
                backgroundColor: "#C7A252",
                padding: 14,
                borderRadius: 12,
                alignItems: "center",
                marginTop: 20,
                opacity: working ? 0.6 : 1,
              }}
            >
              <Text style={{ fontWeight: "900" }}>
                {working ? "Processing..." : "Unlock Pro"}
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={onRestore}
            disabled={working}
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 12,
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#ddd",
              opacity: working ? 0.6 : 1,
            }}
          >
            <Text style={{ fontWeight: "800" }}>
              Restore Purchases
            </Text>
          </Pressable>

          {/* Legal paragraph */}
          <Text
            style={{
              marginTop: 18,
              fontSize: 12,
              opacity: 0.7,
            }}
          >
            Payment will be charged to your Apple ID or Google Play
            account at confirmation of purchase. Purchases are
            non-refundable except as required by law.
          </Text>

          <Pressable
            onPress={() => router.push("/terms")}
            style={{ marginTop: 16 }}
          >
            <Text style={{ fontSize: 12, color: "#1B1F3A" }}>
              Terms of Service
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/privacy")}
            style={{ marginTop: 6 }}
          >
            <Text style={{ fontSize: 12, color: "#1B1F3A" }}>
              Privacy Policy
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}