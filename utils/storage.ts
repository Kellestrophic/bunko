import AsyncStorage from "@react-native-async-storage/async-storage";
import { Card, Collection, Node } from "../types/models";

const PREFIX = "collection:";
const COLLECTION_INDEX_KEY = "collection:index";

// 🔥 NEW — Draft prefix
const DRAFT_PREFIX = "draft:card:";

export type StoredCollection = {
  collection: Collection;
  nodes: Node[];
  cards: Card[];
};

export async function loadCollection(id: string): Promise<StoredCollection | null> {
  const key = PREFIX + id;
  const raw = await AsyncStorage.getItem(key);

  if (!raw) {
    console.warn("⚠️ Collection missing from storage", id);
    return null;
  }

  try {
    const parsed = JSON.parse(raw);

    // 🔥 HANDLE CORRUPTED STRUCTURE
    if (!parsed.collection) {
      console.warn("⚠️ Normalizing malformed collection structure");

      return {
        collection: parsed as Collection,
        nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
        cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      };
    }

    return {
      collection: parsed.collection,
      nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
    };
  } catch (err) {
    console.error("❌ Failed to parse collection", id, err);
    return null;
  }
}

async function syncCollectionIntoIndex(updated: Collection) {
  const raw = await AsyncStorage.getItem(COLLECTION_INDEX_KEY);
  const parsed: Collection[] = raw ? JSON.parse(raw) : [];

  const next = parsed.some(c => c.id === updated.id)
    ? parsed.map(c => (c.id === updated.id ? updated : c))
    : [...parsed, updated];

  await AsyncStorage.setItem(COLLECTION_INDEX_KEY, JSON.stringify(next));
}

export async function saveCollection(id: string, data: StoredCollection) {
  const key = PREFIX + id;

  const payload = {
    collection: data.collection,
    nodes: data.nodes ?? [],
    cards: data.cards ?? [],
  };

  await AsyncStorage.setItem(key, JSON.stringify(payload));

  // ✅ THIS FIXES HOME NOT UPDATING
  await syncCollectionIntoIndex(data.collection);
}

/* =====================================================
   🛡️ DRAFT SAFETY SYSTEM
   ===================================================== */

export async function saveCardDraft(cardId: string, draft: any) {
  try {
    await AsyncStorage.setItem(
      DRAFT_PREFIX + cardId,
      JSON.stringify(draft)
    );
  } catch (err) {
    console.error("❌ Failed to save draft", cardId, err);
  }
}

export async function loadCardDraft(cardId: string) {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_PREFIX + cardId);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error("❌ Failed to load draft", cardId, err);
    return null;
  }
}

export async function clearCardDraft(cardId: string) {
  try {
    await AsyncStorage.removeItem(DRAFT_PREFIX + cardId);
  } catch (err) {
    console.error("❌ Failed to clear draft", cardId, err);
  }
}