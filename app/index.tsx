import { getTheme } from "@/themes/themeRegistry";
import { AppThemeKey } from "@/themes/themeTypes";
import { getProStatusFast } from "@/utils/proStatus";
import { useNetworkStatus } from "@/utils/useNetworkStatus";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  Dimensions,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Collection } from "../types/models";
import { supabase } from "../utils/supabase";
import { useSyncStatus } from "../utils/syncState";
const LIBRARY_THEME_KEY = "library:theme";
const NEON_BLUE = "#00E5FF";
const NEON_MAGENTA = "#FF2BD6";

// ✅ ONLY THEMES

function getWearLevel(count: number) {
  if (count >= 50) return 3;
  if (count >= 20) return 2;
  if (count >= 5) return 1;
  return 0;
}

function getSpineImage(level: number) {
  if (level === 1) return require("../assets/images/book-spine-wear-1.png");
  if (level === 2) return require("../assets/images/book-spine-wear-2.png");
  if (level === 3) return require("../assets/images/book-spine-wear-3.png");
  return require("../assets/images/book-spine-clean.png");
}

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

const SCREEN_WIDTH = Dimensions.get("window").width;
const COLS = 5;
const GAP = 12;
const SIDE_PADDING = 8;
const BOOK_WIDTH = Math.floor(
  (SCREEN_WIDTH - SIDE_PADDING * 2 - GAP * (COLS - 1)) / COLS
);

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [theme, setTheme] = useState<AppThemeKey>("free");
  const syncStatus = useSyncStatus();
  const isOnline = useNetworkStatus();
  const [themeModal, setThemeModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const [plan, setPlan] = useState<"free" | "pro">("free");
  const DEV_THEME_PREVIEW = false;

  const [sortMode, setSortMode] = useState<"alphabetical" | "genre" | "loved">(
    "alphabetical"
  );

  const [upgradeModal, setUpgradeModal] = useState<
    null | "themes" | "collections"
  >(null);

  async function runSearch(query: string) {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    if (!isOnline) {
      setSearchResults([]);
      return;
    }

    setSearching(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { data: userCollections, error: colErr } = await supabase
        .from("collections")
        .select("id")
        .eq("user_id", userData.user.id);

      if (colErr) throw colErr;

      const collectionIds = userCollections?.map((c) => c.id) ?? [];

      if (collectionIds.length === 0) {
        setSearchResults([]);
        return;
      }

      const { data, error } = await supabase
        .from("cards")
        .select("id, title, collection_id, fields")
        .in("collection_id", collectionIds);

      if (error) throw error;

      const lower = query.toLowerCase();

      const matches = data.filter((card) => {
        if (card.title?.toLowerCase().includes(lower)) return true;

        if (card.fields) {
          const text = JSON.stringify(card.fields).toLowerCase();
          if (text.includes(lower)) return true;
        }

        return false;
      });

      setSearchResults(matches);
    } catch (err) {
      console.log("Search error:", err);
    } finally {
      setSearching(false);
    }
  }

  /* =========================
     AUTH CHECK + LOAD PLAN
  ========================= */

  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      const { data } = await supabase.auth.getSession();

      if (!isMounted) return;

      if (!data.session) {
        router.replace("/login");
        return;
      }

      const pro = await getProStatusFast();
      setPlan(pro ? "pro" : "free");
    }

    initialize();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!session) {
          router.replace("/login");
        }
      }
    );

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  /* =========================
     LOAD THEME
  ========================= */

  useEffect(() => {
    (async () => {
      const savedTheme = await AsyncStorage.getItem(LIBRARY_THEME_KEY);
     if (savedTheme) setTheme(savedTheme as AppThemeKey);
    })();
  }, []);

  /* =========================
     LOAD COLLECTIONS
  ========================= */

  const loadCollections = useCallback(async () => {
    if (!isOnline) return;

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("collections")
        .select("*")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });

      if (error) throw error;

      const formatted = data.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        tags: [],
        visibility: "private" as const,
        backgroundColor: c.background_color,
        outlineColor: c.outline_color,
        accentColor: c.accent_color,
        genre: c.genre ?? "Other",
        openCount: c.open_count ?? 0,
        themeStyle: c.theme_style ?? "classic",
      }));

      setCollections(formatted);
    } catch (err) {
      console.log("Load collections error:", err);
    }
  }, [isOnline]);

  useFocusEffect(
    useCallback(() => {
      loadCollections();
    }, [loadCollections])
  );

  /* =========================
     CREATE COLLECTION
  ========================= */

  async function createCollection() {
    if (!isOnline) {
      Alert.alert("Offline", "You must be connected to create a book.");
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    if (plan === "free" && collections.length >= 5) {
      setUpgradeModal("collections");
      return;
    }

    try {
      const { data, error } = await supabase
  .from("collections")
  .insert([
    {
      user_id: userData.user.id,
      title: "New Book",
      description: "",
      background_color: "#8B4513",
      outline_color: "#5A2E0C",
    },
  ])
        .select()
        .single();

      if (error) throw error;

      router.push({
        pathname: "/edit-collection",
        params: { collectionId: data.id },
      });
    } catch (err: any) {
      console.log("Create error:", err);
      Alert.alert("Error", err?.message ?? "Failed to create book.");
    }
  }

  /* =========================
     LONG PRESS MENU
  ========================= */

  function showCollectionMenu(item: Collection) {
    if (Platform.OS !== "ios") return;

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
            params: { collectionId: item.id },
          });
        }

        if (index === 2) {
          await supabase.from("collections").delete().eq("id", item.id);
          await loadCollections();
        }
      }
    );
  }

  /* =========================
     GRID
  ========================= */

  const cols = 5;
 const screenH = Dimensions.get("window").height;

const headerApprox = 260;
const rowsVisible = 2;

const usableHeight = screenH - headerApprox;
const bookHeight = Math.floor(usableHeight / rowsVisible);

  const sortedCollections = useMemo(() => {
    if (sortMode === "alphabetical") {
      return [...collections].sort((a, b) => a.title.localeCompare(b.title));
    }

    if (sortMode === "genre") {
      return [...collections].sort((a, b) =>
        (a.genre ?? "").localeCompare(b.genre ?? "")
      );
    }

    if (sortMode === "loved") {
      return [...collections].sort(
        (a, b) => (b.openCount ?? 0) - (a.openCount ?? 0)
      );
    }

    return collections;
  }, [collections, sortMode]);

  const rows = useMemo(() => {
    const result: Collection[][] = [];
    for (let i = 0; i < sortedCollections.length; i += cols) {
      result.push(sortedCollections.slice(i, i + cols));
    }
    return result;
  }, [sortedCollections]);

const themeObject = getTheme(theme);

const headerTextColor =
  themeObject.id === "neon" ? NEON_BLUE : themeObject.headerTextColor;

  /* =========================
     RENDER BOOK
  ========================= */

  function renderBook(item: Collection) {
const bg = item.backgroundColor ?? "#8B4513";
const outline = item.outlineColor ?? "#5A2E0C";

const text =
  themeObject.headerTextColor ??
  getSafeTextColor(bg);
    const accent = item.accentColor ?? "#D4AF37";

    const wearLevel = getWearLevel(item.openCount ?? 0);

    return (
      <Pressable
        key={item.id}
        onPress={async () => {
          await supabase.rpc("increment_open_count", { book_id: item.id });

          router.push({
            pathname: "/collection/[id]",
            params: { id: item.id },
          });
        }}
        onLongPress={() => showCollectionMenu(item)}
        delayLongPress={300}
        style={{
          width: BOOK_WIDTH,
          height: bookHeight,
   marginBottom: themeObject.effects.luxurySpacing ? -4 : -14,

shadowOpacity: themeObject.effects.bookSheen ? 0.6 : 0.12,
shadowRadius: themeObject.effects.bookSheen ? 18 : 4,
shadowOffset: { width: 0, height: themeObject.effects.bookSheen ? 16 : 2 },
elevation: themeObject.effects.bookSheen ? 8 : 2,
        }}
      >
 <View
  style={{
    flex: 1,
    borderRadius: 14,
    overflow: "hidden",
  }}
>
  {/* Subtle sheen for luxury-style themes */}
  {themeObject.effects.bookSheen && (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 14,
        backgroundColor: "rgba(255,255,255,0.05)",
      }}
    />
  )}

  <ImageBackground
    source={getSpineImage(wearLevel)}
    resizeMode="cover"
    style={{ flex: 1 }}
  >
    {/* Book color tint */}
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: bg,
        opacity:
        themeObject.effects.bookSheen
            ? 0.55
            : 0.65,
      }}
    />

    {/* Spine edge */}
    <View
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        bottom: 0,
        width: 6,
        backgroundColor: outline,
        opacity: themeObject.effects.bookSheen ? 0.75 : 1,
      }}
    />

    {/* Subtle highlight edge */}
    <View
      style={{
        position: "absolute",
        left: 6,
        top: 0,
        bottom: 0,
        width: 6,
        backgroundColor: "rgba(212,175,55,0.08)",
      }}
    />

    {/* Right depth edge */}
    <View
      style={{
        position: "absolute",
        right: 0,
        top: 0,
        bottom: 0,
        width: 10,
        backgroundColor: "rgba(0,0,0,0.14)",
      }}
    />

    {/* Accent lines */}
    <View
      style={{
        position: "absolute",
        top: 22,
        left: 16,
        right: 16,
        height: 2,
     backgroundColor: item.accentColor ?? accent,
      }}
    />
    <View
      style={{
        position: "absolute",
        bottom: 22,
        left: 16,
        right: 16,
        height: 2,
       backgroundColor: item.accentColor ?? accent,
      }}
    />

    {/* Spine Title */}
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: bookHeight,
          transform: [{ rotate: "-90deg" }],
          alignItems: "center",
        }}
      >
<View
  style={{
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.28)", // ✅ readable on light books
  }}
>
  <Text
    numberOfLines={1}
    adjustsFontSizeToFit
    minimumFontScale={0.5}
    style={{
      fontFamily: themeObject.spine.fontFamily,
      fontSize: 15,
      letterSpacing: themeObject.spine.letterSpacing ?? 0.5,

      color:
        themeObject.id === "neon"
          ? NEON_BLUE
          : text,

      textAlign: "center",

      // ✅ “outline” effect (shadow-based)
      textShadowColor: "#000",
      textShadowOffset: { width: 1, height: 1 },
      textShadowRadius: 2,
    }}
  >
    {item.title}
  </Text>
</View>
      </View>
    </View>
  </ImageBackground>
</View>
      </Pressable>
    );
  }

  /* =========================
     THEME PICK
  ========================= */

  async function pickTheme(t: AppThemeKey) {
    if (!DEV_THEME_PREVIEW && plan === "free" && t !== "free") {
      setThemeModal(false);
      setUpgradeModal("themes");
      return;
    }

    setTheme(t);
    await AsyncStorage.setItem(LIBRARY_THEME_KEY, t);
    setThemeModal(false);
  }

  /* =========================
     UI
  ========================= */

  const content = (
    <SafeAreaView
  edges={["top", "left", "right"]}
  style={{ flex: 1 }}
>
     {/* HEADER */}
<View
  style={{
    paddingHorizontal: SIDE_PADDING,
    paddingTop: 10,
    paddingBottom: 10,
  }}
>
  {/* TOP ROW */}
 <View
  style={{
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  }}
>
  {/* LEFT SIDE STACKED */}
  <View>
    <Text
      style={{
        fontSize: 28,
        fontWeight: "900",
        fontFamily: themeObject.header?.fontFamily,
        color: headerTextColor,
      }}
    >
      My Library
    </Text>

    <Pressable
      onPress={() => setThemeModal(true)}
      style={{ marginTop: 6 }}
    >
      <Text
        style={{
          fontFamily: themeObject.spine.fontFamily,
          color: headerTextColor,
          fontWeight: "700",
        }}
      >
        Theme
      </Text>
    </Pressable>

    {!isOnline && (
      <View
        style={{
          marginTop: 6,
          paddingVertical: 4,
          paddingHorizontal: 8,
          backgroundColor: "#FEE2E2",
          borderRadius: 6,
          alignSelf: "flex-start",
        }}
      >
        <Text
          style={{
            fontSize: 11,
            color: "#B91C1C",
            fontWeight: "800",
          }}
        >
          OFFLINE MODE
        </Text>
      </View>
    )}

    {syncStatus === "syncing" && (
      <Text
        style={{
          fontSize: 12,
          color: "#EAB308",
          fontWeight: "600",
          marginTop: 4,
        }}
      >
        ● Syncing…
      </Text>
    )}

    {syncStatus === "success" && (
      <Text
        style={{
          fontSize: 12,
          color: "#16A34A",
          fontWeight: "600",
          marginTop: 4,
        }}
      >
        ● Synced
      </Text>
    )}

    {syncStatus === "error" && (
      <Text
        style={{
          fontSize: 12,
          color: "#DC2626",
          fontWeight: "600",
          marginTop: 4,
        }}
      >
        ● Sync Error
      </Text>
    )}
  </View>

  {/* RIGHT SIDE */}
  <View style={{ alignItems: "flex-end" }}>
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        backgroundColor: plan === "pro" ? "#C7A252" : "#DDD",
      }}
    >
      <Text
        style={{
          fontFamily: themeObject.spine.fontFamily,
          fontSize: 11,
          fontWeight: "800",
          color: plan === "pro" ? "#1B1F3A" : "#444",
        }}
      >
        {plan === "pro" ? "PRO" : "FREE"}
      </Text>
    </View>

    <Pressable
      onPress={() => router.push("/settings")}
      style={{ marginTop: 10 }}
    >
      <Text
        style={{
          fontFamily: themeObject.spine.fontFamily,
          color: headerTextColor,
          fontWeight: "700",
        }}
      >
        Settings
      </Text>
    </Pressable>
  </View>
</View>
</View>
  {/* SEARCH BAR */}
  <View style={{ marginTop: 18, marginBottom: 20 }}>
    <TextInput
      placeholder="Search pages..."
      placeholderTextColor={
        themeObject.effects.glassContainer
          ? "rgba(255,255,255,0.55)"
          : "#999"
      }
      value={searchQuery}
      onChangeText={runSearch}
      style={{
        backgroundColor: themeObject.effects.glassContainer
          ? "rgba(255,255,255,0.08)"
          : "#FFFFFF",
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        fontSize: 16,
        fontFamily: themeObject.spine.fontFamily,
        borderWidth: 1,
        borderColor: themeObject.effects.glassContainer
          ? "rgba(255,255,255,0.15)"
          : "#E5E7EB",
color: themeObject.headerTextColor,

      }}
    />
  </View>

  {/* SORT BUTTONS */}
  <View style={{ flexDirection: "row", marginBottom: 16, gap: 12 }}>
  {[
    { key: "alphabetical", label: "A–Z" },
    { key: "loved", label: "Most Loved" },
    { key: "genre", label: "Genre" },
  ].map((b: any) => {
    const active = sortMode === b.key;

    return (
      <Pressable
        key={b.key}
        onPress={() => setSortMode(b.key)}
        style={{
  paddingVertical: 8,
  paddingHorizontal: 14,
  borderRadius: 12,

  backgroundColor: active
    ? themeObject.buttons.primaryBg
    : themeObject.background.type === "color"
    ? "transparent"
    : "rgba(255,255,255,0.08)",

  borderWidth: 1,
  borderColor: "#E5E7EB",
}}
      >
        <Text
          style={{
            fontFamily: themeObject.spine.fontFamily,
            fontWeight: "800",
color: active
  ? themeObject.buttons.textColor
  : themeObject.headerTextColor,
          }}
        >
          {b.label}
        </Text>
      </Pressable>
    );
  })}
</View>
 {/* BODY */}
<View style={{ flex: 1 }}>
  {searchQuery.trim().length > 0 ? (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: SIDE_PADDING,
        paddingBottom: 120,
      }}
    >
      {searching && (
        <Text
          style={{
            marginBottom: 10,
            color:
              themeObject.headerTextColor ??
              "#333",
          }}
        >
          Searching...
        </Text>
      )}

      {!searching && searchResults.length === 0 && (
        <Text
          style={{
            marginBottom: 10,
            color:
              themeObject.headerTextColor ??
              "#333",
          }}
        >
          No results
        </Text>
      )}

      {searchResults.map((item) => (
        <Pressable
          key={item.id}
          onPress={() =>
            router.push({
              pathname: "/edit-page",
              params: {
                collectionId: item.collection_id,
                cardId: item.id,
              },
            })
          }
          style={{
            padding: 14,
            borderRadius: 12,
            backgroundColor:
            themeObject.effects.glassContainer
                ? "rgba(255,255,255,0.07)"
                : "#FFFFFF",
            marginBottom: 12,
            borderWidth: 1,
            borderColor:
             themeObject.effects.glassContainer
                ? "rgba(255,255,255,0.10)"
                : "#E5E7EB",
          }}
        >
<Text
  style={{
    fontFamily: themeObject.spine.fontFamily,
    fontWeight: "700",
    color: themeObject.headerTextColor,
  }}
>
            {item.title}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  ) : (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: SIDE_PADDING,
        paddingBottom: 8,
      }}
    >
      {/* Glass container behind books */}
<View style={{ marginTop: 10 }}>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={{
              marginBottom:
                themeObject.effects.glassContainer
                  ? 26
                  : 42,
            }}
          >
          <View
  style={{
    flexDirection: "row",
    gap: GAP,
    marginBottom:
      themeObject.effects.glassContainer ? 26 : 42,
  }}
>
              {row.map((item) => renderBook(item))}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  )}
</View>
{/* BOTTOM SAFE AREA CTA */}
<View
  style={{
    paddingHorizontal: SIDE_PADDING,
        paddingTop: 10, // 👈 tiny breathing space
    paddingBottom: insets.bottom === 0 ? 8 : insets.bottom,
  }}
>
<Pressable
  onPress={createCollection}
  style={{
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      themeObject.id === "neon" ? "transparent" : "#C7A252",

    borderWidth:
      themeObject.id === "neon" ? 2 : 0,

    borderColor:
      themeObject.id === "neon" ? NEON_MAGENTA : "transparent",

    shadowColor:
      themeObject.id === "neon" ? NEON_MAGENTA : "#000",

    shadowOpacity:
      themeObject.id === "neon" ? 1 : 0.15,

    shadowRadius:
      themeObject.id === "neon" ? 18 : 4,

    shadowOffset: { width: 0, height: 0 },

    elevation:
      themeObject.id === "neon" ? 12 : 2,
  }}
>
  <Text
    style={{
      fontFamily: themeObject.spine.fontFamily,
      fontWeight: "900",
      fontSize: 16,

      color:
        themeObject.id === "neon" ? NEON_MAGENTA : "#FFFFFF",

      // ✅ extra pop on neon
      textShadowColor: "#000",
      textShadowOffset: { width: 1, height: 1 },
      textShadowRadius: 2,
    }}
  >
    + Add Book
  </Text>
</Pressable>
</View>
      {/* THEME MODAL */}
      {themeModal && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.6)",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
        <View
  style={{
    width: "90%",
    borderRadius: 18,
    padding: 22,

    // ✅ Correct background logic
    backgroundColor:
      themeObject.background.type === "image"
        ? "rgba(20,20,20,0.95)"
        : themeObject.background.value,

    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,

    borderWidth: themeObject.id === "neon" ? 1.5 : 0,
    borderColor:
      themeObject.id === "neon"
        ? themeObject.buttons.borderColor
        : undefined,
  }}
>
<Text
  style={{
    fontFamily: themeObject.spine.fontFamily,
    fontSize: 18,
    marginBottom: 20,
    color: themeObject.headerTextColor,
  }}
>
  Choose Theme
</Text>

            {(["free", "luxury", "neon"] as AppThemeKey[]).map((t) => {
              const active = theme === t;
              const locked = plan === "free" && t !== "free";
              return (
                <Pressable
                  key={t}
                  onPress={() => pickTheme(t)}
                  style={{
                    paddingVertical: 12,
                    borderBottomWidth: 1,
                    borderColor: "#EEE",
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                 <Text
  style={{
    fontFamily: themeObject.spine.fontFamily,
    fontSize: 16,
    fontWeight: theme === t ? "900" : "500",
color: themeObject.headerTextColor,
  }}
>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>

                  {locked && (
                    <Text style={{ color: "#C7A252", fontWeight: "800" }}>PRO</Text>
                  )}
                </Pressable>
              );
            })}

            <Pressable onPress={() => setThemeModal(false)} style={{ marginTop: 15 }}>
              <Text
  style={{
    textAlign: "center",
    marginTop: 10,
    color:
      theme === "neon"
        ? "#00F5FF"
        : "#555",
  }}
>Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* UPGRADE MODAL */}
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
    borderRadius: 16,
    padding: 20,

    backgroundColor:
  themeObject.background.type === "image"
    ? "rgba(20,20,20,0.95)"
    : themeObject.background.value,

    borderWidth: theme === "neon" ? 1.5 : 0,
    borderColor: theme === "neon" ? "#00F5FF" : undefined,
  }}
>
           <Text
  style={{
    fontFamily: themeObject.spine.fontFamily,
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 15,
color: themeObject.headerTextColor,
  }}
>
              {upgradeModal === "themes"
                ? "Unlock Premium Themes"
                : "Want more collections?"}
            </Text>

           <Text
  style={{
    fontFamily: themeObject.spine.fontFamily,
    marginBottom: 20,
    color: theme === "neon" ? "#FFFFFF" : "#333333",
  }}
>
              {upgradeModal === "themes"
                ? "Luxury is part of Bunko Pro."
                : "You’ve reached the Free preview limit. Upgrade to Bunko Pro for unlimited books and advanced customization."}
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
              <Text
  style={{
    textAlign: "center",
    marginTop: 10,
color: themeObject.headerTextColor,
  }}
>Not now</Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );

return (
  <View style={{ flex: 1 }}>
    {themeObject.id === "neon" ? (
      <View style={{ flex: 1, backgroundColor: themeObject.background.value }}>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: -150,
            left: -150,
            right: -150,
            bottom: -150,
            borderRadius: 300,
            shadowColor: themeObject.headerTextColor,
            shadowOpacity: 0.8,
            shadowRadius: 200,
            shadowOffset: { width: 0, height: 0 },
          }}
        />
        {content}
      </View>
    ) : themeObject.background.type === "image" ? (
      <ImageBackground
        source={themeObject.background.value}
        resizeMode="cover"
        style={{ flex: 1 }}
      >
        {content}
      </ImageBackground>
    ) : (
      <View
        style={{
          flex: 1,
          backgroundColor: themeObject.background.value,
        }}
      >
        {content}
      </View>
    )}
  </View>
);
}