// app/edit-collection.tsx

import { Collection } from "@/types/models";
import { supabase } from "@/utils/supabase";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ImageBackground,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
const GENRES = [
  "Fiction",
  "Fantasy",
  "Science Fiction",
  "Mystery / Thriller",
  "Romance",
  "Horror",
  "Historical Fiction",
  "Biography / Memoir",
  "History",
  "Science",
  "Philosophy",
  "Self-Help",
  "Business",
  "Technology",
  "Health",
  "Travel",
  "Cooking",
  "Art / Design",
  "Education",
  "Other",
  "Personal"
];
const COLOR_SWATCHES = [
  "#000000",
  "#111111",
  "#222222",
  "#FFFFFF",
  "#F8FAFC",
  "#E2E8F0",
  "#CBD5E1",
  "#94A3B8",
  "#64748B",
  "#334155",

  "#FEE2E2",
  "#EF4444",
  "#B91C1C",

  "#FDBA74",
  "#F97316",
  "#EA580C",

  "#FDE047",
  "#EAB308",
  "#CA8A04",

  "#86EFAC",
  "#22C55E",
  "#15803D",

  "#7DD3FC",
  "#0EA5E9",
  "#0369A1",

  "#C4B5FD",
  "#8B5CF6",
  "#5B21B6",

  "#F0ABFC",
  "#D946EF",
  "#A21CAF",

  "#F9A8D4",
  "#EC4899",
  "#9D174D",

  "#D4AF37", // gold
  "#8B4513", // brown
];
type ColorTarget =
  | "backgroundColor"
  | "outlineColor"
  | "accentColor";


function getSafeTextColor(bg?: string) {
  if (!bg) return "#000000";
  const hex = bg.replace("#", "");
  if (hex.length < 6) return "#000000";
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 150 ? "#000000" : "#FFFFFF";
}

export default function EditCollectionScreen() {
  const params = useLocalSearchParams<{ collectionId?: string }>();
  const collectionId =
    typeof params.collectionId === "string" ? params.collectionId : "";
function SectionDivider({ title }: { title: string }) {
  return (
    <View style={{ marginTop: 30, marginBottom: 14 }}>
      <Text
        style={{
          fontWeight: "900",
          fontSize: 16,
          color: "#111827",
          letterSpacing: 0.5,
        }}
      >
        {title}
      </Text>
      <View
        style={{
          height: 1,
          backgroundColor: "#E5E7EB",
          marginTop: 6,
        }}
      />
    </View>
  );
}
const [collection, setCollection] = useState<Collection | null>(null);
const [localTitle, setLocalTitle] = useState("");
const [genre, setGenre] = useState<string>("Other");
const [colorTarget, setColorTarget] =
  useState<ColorTarget>("backgroundColor");

  useEffect(() => {
    (async () => {
      if (!collectionId) return;

      const { data } = await supabase
        .from("collections")
        .select("*")
        .eq("id", collectionId)
        .single();

      if (!data) return;

const formatted: Collection = {
  id: data.id,
  title: data.title,
  description: data.description,
  tags: [],
  visibility: "private",
  backgroundColor: data.background_color,
  outlineColor: data.outline_color,
  accentColor: data.accent_color,
  genre: data.genre ?? "Other",
  themeStyle: data.theme_style ?? "classic",
};

      setCollection(formatted);
      setLocalTitle(formatted.title);
      setGenre(formatted.genre ?? "Other");
    })();
  }, [collectionId]);

  async function updateColor(updated: Collection) {
    if (!collectionId) return;

    await supabase
      .from("collections")
      .update({
        background_color: updated.backgroundColor,
        outline_color: updated.outlineColor,
        accent_color: updated.accentColor,
      })
      .eq("id", collectionId);

    setCollection(updated);
  }

  if (!collection) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#1B1F3A" }}>
        <Text style={{ color: "#EAEAF2" }}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const backgroundColor = collection.backgroundColor ?? "#8B4513";
  const outlineColor =
    collection.outlineColor ?? getSafeTextColor(backgroundColor);
  const titleColor = "#FFFFFF";
  const accentColor = collection.accentColor ?? "#D4AF37";

  const uiText = "#111827";

  const targets: Array<{ key: ColorTarget; label: string }> = [
    { key: "backgroundColor", label: "Spine" },
    { key: "outlineColor", label: "Binding" },
    { key: "accentColor", label: "Lines" },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#1B1F3A" }}>
<ScrollView
  contentContainerStyle={{
    margin: 12,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    padding: 24,
    paddingBottom: 120,
  }}
  showsVerticalScrollIndicator={false}
  keyboardShouldPersistTaps="handled"
>
        {/* Top Bar */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <Pressable onPress={() => router.back()}>
            <Text style={{ fontWeight: "900", color: uiText }}>
              ← Back
            </Text>
          </Pressable>

          <Pressable
            onPress={async () => {
    await supabase
  .from("collections")
  .update({
    title: localTitle,
    genre: genre,
  })
  .eq("id", collection.id);

              router.back();
            }}
          >
            <Text style={{ fontWeight: "900", color: uiText }}>
              Done
            </Text>
          </Pressable>
        </View>

        {/* Preview Book */}
        <View style={{ alignItems: "center", marginBottom: 40 }}>
          <View
            style={{
              width: 80,
              height: 320,
              borderRadius: 16,
              overflow: "hidden",
              shadowColor: "#000",
              shadowOpacity: 0.25,
              shadowRadius: 16,
              elevation: 10,
            }}
          >
            <ImageBackground
              source={require("../assets/images/book-spine-clean.png")}
              resizeMode="cover"
              style={{ flex: 1 }}
            >
              {/* Color Tint */}
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: backgroundColor,
                  opacity: 0.6,
                }}
              />

              {/* Binding */}
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: 8,
                  backgroundColor: outlineColor,
                }}
              />

              {/* Highlight */}
              <View
                style={{
                  position: "absolute",
                  left: 8,
                  top: 0,
                  bottom: 0,
                  width: 8,
                  backgroundColor: "rgba(255,255,255,0.15)",
                }}
              />

              {/* Shadow */}
              <View
                style={{
                  position: "absolute",
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: 10,
                  backgroundColor: "rgba(0,0,0,0.18)",
                }}
              />

              {/* Accent Lines */}
              <View
                style={{
                  position: "absolute",
                  top: 30,
                  left: 16,
                  right: 16,
                  height: 2,
                  backgroundColor: accentColor,
                }}
              />

              <View
                style={{
                  position: "absolute",
                  bottom: 30,
                  left: 16,
                  right: 16,
                  height: 2,
                  backgroundColor: accentColor,
                }}
              />

              {/* Title */}
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    width: 320,
                    transform: [{ rotate: "-90deg" }],
                  }}
                >
                  <Text
                    style={{
                      fontWeight: "900",
                      fontSize: 18,
                      color: titleColor,
                      textAlign: "center",
                    }}
                  >
                    {localTitle || "Preview"}
                  </Text>
                </View>
              </View>
            </ImageBackground>
          </View>
        </View>

        {/* Title Input */}
        <Text style={{ fontWeight: "800", marginBottom: 6, color: uiText }}>
          Collection Title
        </Text>

        <TextInput
          value={localTitle}
          onChangeText={setLocalTitle}
          placeholder="Collection name"
          placeholderTextColor="#9CA3AF"
          style={{
            borderWidth: 2,
            borderColor: "#E5E7EB",
            borderRadius: 12,
            padding: 12,
            marginBottom: 18,
            color: "#111827",
          }}
        />
        <Text style={{ fontWeight: "900", marginBottom: 6 }}>
  Genre
</Text>

<View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 20 }}>
  {GENRES.map((g) => (
    <Pressable
      key={g}
      onPress={() => setGenre(g)}
      style={{
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 14,
        borderWidth: 2,
      borderColor: genre === g ? (outlineColor ?? "#333") : "#DDD",
        backgroundColor: genre === g ? "#EEE" : "#FFF",
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      <Text style={{ fontWeight: "800", fontSize: 13 }}>
        {g}
      </Text>
    </Pressable>
  ))}
</View>

{/* DESIGN SECTION */}
<SectionDivider title="Design" />

<View
  style={{
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
    flexWrap: "wrap",
  }}
>
  {targets.map((t) => {
    const active = colorTarget === t.key;

    return (
      <Pressable
        key={t.key}
        onPress={() => setColorTarget(t.key)}
        style={{
          paddingVertical: 8,
          paddingHorizontal: 14,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: active ? "#1B1F3A" : "#E5E7EB",
          backgroundColor: active ? "#F3F4F6" : "#FFFFFF",
        }}
      >
        <Text style={{ fontWeight: "800", fontSize: 13 }}>
          {t.label}
        </Text>
      </Pressable>
    );
  })}
</View>

{/* COLOR PALETTE SECTION */}
<SectionDivider title="Color Palette" />

<View
  style={{
    flexDirection: "row",
    flexWrap: "wrap",
  }}
>
  {COLOR_SWATCHES.map((c) => (
    <Pressable
      key={c}
      onPress={() =>
        updateColor({
          ...collection,
          [colorTarget]: c,
        })
      }
      style={{
        width: 30,
        height: 24,
        borderRadius: 12,
        backgroundColor: c,
        margin: 5,
        borderWidth: 2,
        borderColor:
          (collection as any)[colorTarget] === c
            ? "#1B1F3A"
            : "#E5E7EB",
      }}
    />
  ))}
</View>
   </ScrollView>
    </SafeAreaView>
  );
}