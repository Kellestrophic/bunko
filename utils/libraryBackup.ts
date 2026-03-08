import { supabase } from "@/utils/supabase";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

/* =====================================================
   EXPORT
===================================================== */
export async function exportLibraryJson() {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!userData.user) throw new Error("Not logged in.");

  const userId = userData.user.id;

  const { data: collections, error: colErr } = await supabase
    .from("collections")
    .select("*")
    .eq("user_id", userId);

  if (colErr) throw new Error(colErr.message);

  const collectionIds: string[] = (collections ?? []).map((c: any) => c.id);

  let nodes: any[] = [];
  let cards: any[] = [];

  if (collectionIds.length > 0) {
    const { data: nodeData } = await supabase
      .from("nodes")
      .select("*")
      .in("collection_id", collectionIds);

    nodes = nodeData ?? [];

    const { data: cardData } = await supabase
      .from("cards")
      .select("*")
      .in("collection_id", collectionIds);

    cards = cardData ?? [];
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    collections: collections ?? [],
    nodes,
    cards,
  };

  const json = JSON.stringify(payload, null, 2);

  const fileName = `bunko-export-${Date.now()}.json`;
  const fileUri = FileSystem.documentDirectory + fileName;

  await FileSystem.writeAsStringAsync(fileUri, json, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri);
    return { shared: true };
  }

  return { shared: false, fileUri };
}

/* =====================================================
   IMPORT (SMART MERGE)
===================================================== */
export async function importLibraryJson(mode: "overwrite" | "merge") {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!userData.user) throw new Error("Not logged in.");

  const userId = userData.user.id;

  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
  });

  if (result.canceled) return;

  const file = result.assets[0];
  const content = await fetch(file.uri).then(r => r.text());
  const parsed = JSON.parse(content);

  if (!parsed.collections) {
    throw new Error("Invalid backup file.");
  }

  /* =====================================================
     OVERWRITE MODE
  ===================================================== */
  if (mode === "overwrite") {
    const { data: existing } = await supabase
      .from("collections")
      .select("id")
      .eq("user_id", userId);

    const existingIds = (existing ?? []).map(c => c.id);

    if (existingIds.length > 0) {
      await supabase.from("cards").delete().in("collection_id", existingIds);
      await supabase.from("nodes").delete().in("collection_id", existingIds);
    }

    await supabase.from("collections").delete().eq("user_id", userId);
  }

  /* =====================================================
     BUILD EXISTING COLLECTION MAP (PREVENT DUPES)
  ===================================================== */
  const { data: existingCollections } = await supabase
    .from("collections")
    .select("id, title")
    .eq("user_id", userId);

  const collectionMap = new Map(
    (existingCollections ?? []).map(c => [
      c.title.trim().toLowerCase(),
      c.id,
    ])
  );

  /* =====================================================
     MERGE LOOP
  ===================================================== */
  for (const col of parsed.collections) {
    const normalizedTitle = col.title.trim().toLowerCase();

    let collectionId: string;

    if (collectionMap.has(normalizedTitle)) {
      collectionId = collectionMap.get(normalizedTitle)!;
    } else {
      const { id: _, ...cleanCol } = col;

      const { data: newCol, error } = await supabase
        .from("collections")
        .insert([{ ...cleanCol, user_id: userId }])
        .select()
        .single();

      if (error) throw new Error(error.message);

      collectionId = newCol.id;
      collectionMap.set(normalizedTitle, collectionId);
    }

    /* =====================================================
       NODE MERGE
    ===================================================== */
    const { data: existingNodes } = await supabase
      .from("nodes")
      .select("id, title")
      .eq("collection_id", collectionId);

    const nodeMap = new Map(
      (existingNodes ?? []).map(n => [
        n.title.trim().toLowerCase(),
        n.id,
      ])
    );

    const relatedNodes = parsed.nodes.filter(
      (n: any) => n.collection_id === col.id
    );

    for (const node of relatedNodes) {
      const normalizedNodeTitle = node.title.trim().toLowerCase();

      if (!nodeMap.has(normalizedNodeTitle)) {
        const { id: _, ...cleanNode } = node;

        const { data: newNode } = await supabase
          .from("nodes")
          .insert([{ ...cleanNode, collection_id: collectionId }])
          .select()
          .single();

        nodeMap.set(normalizedNodeTitle, newNode.id);
      }
    }

    /* =====================================================
       CARD MERGE
    ===================================================== */
    const { data: existingCards } = await supabase
      .from("cards")
      .select("id, title")
      .eq("collection_id", collectionId);

    const cardMap = new Map(
      (existingCards ?? []).map(c => [
        c.title.trim().toLowerCase(),
        c.id,
      ])
    );

    const relatedCards = parsed.cards.filter(
      (c: any) => c.collection_id === col.id
    );

    for (const card of relatedCards) {
      const normalizedCardTitle = card.title.trim().toLowerCase();

      if (!cardMap.has(normalizedCardTitle)) {
        const { id: _, ...cleanCard } = card;

        await supabase.from("cards").insert([
          { ...cleanCard, collection_id: collectionId },
        ]);
      }
    }
  }

  return true;
}