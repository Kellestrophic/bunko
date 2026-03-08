// utils/validateCollection.ts
import { Card } from "../types/models";

export type ValidationIssue = {
  cardId: string;
  reason: string;
};

/**
 * Sharing validation rule (V1):
 * A card is invalid ONLY if it has:
 * - no filled fields
 * - AND no sources
 */
export function validateCardsForSharing(
  cards: Card[]
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const card of cards) {
    const hasFilledField = card.fields.some(
      f => f.value.trim().length > 0
    );
    const hasSources = card.sources.length > 0;

    if (!hasFilledField && !hasSources) {
      issues.push({
        cardId: card.id,
        reason:
          "Card must have at least one filled field or one source",
      });
    }
  }

  return issues;
}
