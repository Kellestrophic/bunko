// utils/cardStatus.ts
import { Card, Field, LinkSegment, TextSegment } from "../types/models";

function getPlainText(
  value: string | Array<TextSegment | LinkSegment>
): string {
  if (typeof value === "string") return value;
  return value
    .map(seg => (seg.type === "text" ? seg.value : seg.text))
    .join("");
}

/**
 * A card is VERIFIED if it has:
 * - at least one text field with non-empty text
 *   OR
 * - at least one source
 */
export function isCardVerified(card: Card): boolean {
  const hasFilledField = card.fields.some((f: Field) => {
    if (f.type !== "text") return false;

    return f.blocks.some((block) => {
      if (typeof block.value === "string") {
        return block.value.trim().length > 0;
      }

      return block.value
        .map(seg => seg.type === "text" ? seg.value : seg.text)
        .join("")
        .trim().length > 0;
    });
  });

  const hasSources = (card.sources ?? []).length > 0;

  return hasFilledField || hasSources;
} 
