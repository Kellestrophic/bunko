// utils/cardMutations.ts
import { Card, Node } from "../types/models";

/**
 * Rename a card
 */
export function renameCard(
  cards: Card[],
  cardId: string,
  newTitle: string
): Card[] {
  return cards.map(c =>
    c.id === cardId ? { ...c, title: newTitle } : c
  );
}

/**
 * Delete a card
 */
export function deleteCard(
  cards: Card[],
  cardId: string
): Card[] {
  return cards.filter(c => c.id !== cardId);
}

/**
 * Move a card by FOLDER NAME (SAFE)
 * This prevents orphaned cards
 */
export function moveCardByFolderName(
  cards: Card[],
  nodes: Node[],
  cardId: string,
  folderName: string
): Card[] {
  const targetNode = nodes.find(
    n => n.title.toLowerCase() === folderName.toLowerCase()
  );

  if (!targetNode) {
    alert(`Folder "${folderName}" not found`);
    return cards;
  }

  return cards.map(c =>
    c.id === cardId ? { ...c, nodeId: targetNode.id } : c
  );
}
