import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import BiometricGate from "@/components/BiometricGate";
import { Collection } from "@/types/models";
import { supabase } from "@/utils/supabase";

const LIBRARY_THEME_KEY = "library:theme";

type LibraryTheme = "free" | "luxury" | "neoTokyo";

export default function HomeScreen() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [theme, setTheme] = useState<LibraryTheme>("free");
  const [themeModal, setThemeModal] = useState(false);
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [upgradeModal, setUpgradeModal] =
    useState<null | "themes" | "collections">(null);

  /* ================= AUTH ================= */

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      const { data } = await supabase.auth.getSession();

      if (!mounted) return;

      if (!data.session) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("plan")
        .eq("id", data.session.user.id)
        .single();

      if (!mounted) return;

      if (profile?.plan === "pro") setPlan("pro");
      else setPlan("free");
    }

    initialize();

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (!session) {
          router.replace("/login");
        }
      });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  /* ================= LOAD THEME ================= */

  useEffect(() => {
    async function loadTheme() {
      const saved = await AsyncStorage.getItem(LIBRARY_THEME_KEY);
      if (saved) setTheme(saved as LibraryTheme);
    }

    loadTheme();
  }, []);

  async function pickTheme(t: LibraryTheme) {
    if (plan === "free" && t !== "free") {
      setUpgradeModal("themes");
      return;
    }

    setTheme(t);
    await AsyncStorage.setItem(LIBRARY_THEME_KEY, t);
    setThemeModal(false);
  }

  /* ================= LOAD COLLECTIONS ================= */

  const loadCollections = useCallback(async () => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;

    const { data } = await supabase
      .from("collections")
      .select("*")
      .eq("user_id", user.user.id)
      .order("created_at", { ascending: true });

    if (data) {
      setCollections(
        data.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          tags: [],
          visibility: "private",
          backgroundColor: c.background_color,
          outlineColor: c.outline_color,
          titleColor: c.title_color,
        }))
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCollections();
    }, [loadCollections])
  );

  /* ================= CREATE COLLECTION ================= */

  async function createCollection() {
    if (plan === "free" && collections.length >= 5) {
      setUpgradeModal("collections");
      return;
    }

    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;

    const { data } = await supabase
      .from("collections")
      .insert([
        {
          user_id: user.user.id,
          title: "New Book",
          description: "",
          background_color: "#8B4513",
          outline_color: "#5A2E0C",
          title_color: "#FFFFFF",
        },
      ])
      .select()
      .single();

    if (data) {
      router.push({
        pathname: "/edit-collection",
        params: { collectionId: data.id },
      });
    }
  }

  /* ================= THEME UI ================= */

  
  /* ================= CONTENT ================= */

  const content = (
    <SafeAreaView style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          padding: 20,
        }}
      >
        <Text style={{ fontSize: 28, fontWeight: "900" }}>
          My Library
        </Text>

        <Pressable onPress={() => router.push("/settings")}>
          <Text style={{ fontWeight: "700" }}>Settings</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {collections.map((c) => (
          <Pressable
            key={c.id}
            onPress={() =>
              router.push({
                pathname: "/collection/[id]",
                params: { id: c.id },
              })
            }
            style={{
              padding: 20,
              marginBottom: 12,
              backgroundColor: c.backgroundColor,
              borderRadius: 12,
            }}
          >
            <Text style={{ fontWeight: "800", color: c.titleColor }}>
              {c.title}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Pressable
        onPress={createCollection}
        style={{
          position: "absolute",
          bottom: 30,
          left: 20,
          backgroundColor: "#C7A252",
          padding: 14,
          borderRadius: 12,
        }}
      >
        <Text style={{ fontWeight: "700" }}>+ Add Book</Text>
      </Pressable>

      {/* Upgrade Modal */}
      {upgradeModal && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.7)",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <View
            style={{
              width: "90%",
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              padding: 25,
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "900", marginBottom: 15 }}>
              {upgradeModal === "themes"
                ? "Unlock Premium Themes"
                : "Want more collections?"}
            </Text>

            <Text style={{ marginBottom: 20 }}>
              {upgradeModal === "themes"
                ? "Premium themes are part of Pro."
                : "Free accounts are limited to 5 collections."}
            </Text>

            <Pressable
              onPress={() => {
                setUpgradeModal(null);
                router.push("/upgrade");
              }}
              style={{
                backgroundColor: "#C7A252",
                padding: 14,
                borderRadius: 12,
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <Text style={{ fontWeight: "900" }}>Upgrade to Pro</Text>
            </Pressable>

            <Pressable onPress={() => setUpgradeModal(null)}>
              <Text style={{ textAlign: "center", color: "#888" }}>
                Not now
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );

  /* ================= FINAL RETURN ================= */

return (
  <BiometricGate>
    <View
      style={{
        flex: 1,
        backgroundColor:
  theme === "luxury"
    ? "#0F1115"
    : "#FFFFFF",
      }}
    >
      {content}
    </View>
  </BiometricGate>
);
}