// utils/exportCollection.ts

import { Card, Node } from "../types/models";

/**
 * ===============================
 * EXPORT_SCHEMA_V1
 * Stable, self-describing export format
 * Includes collection metadata + wear (openCount)
 * ===============================
 */

export type ExportedCollectionV1 = {
  format: "collector.collection";
  version: 1;
  meta: {
    exportedAt: string;
  };
  collection: {
    id: string;
    title: string;
    description: string;
    backgroundColor?: string;
    outlineColor?: string;
    titleColor?: string;
    accentColor?: string;
    genre?: string;
    openCount?: number; // ✅ PATINA INCLUDED
  };
  nodes: Node[];
  cards: Card[];
};

/**
 * ===============================
 * EXPORT
 * ===============================
 */

export function exportCollection(
  collection: {
    id: string;
    title: string;
    description: string;
    backgroundColor?: string;
    outlineColor?: string;
    titleColor?: string;
    accentColor?: string;
    genre?: string;
    openCount?: number;
  },
  nodes: Node[],
  cards: Card[]
): string {
  const payload: ExportedCollectionV1 = {
    format: "collector.collection",
    version: 1,
    meta: {
      exportedAt: new Date().toISOString(),
    },
    collection: {
      id: collection.id,
      title: collection.title,
      description: collection.description,
      backgroundColor: collection.backgroundColor,
      outlineColor: collection.outlineColor,
      titleColor: collection.titleColor,
      accentColor: collection.accentColor,
      genre: collection.genre,
      openCount: collection.openCount ?? 0, // ✅ wear saved
    },
    nodes,
    cards,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * ===============================
 * IMPORT
 * ===============================
 */

export function importCollection(
  json: string
): {
  collection: ExportedCollectionV1["collection"];
  nodes: Node[];
  cards: Card[];
} {
  const parsed = JSON.parse(json);

  if (
    parsed.format !== "collector.collection" ||
    parsed.version !== 1 ||
    !parsed.collection ||
    !Array.isArray(parsed.nodes) ||
    !Array.isArray(parsed.cards)
  ) {
    throw new Error("Invalid collection export format");
  }

  return {
    collection: parsed.collection,
    nodes: parsed.nodes,
    cards: parsed.cards,
  };
}