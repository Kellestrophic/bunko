// app/collection/[id].tsx

import { buildThemeUI } from "@/themes/themeEngine";
import { getTheme } from "@/themes/themeRegistry";
import { AppThemeKey } from "@/themes/themeTypes";
import { Card, Collection, Node } from "@/types/models";
import { getProStatusFast } from "@/utils/proStatus";
import { supabase } from "@/utils/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useTheme } from "@react-navigation/native";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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

export default function CollectionScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const collectionId = typeof id === "string" ? id : "";

  const [collection, setCollection] = useState<Collection | null>(null);
  const [chapters, setChapters] = useState<Node[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
// 🔒 PLAN CONTROL
const [plan, setPlan] = useState<"free" | "pro">("free");
const [upgradeModal, setUpgradeModal] =
  useState<null | "chapters">(null);
  /* ================= LOAD STRUCTURE ================= */
const [appThemeKey, setAppThemeKey] = useState<AppThemeKey>("free");
useFocusEffect(
  useCallback(() => {
    let alive = true;

    (async () => {
      const saved = await AsyncStorage.getItem("library:theme");
      if (alive && saved) {
        setAppThemeKey(saved as AppThemeKey);
      }
    })();

    return () => {
      alive = false;
    };
  }, [])
);
  const loadStructure = useCallback(async () => {
    if (!collectionId) return;
console.log("RELOADING STRUCTURE");
    const { data: col } = await supabase
      .from("collections")
      .select("*")
      .eq("id", collectionId)
      .single();

    if (!col) return;
setCollection({
  id: col.id,
  title: col.title,
  description: col.description,
  tags: [],
  visibility: "private" as const,
  backgroundColor: col.background_color,
  outlineColor: col.outline_color,
  accentColor: col.accent_color,
  titleColor: col.title_color,
});

    const { data: nodes } = await supabase
      .from("nodes")
      .select("*")
      .eq("collection_id", collectionId)
      .is("parent_node_id", null)
     .order("created_at", { ascending: true })
.order("id", { ascending: true });

const formattedNodes: Node[] = (nodes ?? []).map((n: any) => ({
  id: n.id,
  title: n.title,
  collectionId: n.collection_id,
  parentNodeId: n.parent_node_id,
  theme: n.theme
    ? {
        backgroundColor:
          n.theme.backgroundColor ?? n.theme.background_color,
        outlineColor:
          n.theme.outlineColor ?? n.theme.outline_color,
        titleColor:
          n.theme.titleColor ?? n.theme.title_color,
      }
    : undefined,
}));

    setChapters(formattedNodes);

    setSelectedNodeId(prev => {
      if (prev && formattedNodes.some(n => n.id === prev)) return prev;
      return formattedNodes[0]?.id ?? null;
    });
  }, [collectionId]);
const [planLoading, setPlanLoading] = useState(true);
useFocusEffect(
  useCallback(() => {
    let alive = true;
    (async () => {
      try {
        setPlanLoading(true);
        const pro = await getProStatusFast();
        if (alive) setPlan(pro ? "pro" : "free");
      } catch {
        if (alive) setPlan("free");
      } finally {
        if (alive) setPlanLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [])
);
  /* ================= LOAD CARDS ================= */

  const loadCards = useCallback(async () => {
    if (!collectionId || !selectedNodeId) {
      setCards([]);
      return;
    }

    const { data } = await supabase
      .from("cards")
      .select("*")
      .eq("collection_id", collectionId)
      .eq("node_id", selectedNodeId)
     .order("created_at", { ascending: true })
.order("id", { ascending: true });

    const formatted: Card[] = (data ?? []).map((c: any) => ({
      id: c.id,
      title: c.title,
      nodeId: c.node_id,
      fields: c.fields ?? [],
      sources: c.sources ?? [],
      theme: c.theme ?? undefined,
      image: c.image ?? undefined,
    }));

    setCards(formatted);
  }, [collectionId, selectedNodeId]);
/* ================= LOAD PLAN ================= */

// 🔹 Load structure FIRST (never block UI)
useFocusEffect(
  useCallback(() => {
    loadStructure();
  }, [collectionId])
);

// 🔹 Load cards when chapter changes
useFocusEffect(
  useCallback(() => {
    if (!selectedNodeId) return;
    loadCards();
  }, [selectedNodeId])
);

// 🔹 Load plan separately (non-blocking)
useFocusEffect(
  useCallback(() => {
    (async () => {
      try {
        const pro = await getProStatusFast();
        setPlan(pro ? "pro" : "free");
      } catch {
        // If RevenueCat fails, default to free
        setPlan("free");
      }
    })();
  }, [])
);
  /* ================= CREATE ================= */

  async function addChapter() {
    if (!collectionId || !collection) return;
    if (planLoading) return;
// 🔒 ENFORCE FREE LIMIT (3 chapters)
if (plan === "free" && chapters.length >= 3) {
  setUpgradeModal("chapters");
  return;
}
    const { data, error } = await supabase
      .from("nodes")
      .insert([
        {
          collection_id: collectionId,
          title: "New Chapter",
          parent_node_id: null,
   theme: {
  backgroundColor: collection.backgroundColor,
  outlineColor: collection.outlineColor,
},
        },
      ])
      .select()
      .single();

    if (error) {
      Alert.alert("Create chapter failed", error.message);
      return;
    }

    if (data) {
      await loadStructure();
      setSelectedNodeId(data.id);
    }
  }

  async function addPage() {
  if (!collectionId || !selectedNodeId || !collection) return;
if (planLoading) return;
  // 🔒 ENFORCE FREE LIMIT (5 pages per chapter)
  if (plan === "free" && cards.length >= 5) {
    setUpgradeModal("chapters");
    return;
  }

  const { data, error } = await supabase
    .from("cards")
    .insert([
      {
        collection_id: collectionId,
        node_id: selectedNodeId,
        title: "New Page",
        fields: [],
        sources: [],
theme: {
  backgroundColor: collection.backgroundColor,
  outlineColor: collection.outlineColor,
},
      },
    ])
    .select()
    .single();

  if (error) {
    Alert.alert("Create page failed", error.message);
    return;
  }

  if (data) {
    await loadCards();
    router.push({
      pathname: "/page",
      params: { collectionId, cardId: data.id },
    });
  }
}

/* ================= DELETE COLLECTION ================= */

function showCollectionMenu() {
  if (!collection || Platform.OS !== "ios") return;

  ActionSheetIOS.showActionSheetWithOptions(
    {
      options: ["Cancel", "Edit", "Delete"],
      cancelButtonIndex: 0,
      destructiveButtonIndex: 2,
    },
    async (index) => {
      if (index === 1) {
        router.push({
          pathname: "/edit-collection",
          params: { collectionId: collection.id },
        });
      }

if (index === 2) {
  console.log("DELETE COLLECTION START");

  try {
    // 1️⃣ Get all node IDs for this collection
    const { data: nodeData, error: nodeFetchError } = await supabase
      .from("nodes")
      .select("id")
      .eq("collection_id", collection.id);

    if (nodeFetchError) {
      Alert.alert("Delete failed (fetch nodes)", nodeFetchError.message);
      return;
    }

    const nodeIds = (nodeData ?? []).map(n => n.id);

    // 2️⃣ Delete all cards belonging to those nodes
    if (nodeIds.length > 0) {
      const cardsRes = await supabase
        .from("cards")
        .delete()
        .in("node_id", nodeIds);

      if (cardsRes.error) {
        Alert.alert("Delete failed (cards)", cardsRes.error.message);
        return;
      }
    }

    // 3️⃣ Delete nodes
    const nodesRes = await supabase
      .from("nodes")
      .delete()
      .eq("collection_id", collection.id);

    if (nodesRes.error) {
      Alert.alert("Delete failed (nodes)", nodesRes.error.message);
      return;
    }

    // 4️⃣ Delete collection
    const colRes = await supabase
      .from("collections")
      .delete()
      .eq("id", collection.id);

    if (colRes.error) {
      Alert.alert("Delete failed (collection)", colRes.error.message);
      return;
    }

    router.replace("/");
  } catch (err: any) {
    Alert.alert("Delete crashed", err?.message ?? "Unknown error");
  }
}
    }
  );
}
  /* ================= DELETE CHAPTER ================= */

  function showChapterMenu(ch: Node) {
    if (Platform.OS !== "ios") return;

    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ["Cancel", "Edit", "Delete"],
        cancelButtonIndex: 0,
        destructiveButtonIndex: 2,
      },
      async index => {
        if (index === 1) {
          router.push({
            pathname: "/edit-chapter",
            params: { collectionId, nodeId: ch.id },
          });
        }

        if (index === 2) {
          const res = await supabase
            .from("nodes")
            .delete()
            .eq("id", ch.id);

          if (res.error) {
            Alert.alert("Delete chapter failed", res.error.message);
            return;
          }

          await loadStructure();
        }
      }
    );
  }

  const pages = useMemo(() => cards, [cards]);
const chapterLimitReached =
  plan === "free" && chapters.length >= 3;

const pageLimitReached =
  plan === "free" && cards.length >= 5;
  if (!collection) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: colors.text }}>Loading…</Text>
      </SafeAreaView>
    );
  }

const theme = getTheme(appThemeKey);

const themeUI = buildThemeUI(theme, {
  backgroundColor: collection.backgroundColor,
  outlineColor: collection.outlineColor,
  titleColor: collection.titleColor,
});

const backgroundColor =
  collection.backgroundColor ?? themeUI.backgroundColor;

const bindingColor =
  collection.outlineColor ?? "#FFFFFF";

const luxuryBorderColor = "#C9A86A";

const borderColor =
  theme.id === "luxury"
    ? luxuryBorderColor
    : bindingColor;

const themeFont = themeUI.fontHeader;
const textColor =
  theme.id === "neon"
    ? "#00E5FF"
    : theme.id === "luxury"
    ? "#E8D9A8"
    : themeUI.textColor;

const glowColor =
  theme.id === "neon"
    ? bindingColor
    : theme.id === "luxury"
    ? "#FFFFFF"
    : "#000";
const titleColor =
  theme.id === "luxury"
    ? "#E8D9A8"
    : theme.id === "neon"
     ? "#00E5FF"
    : themeUI.titleColor;
const readableText = {
  textShadowColor: "#000",
  textShadowOffset: { width: 1, height: 1 },
  textShadowRadius: 0,
};
return (
<SafeAreaView
  style={{
    flex: 1,
    backgroundColor: themeUI.safeArea,
  }}
>

{/* 🪵 WOOD FRAME (PERMANENT) */}
<View
  style={{
    flex: 1,
    margin: 16,
    borderRadius: 32,
    borderWidth: theme.id === "neon" ? 2 : 1,
    borderColor:
      theme.id === "neon"
        ? bindingColor
        : "rgba(255,255,255,0.08)",

    shadowColor:
      theme.id === "neon"
        ? bindingColor
        : "#FFFFFF",

    shadowOpacity:
      theme.id === "neon"
        ? 1
        : 0.25,

    shadowRadius:
      theme.id === "neon"
        ? 22
        : 40,

    shadowOffset: { width: 0, height: 0 },
  }}
>

<View
  style={{
    flex: 1,
    borderRadius: 28,
   overflow: "hidden", // ✅ move here
    padding: theme.id === "luxury" ? 4 : 0,

 backgroundColor:
  theme.id === "luxury"
    ? "#C9A86A"
    : "transparent",
    // ✅ soft white halo between safe-area + border
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 3,
  }}
>

{/* 📘 COVER (SPINE CONTROLS COLOR) */}
<View
  style={{
    flex: 1,
    borderRadius: 24,
    padding: 24,
    backgroundColor: backgroundColor,
    overflow: "hidden",

    // soft white ambient lift (NO GLOW)
shadowColor: themeUI.shadowColor,
shadowOpacity: themeUI.shadowOpacity,
shadowRadius: themeUI.shadowRadius,
shadowOffset: { width: 0, height: 4 },
  }}
>

{/* 📗 SPINE STRIP */}
<View
  style={{
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 18,
    backgroundColor: backgroundColor,
    opacity: 0.9,
  }}
/>
        <View style={{ marginBottom: 20 }}>
          <Pressable onPress={() => router.back()}>
<Text
  style={{
    fontFamily: themeFont,
    fontWeight: "900",
    color: textColor,
    ...readableText,
  }}
>
  ← Back
</Text>
          </Pressable>

          <Pressable onLongPress={showCollectionMenu} delayLongPress={300}>
          <Text
  style={{
    fontFamily: themeFont,
    fontSize: 26,
    fontWeight: "900",
    color: titleColor ?? textColor,
    ...readableText,
  }}
>
              {collection.title}
            </Text>
          </Pressable>
        </View>

<View
  style={{
    flexDirection: "row",
    flex: 1,
    
  }}
>
<View
  style={{
    flex: 1,
    padding: 20,
    borderRadius: 24,
    backgroundColor: backgroundColor,
       overflow: "hidden",
  }}
>

            <ScrollView style={{ flex: 1 }}>
        {chapters.map(ch => {
  const isSelected = ch.id === selectedNodeId;

const chBg = backgroundColor;
const chOutline = theme.id === "luxury" ? "#C9A86A" : bindingColor;
const chText = titleColor;

return (
 <View
  key={ch.id}
  style={{
    marginBottom: 20,
  }}
>
    <Pressable
      onPress={() => setSelectedNodeId(ch.id)}
      onLongPress={() => showChapterMenu(ch)}
      delayLongPress={300}
style={{
  borderRadius: 16,
  paddingVertical: 14,
  paddingHorizontal: 14,
  backgroundColor: chBg,

  borderWidth: 2,
borderColor: borderColor,
}}
    >
      {theme.id === "neon" && (
  <View
    style={{
      position: "absolute",
      top: -2,
      bottom: -2,
      left: -2,
      right: -2,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: bindingColor,
      opacity: 0.6,
    }}
  />
)}
{theme.id === "neon" && (
  <View
    pointerEvents="none"
    style={{
      position: "absolute",
      top: -3,
      bottom: -3,
      left: -3,
      right: -3,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: bindingColor,
      opacity: 0.8,
    }}
  />
)}
<Text
  numberOfLines={2}
  adjustsFontSizeToFit
  minimumFontScale={0.7}
  style={{
    fontFamily: themeFont,
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 0.5,
    color: titleColor ?? textColor,
    ...readableText,
  }}
>
        {ch.title}
      </Text>
    </Pressable>
  </View>
);
})}
            </ScrollView>
<Pressable
  onPress={addChapter}
  disabled={chapterLimitReached}
  style={{
    marginTop: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    overflow: "hidden",

    backgroundColor: backgroundColor,

    borderWidth: 2,
    borderColor:
      theme.id === "luxury"
        ? "#C9A86A"
        : bindingColor,

    opacity: chapterLimitReached ? 0.5 : 1,
  }}
>

{/* NEON BORDER */}
{theme.id === "neon" && (
  <View
    pointerEvents="none"
    style={{
      position: "absolute",
      top: -3,
      bottom: -3,
      left: -3,
      right: -3,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: bindingColor,
      opacity: 0.9,
    }}
  />
)}

{/* LUXURY GOLD STRIPS */}
{theme.id === "luxury" && (
  <>
    <View
      style={{
        position: "absolute",
        top: 0,
        left: "36%",
        right: "36%",
        height: 4,
        backgroundColor: "#C9A86A",
      }}
    />
    <View
      style={{
        position: "absolute",
        bottom: 0,
        left: "36%",
        right: "36%",
        height: 4,
        backgroundColor: "#C9A86A",
      }}
    />
  </>
)}

<Text
  style={{
    fontFamily: themeFont,
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 0.5,
   color: textColor,
    ...readableText,
  }}
>
  + Chapter
</Text>

</Pressable>
          </View>

          <View
  style={{
  flex: 1,
  padding: 18,
  borderRadius: 24,

  backgroundColor: backgroundColor,
}}
>

            <ScrollView style={{ flex: 1 }}>
   {pages.map(p => {
const pBg = backgroundColor;
const pOutline = theme.id === "luxury" ? "#C9A86A" : bindingColor;
const pText = getSafeTextColor(backgroundColor);


return (
  <View
    key={p.id}
    style={{
      marginBottom: 20,
    }}
  >
   <Pressable
  onPress={() =>
    router.push({
      pathname: "/page",
      params: { collectionId, cardId: p.id },
    })
  }
style={{
  borderRadius: 16,
  paddingVertical: 14,
  paddingHorizontal: 14,
  backgroundColor: pBg,

  borderWidth: 2,
 borderColor: borderColor,
}}
>
  {theme.id === "neon" && (
  <View
    style={{
      position: "absolute",
      top: -2,
      bottom: -2,
      left: -2,
      right: -2,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: bindingColor,
      opacity: 0.6,
    }}
  />
)}
  <Text
    numberOfLines={2}
    adjustsFontSizeToFit
    minimumFontScale={0.7}
    style={{
      fontFamily: themeFont,
      fontWeight: "800",
      fontSize: 15,
      letterSpacing: 0.5,
     color: textColor,
     ...readableText,
    }}
  >
    {p.title}
  </Text>
</Pressable>
  </View>
);
})}
            </ScrollView>

{!!selectedNodeId && (
<Pressable
  onPress={addPage}
  disabled={pageLimitReached}
  style={{
    marginTop: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    overflow: "hidden",

    backgroundColor: backgroundColor,

    borderWidth: 2,
    borderColor:
      theme.id === "luxury"
        ? "#C9A86A"
        : bindingColor,

    opacity: pageLimitReached ? 0.5 : 1,
  }}
>

{/* NEON BORDER */}
{theme.id === "neon" && (
  <View
    pointerEvents="none"
    style={{
      position: "absolute",
      top: -3,
      bottom: -3,
      left: -3,
      right: -3,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: bindingColor,
      opacity: 0.9,
    }}
  />
)}

{/* LUXURY GOLD STRIPS */}
{theme.id === "luxury" && (
  <>
    <View
      style={{
        position: "absolute",
        top: 0,
        left: "36%",
        right: "36%",
        height: 4,
        backgroundColor: "#C9A86A",
      }}
    />
    <View
      style={{
        position: "absolute",
        bottom: 0,
        left: "36%",
        right: "36%",
        height: 4,
        backgroundColor: "#C9A86A",
      }}
    />
  </>
)}

<Text
  style={{
    fontFamily: themeFont,
    fontSize: 13,
    fontWeight: "900",
    color: textColor,
    ...readableText,
  }}
>
  + Page
</Text>

</Pressable>
)}
          </View>
              </View>

 {/* UPGRADE MODAL */}
{upgradeModal === "chapters" && (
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
      <Text
        style={{
          fontSize: 20,
          fontWeight: "900",
          marginBottom: 15,
        }}
      >
        Need more chapters?
      </Text>

      <Text style={{ marginBottom: 20 }}>
        Free accounts are limited to 3 chapters per collection.
        Upgrade to Pro for unlimited chapters.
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
        <Text style={{ fontWeight: "900" }}>
          Upgrade to Pro
        </Text>
      </Pressable>

      <Pressable onPress={() => setUpgradeModal(null)}>
        <Text style={{ textAlign: "center", color: "#888" }}>
          Not now
        </Text>
      </Pressable>
    </View>
  </View>
)}

      </View> {/* END COVER */}
    </View>   {/* END BINDING */}
  </View>     {/* END WOOD FRAME */}

</SafeAreaView>
);
}