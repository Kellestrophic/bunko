// app/page.tsx

import { getTheme } from "@/themes/themeRegistry";
import { AppThemeKey } from "@/themes/themeTypes";
import { uploadPageImageToSupabase } from "@/utils/imageUpload";
import { getProStatusFast } from "@/utils/proStatus";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card, LinkSegment, TextSegment } from "../types/models";
import { supabase } from "../utils/supabase";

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

export default function PageScreen() {

const [appThemeKey, setAppThemeKey] = useState<AppThemeKey>("free");

useFocusEffect(
  useCallback(() => {
    let alive = true;

    (async () => {
      const saved = await AsyncStorage.getItem("library:theme");
      if (saved && alive) {
        setAppThemeKey(saved as AppThemeKey);
      }
    })();

    return () => {
      alive = false;
    };
  }, [])
);

const appTheme = getTheme(appThemeKey);

  const params = useLocalSearchParams<{
    collectionId?: string;
    cardId?: string;
  }>();

  const collectionId =
    typeof params.collectionId === "string" ? params.collectionId : "";
  const cardId = typeof params.cardId === "string" ? params.cardId : "";

  const isValidRoute = collectionId.length > 0 && cardId.length > 0;

  const [page, setPage] = useState<Card | null>(null);
  const [collectionTheme, setCollectionTheme] = useState<any>(null);
  const [chapterTheme, setChapterTheme] = useState<any>(null);
  const [plan, setPlan] = useState<"free" | "pro">("free");

  const reload = useCallback(async () => {
    if (!isValidRoute) return;

    const { data: card, error: cardErr } = await supabase
      .from("cards")
      .select("*")
      .eq("id", cardId)
      .single();

    if (cardErr || !card) {
      if (router.canGoBack()) router.back();
      else
        router.replace({
          pathname: "/collection/[id]",
          params: { id: collectionId },
        });
      return;
    }

    const { data: col } = await supabase
      .from("collections")
      .select("*")
      .eq("id", collectionId)
      .single();

    const { data: chapter } = await supabase
      .from("nodes")
      .select("*")
      .eq("id", card.node_id)
      .single();

    setPage({
      id: card.id,
      title: card.title,
      nodeId: card.node_id,
      fields:
  (card.fields ?? []).map((f: any) => ({
    ...f,
    blocks:
      f.blocks ??
      [
        {
          id: "legacy",
          type: "paragraph",
          value: f.value ?? "",
        },
      ],
  })),
      sources: card.sources ?? [],
      theme: card.theme ?? undefined,
      image: card.image ?? undefined,
    });

    setCollectionTheme(col ?? null);

   setChapterTheme(
  chapter?.theme
    ? {
        backgroundColor:
          chapter.theme.backgroundColor ?? (chapter.theme as any).background_color,
        outlineColor:
          chapter.theme.outlineColor ?? (chapter.theme as any).outline_color,
        titleColor:
          chapter.theme.titleColor ?? (chapter.theme as any).title_color,
      }
    : null
);
  }, [collectionId, cardId, isValidRoute]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (!alive) return;
        await reload();
      })();
      return () => {
        alive = false;
      };
    }, [reload])
  );

useFocusEffect(
  useCallback(() => {
    let alive = true;
    (async () => {
      const pro = await getProStatusFast();
      if (alive) setPlan(pro ? "pro" : "free");
    })();
    return () => {
      alive = false;
    };
  }, [])
);

if (!isValidRoute) {
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor:
          appTheme.background.type === "image"
            ? "#111111"
            : appTheme.background.value,
      }}
    >
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: appTheme.headerTextColor }}>
          Invalid page link
        </Text>
      </View>
    </SafeAreaView>
  );
}

if (!page) {
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor:
          appTheme.background.type === "image"
            ? "#111111"
            : appTheme.background.value,
      }}
    >
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: appTheme.headerTextColor }}>
          Loading page…
        </Text>
      </View>
    </SafeAreaView>
  );
}


const pageTheme: any = page.theme
  ? {
      backgroundColor:
        page.theme.backgroundColor ?? (page.theme as any).background_color,
      outlineColor:
        page.theme.outlineColor ?? (page.theme as any).outline_color,
      titleColor:
        page.theme.titleColor ?? (page.theme as any).title_color,
    }
  : null;
const backgroundColor =
  pageTheme?.backgroundColor ??
  (appTheme.id === "luxury" ? chapterTheme?.backgroundColor : undefined) ??
  collectionTheme?.background_color ??
  (appTheme.id === "neon"
    ? "#0A0F1E"
    : appTheme.background.type === "color"
    ? appTheme.background.value
    : "#FFFFFF");

const outlineColor =
  pageTheme?.outlineColor ??
  (appTheme.id === "luxury" ? chapterTheme?.outlineColor : undefined) ??
  collectionTheme?.outline_color ??
  "#CCCCCC";

const uiText = appTheme.headerTextColor;

const textColor =
  appTheme.id === "neon"
    ? "#00E5FF"
    : appTheme.id === "luxury"
    ? "#E8D9A8"
    : uiText;

const titleColor =
  pageTheme?.titleColor ??
  chapterTheme?.titleColor ??
  collectionTheme?.title_color ??
  appTheme.headerTextColor;

function renderTextValue(
  raw: string | Array<TextSegment | LinkSegment>
): React.ReactNode {

  if (typeof raw === "string") {
    return (
     <Text
  style={{
    color: textColor,
    lineHeight: 22,

    textShadowColor: "#000",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,

    fontFamily: appTheme.body?.fontFamily,
  }}
>
        {raw}
      </Text>
    );
  }

  return (
<Text
  style={{
    color: textColor,
    lineHeight: 22,

    textShadowColor: "#000",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,

    fontFamily: appTheme.body?.fontFamily,
  }}
>
      {raw.map((seg, i) => {
        if (seg.type === "text") return <Text
  key={i}
  style={{
    fontWeight: seg.bold ? "800" : "400",
    fontStyle: seg.italic ? "italic" : "normal",
    textDecorationLine: seg.underline ? "underline" : "none",

    fontSize:
      seg.size === "lg"
        ? 20
        : seg.size === "sm"
        ? 14
        : 16,
  }}
>
  {seg.value}
</Text>

        if (seg.type === "link") {
          return (
            <Text
              key={i}
              style={{
                color: outlineColor,
                textDecorationLine: "underline",
                fontWeight: "700",
              }}
              onPress={() =>
                router.push({
                  pathname: "/page",
                  params: { collectionId, cardId: seg.cardId },
                })
              }
            >
              {seg.text}
            </Text>
          );
        }

        return null;
      })}
    </Text>
  );
}

async function handleImageUpload() {

  if (plan === "free") {
    router.push("/upgrade");
    return;
  }

  const permission =
    await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    Alert.alert("Permission required", "Allow access to photos.");
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.7,
  });

  if (result.canceled) return;

  const localUri = result.assets[0].uri;

  try {

    const imageUrl = await uploadPageImageToSupabase({
      localUri,
      cardId,
      collectionId,
    });

    await supabase
      .from("cards")
      .update({ image: imageUrl })
      .eq("id", cardId);

    setPage(prev =>
      prev ? { ...prev, image: imageUrl } : prev
    );

  } catch (err: any) {
    Alert.alert("Upload failed", err.message);
  }

}

return (

<SafeAreaView
  style={{
    flex: 1,
    backgroundColor:
  appTheme.safeAreaColor ??
  (appTheme.background.type === "color"
    ? appTheme.background.value
    : "#111111")
  }}
>

<View
  style={{
    flex: 1,
    margin: 16,
    borderRadius: 28,

shadowColor:
  appTheme.id === "luxury"
    ? "#F6E2A5"
    : appTheme.id === "neon"
    ? outlineColor
    : "#000",

shadowOpacity:
  appTheme.id === "luxury"
    ? 0.55
    : appTheme.id === "neon"
    ? 1
    : 0.25,

shadowRadius:
  appTheme.id === "luxury"
    ? 40
    : appTheme.id === "neon"
    ? 28
    : 12,

shadowOffset: { width: 0, height: 0 },

elevation: appTheme.id === "luxury" ? 20 : 12,
  }}
>

<View
  style={{
    flex: 1,
    borderRadius: 28,
 backgroundColor: backgroundColor,

    borderWidth: appTheme.id === "neon" ? 0 : 3,
borderColor:
  appTheme.id === "luxury"
    ? "#C9A86A"
    : appTheme.id === "neon"
    ? undefined
    : outlineColor + "CC",

    shadowColor:
      appTheme.id === "neon"
        ? outlineColor
        : "#000",

    shadowOpacity:
      appTheme.id === "neon"
        ? 1
        : 0.25,

    shadowRadius:
      appTheme.id === "neon"
        ? 22
        : 12,

    shadowOffset: { width: 0, height: 8 },
    elevation: appTheme.id === "neon" ? 18 : 8,

    overflow: "hidden",
  }}
>

<ScrollView contentContainerStyle={{ padding: 20 }}>

<View
  style={{
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  }}
>

<Pressable
  onPress={() => {
    if (router.canGoBack()) router.back();
    else {
      router.replace({
        pathname: "/collection/[id]",
        params: { id: collectionId },
      });
    }
  }}
>
<Text
  style={{
    color: textColor,
    textShadowColor: "#000",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,

    fontFamily:
      appTheme.header?.fontFamily ??
      appTheme.spine.fontFamily,
    fontWeight: "900",
    fontSize: 16,
  }}
>
← Back
</Text>
</Pressable>

<Pressable
  onPress={() =>
    router.push({
      pathname: "/edit-page",
      params: { collectionId, cardId },
    })
  }
>
<Text
  style={{
    color: textColor,
    textShadowColor: "#000",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,

    fontFamily:
      appTheme.header?.fontFamily ??
      appTheme.spine.fontFamily,
    fontWeight: "900",
    fontSize: 16,
  }}
>
Edit
</Text>
</Pressable>

</View>

<Text
  style={{
    fontSize: 26,
    fontFamily:
      appTheme.header?.fontFamily ??
      appTheme.spine.fontFamily,
    fontWeight: "900",
    marginBottom: 16,
    color: textColor,

    textShadowColor: "#000",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 0,
  }}
>
{page.title}
</Text>

{page.image && (
  <Image
    source={{ uri: page.image }}
    style={{
      width: "100%",
      height: 220,
      borderRadius: 16,
      marginBottom: 20,
    }}
    resizeMode="contain"
  />
)}

{page.fields
  ?.filter((field) => {
    if (field.type !== "text") return false;
    return field.blocks && field.blocks.length > 0;
  })
  .map((field) => {

  if (field.type !== "text") return null;

  const blocks = field.blocks ?? [];

  return (
    <View key={field.id} style={{ marginBottom: 16 }}>

{page.fields.length > 1 && (
  <Text
    style={{
      fontSize: 15,
      fontWeight: "700",
      opacity: 0.75,
      marginBottom: 4,
          color: textColor,
          textShadowColor: "#000",
          textShadowOffset: { width: 1, height: 1 },
          textShadowRadius: 2,
        }}
      >
      {field.label}
  </Text>
)}

      <View style={{ marginTop: 4 }}>

        {blocks.map((block: any) => {

if (block.type === "heading") {

  const raw = block.value;

  if (typeof raw === "string") {
    return (
      <Text
        key={block.id}
        style={{
          fontSize: 22,
          fontWeight: "900",
          color: textColor,
          marginTop: 16,
          marginBottom: 8,

          textShadowColor: "#000",
          textShadowOffset: { width: 1, height: 1 },
          textShadowRadius: 2,

          fontFamily:
            appTheme.header?.fontFamily ??
            appTheme.spine.fontFamily,
        }}
      >
        {raw}
      </Text>
    );
  }

  return (
    <Text
      key={block.id}
      style={{
        fontSize: 22,
        fontWeight: "900",
        color: textColor,
        marginTop: 16,
        marginBottom: 8,

        textShadowColor: "#000",
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 2,

        fontFamily:
          appTheme.header?.fontFamily ??
          appTheme.spine.fontFamily,
      }}
    >
      {raw.map((seg: TextSegment | LinkSegment, i: number) => {

        if (seg.type === "text") {
          return <Text key={i}>{seg.value}</Text>;
        }

        if (seg.type === "link") {
          return (
            <Text
              key={i}
              style={{
                color: outlineColor,
                textDecorationLine: "underline",
                fontWeight: "700",
              }}
              onPress={() =>
                router.push({
                  pathname: "/page",
                  params: { collectionId, cardId: seg.cardId },
                })
              }
            >
              {seg.text}
            </Text>
          );
        }

        return null;

      })}
    </Text>
  );
}

          if (block.type === "bullet") {
            return (
              <View
                key={block.id}
                style={{ flexDirection: "row", marginTop: 4 }}
              >
                <Text style={{ marginRight: 6, color: textColor }}>•</Text>
                <View style={{ flex: 1 }}>
                  {renderTextValue(block.value)}
                </View>
              </View>
            );
          }

          return (
            <View key={block.id} style={{ marginTop: 4 }}>
              {renderTextValue(block.value)}
            </View>
          );

        })}

      </View>
    </View>
  );
})}

</ScrollView>
</View>
</View>
</SafeAreaView>
);
}