// utils/nodeMutations.ts
import { Node, Card } from "../types/models";

/**
 * Collect all descendant node IDs (recursive)
 */
export function collectNodeSubtree(
  nodes: Node[],
  rootId: string
): string[] {
  const result: string[] = [];
  const stack = [rootId];

  while (stack.length) {
    const current = stack.pop()!;
    result.push(current);

    nodes
      .filter(n => n.parentNodeId === current)
      .forEach(child => stack.push(child.id));
  }

  return result;
}

/**
 * Delete nodes + cards outright
 */
export function deleteNodesAndCards(
  nodes: Node[],
  cards: Card[],
  nodeIds: string[]
) {
  return {
    nodes: nodes.filter(n => !nodeIds.includes(n.id)),
    cards: cards.filter(c => !nodeIds.includes(c.nodeId)),
  };
}

/**
 * Merge cards into a target node
 */
export function mergeCardsIntoNode(
  cards: Card[],
  sourceNodeIds: string[],
  targetNodeId: string
): Card[] {
  return cards.map(card =>
    sourceNodeIds.includes(card.nodeId)
      ? { ...card, nodeId: targetNodeId }
      : card
  );
}
