// utils/visibilityRules.ts
import { Card, Collection, Node } from "../types/models";
import { isCardVerified } from "./cardStatus";
import { validateCardsForSharing } from "./validateCollection";

export type VisibilityFailure = {
  reason: string;
};

/**
 * Can the collection be shared?
 */
export function canShareCollection(
  collection: Collection,
  nodes: Node[],
  cards: Card[]
): VisibilityFailure | null {
  if (collection.visibility === "private") {
    return { reason: "Private collections cannot be shared." };
  }

  const validationIssues = validateCardsForSharing(cards);
  if (validationIssues.length > 0) {
    return {
      reason: "Collection contains invalid cards.",
    };
  }

  if (collection.visibility === "public") {
    const hasRootNode = nodes.some(
      n => n.parentNodeId === null
    );
    if (!hasRootNode) {
      return {
        reason: "Public collections must have at least one root folder.",
      };
    }

    const hasVerifiedCard = cards.some(isCardVerified);
    if (!hasVerifiedCard) {
      return {
        reason: "Public collections must contain at least one verified card.",
      };
    }
  }

  return null;
}

/**
 * Export rules mirror share rules (V1)
 */
export function canExportCollection(
  collection: Collection,
  nodes: Node[],
  cards: Card[]
): VisibilityFailure | null {
  return canShareCollection(collection, nodes, cards);
}
