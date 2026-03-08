// app/edit-page.tsx

import { setSyncStatus } from "@/utils/syncState";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, SafeAreaView, Text, View } from "react-native";
import CardEditor from "../components/CardEditor";
import { Card } from "../types/models";
import { uploadPageImageToSupabase } from "../utils/imageUpload";
import { supabase } from "../utils/supabase";
/* =========================
   DATABASE ROW TYPE
========================= */

type CardRow = {
  id: string;
  node_id: string;
  title: string;
  fields: any;
  sources: any;
  image: string | null;
  theme: any;
};

/* =========================
   COMPONENT
========================= */

export default function EditPageScreen() {
  const params = useLocalSearchParams<{
    collectionId?: string;
    cardId?: string;
  }>();

  const collectionId =
    typeof params.collectionId === "string" ? params.collectionId : "";

  const cardId = typeof params.cardId === "string" ? params.cardId : "";

  const isValidRoute = useMemo(
    () => collectionId.length > 0 && cardId.length > 0,
    [collectionId, cardId]
  );

  const [card, setCard] = useState<Card | null>(null);
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  /* =========================
     LOAD
  ========================= */

  useEffect(() => {
    if (!isValidRoute) return;

    let alive = true;

    (async () => {
      setIsLoading(true);

      // Load all cards (for link suggestions)
      const { data: cardsData, error } = await supabase
        .from("cards")
        .select("*")
        .order("created_at", { ascending: true });

      if (!alive) return;

      if (error) {
        console.log("LOAD CARDS ERROR:", error);
        setIsLoading(false);
        return;
      }

      const formattedCards: Card[] = (cardsData ?? []).map((row: CardRow) => ({
        id: row.id,
        nodeId: row.node_id,
        title: row.title,
        fields: row.fields ?? [],
        sources: row.sources ?? [],
        image: row.image ?? undefined,
        theme: row.theme ?? undefined,
      }));

      setAllCards(formattedCards);

      const found = formattedCards.find(c => c.id === cardId) ?? null;
      setCard(found);

      setIsLoading(false);
    })();

    return () => {
      alive = false;
    };
  }, [cardId, isValidRoute]);

  /* =========================
     SAVE / UPDATE
  ========================= */

async function handleUpdate(updated: Card) {
  setSyncStatus("syncing");

  const { error } = await supabase
    .from("cards")
    .update({
      title: updated.title,
      fields: updated.fields ?? [],
      sources: updated.sources ?? [],
      image: updated.image ?? null,
   theme: null,
    })
    .eq("id", updated.id);

  if (error) {
    console.log("UPDATE CARD ERROR:", error);
    setSyncStatus("error");
    Alert.alert("Save failed", error.message);
    return;
  }

  setCard(updated);
  setAllCards(prev =>
    prev.map(c => (c.id === updated.id ? updated : c))
  );

  setSyncStatus("success");

  setTimeout(() => {
    setSyncStatus("idle");
  }, 1500);
}

  /* =========================
     DELETE PAGE
  ========================= */

  function confirmDelete() {
    Alert.alert("Delete Page?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: deletePage },
    ]);
  }

  async function deletePage() {
    if (!cardId) return;

    const { error } = await supabase.from("cards").delete().eq("id", cardId);

    if (error) {
      console.log("DELETE CARD ERROR:", error);
      Alert.alert("Delete failed", error.message);
      return;
    }

    // After deleting, go back to the collection screen (no editor buttons here anymore)
    router.replace({
      pathname: "/collection/[id]",
      params: { id: collectionId },
    });
  }

/* =========================
   IMAGE HANDLING
========================= */

async function pickImage() {
  if (!card) return;

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Permission required",
      "Please allow photo access to upload an image."
    );
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.85,
    allowsEditing: true,
  });

  if (result.canceled) return;

  const localUri = result.assets?.[0]?.uri;
  if (!localUri) return;

  try {
    setSyncStatus("syncing");

    const publicUrl = await uploadPageImageToSupabase({
      localUri,
      cardId: card.id,
      collectionId,
    });

    await handleUpdate({ ...card, image: publicUrl });

    setSyncStatus("success");

    setTimeout(() => {
      setSyncStatus("idle");
    }, 1500);

  } catch (e: any) {
    console.log("IMAGE UPLOAD ERROR:", e);
    setSyncStatus("error");
    Alert.alert("Upload failed", e?.message ?? "Unknown error");
  }
}

async function removeImage() {
  if (!card) return;

  setSyncStatus("syncing");

  await handleUpdate({ ...card, image: undefined });

  setSyncStatus("success");

  setTimeout(() => {
    setSyncStatus("idle");
  }, 1500);
}
  /* =========================
     ROUTE GUARDS
  ========================= */

  if (!isValidRoute) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Invalid page link</Text>
      </SafeAreaView>
    );
  }

  if (isLoading || !card) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>{isLoading ? "Loading…" : "Page not found"}</Text>

        {!isLoading && (
          <Pressable
            onPress={() => router.back()}
            style={{
              marginTop: 12,
              paddingVertical: 12,
              paddingHorizontal: 18,
              backgroundColor: "#1E293B",
              borderRadius: 12,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "900" }}>Back</Text>
          </Pressable>
        )}
      </SafeAreaView>
    );
  }

  /* =========================
     RENDER
  ========================= */

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>


        {/* CARD EDITOR */}
<CardEditor
  card={card}
  allCards={allCards}
  onUpdate={handleUpdate}
  onClose={() => router.back()}
  onDelete={async (id) => {
    const { error } = await supabase
      .from("cards")
      .delete()
      .eq("id", id);

    if (error) {
      console.log("DELETE CARD ERROR:", error);
      Alert.alert("Delete failed", error.message);
      return;
    }

    router.replace({
      pathname: "/collection/[id]",
      params: { id: collectionId },
    });
  }}
  onPickImage={pickImage}
  onRemoveImage={removeImage}
/>

        {/* NOTE:
           We removed the bottom buttons from edit-page.
           Save/Cancel/Delete should live inside CardEditor now.
           If you want Delete to actually delete, we can add an `onDelete` prop
           and call `confirmDelete` from CardEditor.
        */}
      </View>
    </SafeAreaView>
  );
}