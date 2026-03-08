// types/models.ts

export type BackgroundSpec = {
  type: "color" | "image";
  value: string;
};

export type Collection = {
  id: string;
  title: string;
  description: string;
  tags: string[];
  visibility: "private" | "shared" | "public";

  // Collection Styling
  backgroundColor?: string;
  outlineColor?: string;
  titleColor?: string;
  accentColor?: string;
  genre?: string;
  openCount?: number;

  themeStyle?: string; // ✅ ADD THIS
};

/* =============================
   UPDATED THEME SYSTEM
============================= */

export type ThemeOverride = {
  backgroundColor?: string;
  outlineColor?: string;

  titleColor?: string;        // Page title
  textColor?: string;         // General fallback
  fieldHeaderColor?: string;  // Field label
  fieldTextColor?: string;    // Field body
};

/* =============================
   NODE (Chapter)
============================= */

export type Node = {
  id: string;
  collectionId: string;
  parentNodeId: string | null;
  title: string;

  theme?: ThemeOverride; // Chapter button theme only
};

/* =============================
   TEXT SUPPORT
============================= */

export type TextSegment = {
  type: "text";
  value: string;

  bold?: boolean;
  italic?: boolean;
  underline?: boolean;

  size?: "sm" | "md" | "lg";
};

export type LinkSegment = {
  type: "link";
  text: string;
  cardId: string;
};

export type TextFieldValue =
  | string
  | Array<TextSegment | LinkSegment>;

export type TextBlock = {
  id: string;
  type: "paragraph" | "heading" | "bullet";
  value: TextFieldValue;
};

export type TextField = {
  id: string;
  type: "text";
  label: string;
  blocks: TextBlock[];
};

export type LinkField = {
  id: string;
  type: "link";
  label: string;
  cardId: string;
};

export type Field = TextField | LinkField;

export type Source = {
  id: string;
  type: "url" | "book" | "video" | "note";
  text: string;
};

/* =============================
   CARD
============================= */

export type Card = {
  id: string;
  title: string;
  nodeId: string;
  fields: Field[];
  sources: Source[];
  theme?: ThemeOverride;
  image?: string; // 👈 ADD THIS
  themeStyle?: string;
};

