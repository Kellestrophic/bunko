// components/CardEditor.tsx

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Card,
  Field,
  LinkSegment,
  TextBlock,
  TextField,
  TextFieldValue,
  TextSegment
} from "../types/models";
import { makeId } from "../utils/id";
import { clearCardDraft, loadCardDraft, saveCardDraft } from "../utils/storage";
import { undoManager } from "../utils/UndoManager";
import SourceEditor from "./SourceEditor";
type CardEditorProps = {
  card: Card;
  allCards: Card[];
  onUpdate: (card: Card) => void | Promise<void>;
  onClose: () => void;
  onDelete: (cardId: string) => void;

  onPickImage: () => void;
  onRemoveImage: () => void;
};

/* =========================
   INLINE LINK (STABLE) HELPERS
   - Editor shows links as [Title]
   - On blur/save: convert [Title] -> {type:"link", cardId}
========================= */

function normalizeWord(raw: string) {
  return raw.trim().toLowerCase();
}

function extractLastWord(text?: string) {
  if (!text || typeof text !== "string") return "";

  const m = text.match(/([A-Za-z0-9'-]+)$/);
  return m ? m[1] : "";
}

function fieldValueToStringWithBrackets(v: TextFieldValue): string {
  if (typeof v === "string") return v;
  return v
    .map((seg) => (seg.type === "link" ? `[${seg.text}]` : seg.value))
    .join("");
}

function replaceLastWordWithBracketString(
  original: string | undefined,
  word: string,
  linkTitle: string
) {
  if (!original || !word) return original ?? "";

  const idx = original.lastIndexOf(word);
  const before = original.slice(0, idx);
  const after = original.slice(idx + word.length);

  return `${before}[${linkTitle}] ${after ?? ""}`;
}

function parseBracketTextToSegments(
  text: string | undefined,
  allCards: Card[]
): Array<TextSegment | LinkSegment> {

  if (typeof text !== "string" || text.length === 0) return [];

  const regex = /\[([^\]]+)\]/g;

  const segments: Array<TextSegment | LinkSegment> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const before = text.slice(lastIndex, match.index);
    if (before) segments.push({ type: "text", value: before });

    const bracketText = (match?.[1] ?? "").trim();
    const target = allCards.find(
      (c) => c.title.trim().toLowerCase() === bracketText.toLowerCase()
    );

    if (target) {
      segments.push({ type: "link", text: target.title, cardId: target.id });
    } else {
      segments.push({ type: "text", value: match[0] });
    }

    lastIndex = regex.lastIndex;
  }

  const remaining = text.slice(lastIndex);
  if (remaining) segments.push({ type: "text", value: remaining });

  return segments;
}

/* =========================
   LEGACY -> BLOCKS NORMALIZER
   - If a TextField has `blocks`, keep them
   - Else convert old `value` into one paragraph block
========================= */

function normalizeFieldsToBlocks(rawFields: Field[]): Field[] {
  return rawFields.map((f: any) => {
    if (f.type !== "text") return f;

    const blocks: TextBlock[] =
      f.blocks ??
      [
        {
          id: makeId(),
          type: "paragraph",
          value: (f.value ?? "") as TextFieldValue,
        },
      ];

    return { ...f, blocks };
  });
}

export default function CardEditor({
  card,
  allCards,
  onUpdate,
  onClose,
  onDelete,
  onPickImage,
  onRemoveImage,
}: CardEditorProps) {
  const [title, setTitle] = useState(card.title);
  const [fields, setFields] = useState<Field[]>(() => {
  const normalized = normalizeFieldsToBlocks(card.fields);

  if (normalized.length > 0) return normalized;

  return [
    {
      id: makeId(),
      type: "text",
      label: "Content",
      blocks: [
        {
          id: makeId(),
          type: "paragraph",
          value: "",
        },
      ],
    } as any,
  ];
});
const [sources, setSources] = useState(card.sources ?? []);
  const [image, setImage] = useState<string>(card.image ?? "");


  // Draft strings per BLOCK (so we can keep [Title] tokens while typing)
  const [typedDraftByBlock, setTypedDraftByBlock] = useState<
    Record<string, string>
  >({});

  // Which block is actively being edited (for suggestions)
  const [activeEditor, setActiveEditor] = useState<{
    fieldId: string;
    blockId: string;
  } | null>(null);

  const inputAccessoryViewID = "cardEditorDoneToolbar";
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardOpen(true)
    );
    const hideSub = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardOpen(false)
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

// Only reset local state when switching to a DIFFERENT card id
const initialCardIdRef = useRef<string | null>(null);
const originalCardRef = useRef<Card>(card);

useEffect(() => {
  if (initialCardIdRef.current === card.id) return;
  initialCardIdRef.current = card.id;

  originalCardRef.current = {
    ...card,
    fields: normalizeFieldsToBlocks(card.fields),
  };

  setTitle(card.title);
  setFields(normalizeFieldsToBlocks(card.fields));
 setSources(card.sources ?? []);
  setImage(card.image ?? "");

  setActiveEditor(null);
  setTypedDraftByBlock({});
}, [card.id]);

  /* 🔥 Restore Draft */
  useEffect(() => {
    async function restoreDraft() {
      const draft = await loadCardDraft(card.id);
      if (!draft) return;

      setTitle(draft.title ?? card.title);
      setFields(draft.fields ? normalizeFieldsToBlocks(draft.fields) : normalizeFieldsToBlocks(card.fields));
      setImage(draft.image ?? card.image ?? "");
      setTypedDraftByBlock(draft.typedDraftByBlock ?? {});
    }
    restoreDraft();
  }, [card.id]);

  function buildCurrentCard(nextFields?: Field[]): Card {
    const useFields = nextFields ?? fields;
    return {
      ...card,
      title,
      fields: useFields,
      sources,
      image: image.trim() ? image.trim() : undefined,
    };
  }

  /* 🔥 Auto Save Draft */
  useEffect(() => {
    const timeout = setTimeout(() => {
      saveCardDraft(card.id, {
        title,
        fields,
        image,
        typedDraftByBlock,
      });
    }, 600);

    return () => clearTimeout(timeout);
  }, [title, fields, image, typedDraftByBlock, card.id]);

  function pushLiveUpdate(nextFields?: Field[]) {
    const updatedCard = buildCurrentCard(nextFields);
    onUpdate(updatedCard);
  }

  /* =========================
     FIELD MANAGEMENT
  ========================= */

  function updateFieldLabel(id: string, label: string) {
    const next = fields.map((f) => (f.id === id ? ({ ...f, label } as Field) : f));
    setFields(next);
    pushLiveUpdate(next);
  }

  function addField() {
    const newField: Field = {
      id: makeId(),
      type: "text",
      label: "New Field",
      blocks: [
        {
          id: makeId(),
          type: "paragraph",
          value: "",
        },
      ],
    } as any;

    const next = [...fields, newField];
    setFields(next);
    pushLiveUpdate(next);
  }
function createContentField(type: "paragraph" | "heading" | "bullet") {
  const newField: Field = {
    id: makeId(),
    type: "text",
    label: "Content",
    blocks: [
      {
        id: makeId(),
        type,
        value: "",
      },
    ],
  } as any;

  const next = [...fields, newField];
  setFields(next);
  pushLiveUpdate(next);
}
  function removeField(id: string) {
    const next = fields.filter((f) => f.id !== id);
    setFields(next);
    pushLiveUpdate(next);

    // Clear drafts that belong to blocks in the deleted field
    setTypedDraftByBlock((prev) => {
      const copy = { ...prev };
      const removedField = fields.find((f: any) => f.id === id);
      if (removedField?.type === "text") {
        for (const b of removedField.blocks ?? []) delete copy[b.id];
      }
      return copy;
    });

    if (activeEditor?.fieldId === id) setActiveEditor(null);
  }

  function addBlock(fieldId: string, type: "paragraph" | "heading" | "bullet") {
    const next = fields.map((f: any) => {
      if (f.id !== fieldId || f.type !== "text") return f;

      return {
        ...f,
        blocks: [
          ...(f.blocks ?? []),
          {
            id: makeId(),
            type,
            value: "",
          },
        ],
      };
    });

    setFields(next);
    pushLiveUpdate(next);
  }

  function deleteBlock(fieldId: string, blockId: string) {
    const next = fields.map((f: any) => {
      if (f.id !== fieldId || f.type !== "text") return f;

      return {
        ...f,
        blocks: (f.blocks ?? []).filter((b: any) => b.id !== blockId),
      };
    });

    setFields(next);
    pushLiveUpdate(next);

    setTypedDraftByBlock((prev) => {
      const copy = { ...prev };
      delete copy[blockId];
      return copy;
    });

    if (activeEditor?.blockId === blockId) setActiveEditor(null);
  }

  function setBlockDraftAndValue(fieldId: string, blockId: string, text: string) {
    // update draft
    setTypedDraftByBlock((prev) => ({ ...prev, [blockId]: text }));

    // update blocks -> segments (keeps your link system)
    const segments = parseBracketTextToSegments(text, allCards);

    const next = fields.map((f: any) => {
      if (f.id !== fieldId || f.type !== "text") return f;

      return {
        ...f,
        blocks: (f.blocks ?? []).map((b: any) =>
          b.id === blockId ? { ...b, value: segments } : b
        ),
      };
    });

    setFields(next);
    pushLiveUpdate(next);
  }

  /* =========================
     SAVE
========================= */

  async function save() {
    const before = card;

    // Ensure any active draft is committed (already committed live, but safe)
    const after = buildCurrentCard(fields);

    undoManager.execute({
      label: "Edit Page",
      do: () => onUpdate(after),
      undo: () => onUpdate(before),
    });

    await clearCardDraft(card.id);

    setTypedDraftByBlock({});
    setActiveEditor(null);

    onClose();
  }

function hasUnsavedChanges(): boolean {
  const original = originalCardRef.current;

  if (title !== original.title) return true;
  if (image !== (original.image ?? "")) return true;
  if (JSON.stringify(fields) !== JSON.stringify(normalizeFieldsToBlocks(original.fields)))
    return true;
  if (JSON.stringify(sources) !== JSON.stringify(original.sources ?? []))
    return true;
  if (Object.keys(typedDraftByBlock).length > 0) return true;

  return false;
}

  /* =========================
     LINK SUGGESTIONS (active block)
  ========================= */

  const activeDraftText = useMemo(() => {
    if (!activeEditor) return "";
    return typedDraftByBlock[activeEditor.blockId] ?? "";
  }, [activeEditor, typedDraftByBlock]);

  const lastWord = useMemo(() => extractLastWord(activeDraftText), [activeDraftText]);

  const suggestions = useMemo(() => {
    const w = normalizeWord(lastWord);
    if (!w || w.length < 2) return [];

    return allCards
      .filter((c) => c.id !== card.id)
      .filter((c) => {
        const t = normalizeWord(c.title);
        return t === w || t.startsWith(w);
      })
      .slice(0, 5);
  }, [lastWord, allCards, card.id]);

 /* =========================
   RENDER
========================= */

const contentField = fields.find(
  (f): f is TextField => f.type === "text"
);
if (!contentField) {
  return null;
}
return (
  <KeyboardAvoidingView
    style={{ flex: 1, backgroundColor: "#F1F5F9" }}
    behavior={Platform.OS === "ios" ? "padding" : undefined}
    keyboardVerticalOffset={80}
  >
    <Pressable style={{ flex: 1 }} onPress={() => Keyboard.dismiss()}>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
        }}
      >
        {/* PAGE IMAGE */}
<Text style={{ fontWeight: "900", marginBottom: 8 }}>Page Image</Text>

{image ? (
  <>
    <Image
      source={{ uri: image }}
      resizeMode="cover"
      style={{
        width: "100%",
        aspectRatio: 16 / 9,
        borderRadius: 12,
        marginBottom: 10,
      }}
    />

    <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
      <Pressable
        onPress={onPickImage}
        style={{
          flex: 1,
          padding: 12,
          backgroundColor: "#333",
          borderRadius: 10,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>
          Change Image
        </Text>
      </Pressable>

      <Pressable
        onPress={onRemoveImage}
        style={{
          flex: 1,
          padding: 12,
          backgroundColor: "#CC0000",
          borderRadius: 10,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>
          Remove
        </Text>
      </Pressable>
    </View>
  </>
) : (
  <Pressable
    onPress={onPickImage}
    style={{
      padding: 14,
      backgroundColor: "#333",
      borderRadius: 10,
      marginBottom: 20,
    }}
  >
    <Text style={{ color: "#fff", textAlign: "center" }}>
      Upload Image
    </Text>
  </Pressable>
)}
        <Text style={{ fontSize: 26, fontWeight: "900", marginBottom: 16 }}>
          Edit Page
        </Text>

        <Text style={{ fontWeight: "700", marginBottom: 6 }}>Page Title</Text>
        <TextInput
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            pushLiveUpdate();
          }}
          placeholder="Page title"
          placeholderTextColor="#475569"
          style={{
            borderWidth: 1,
            borderColor: "#000",
            padding: 10,
            borderRadius: 10,
            marginBottom: 16,
            backgroundColor: "#FFFFFF",
          }}
        />

        <Text style={{ fontWeight: "700", marginBottom: 6 }}>Image URL</Text>
        <TextInput
          value={image}
          onChangeText={(text) => {
            setImage(text);
            pushLiveUpdate();
          }}
          placeholder="https://..."
          placeholderTextColor="#475569"
          style={{
            borderWidth: 1,
            borderColor: "#000",
            padding: 10,
            borderRadius: 10,
            marginBottom: 18,
            backgroundColor: "#FFFFFF",
          }}
        />

        <Text style={{ fontWeight: "900", marginBottom: 12 }}>Content</Text>

{!contentField && (
  <View style={{ flexDirection: "row", gap: 16, marginBottom: 20 }}>
    <Pressable onPress={() => createContentField("heading")}>
      <Text style={{ color: "#2563EB", fontWeight: "900" }}>
        + Heading
      </Text>
    </Pressable>

    <Pressable onPress={() => createContentField("paragraph")}>
      <Text style={{ color: "#2563EB", fontWeight: "900" }}>
        + Text
      </Text>
    </Pressable>

    <Pressable onPress={() => createContentField("bullet")}>
      <Text style={{ color: "#2563EB", fontWeight: "900" }}>
        + Bullet
      </Text>
    </Pressable>
  </View>
)}

        {contentField &&
          contentField.blocks.map((block) => {
            const blockDraft =
              typedDraftByBlock[block.id] ??
              fieldValueToStringWithBrackets(block.value ?? "");

            return (
              <View key={block.id} style={{ marginBottom: 20 }}>
             <TextInput
multiline
scrollEnabled={false}
inputAccessoryViewID={inputAccessoryViewID}

returnKeyType="default"
blurOnSubmit={false}

value={blockDraft}
placeholder={
  block.type === "heading"
    ? "Heading..."
    : block.type === "bullet"
    ? "Bullet..."
    : "Write something..."
}
                  placeholderTextColor="#475569"
                  style={{
                    borderWidth: 1,
                    borderColor: "#000",
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: "#FFFFFF",
                    minHeight: block.type === "heading" ? 56 : 80,
                    fontSize: block.type === "heading" ? 22 : 16,
                    fontWeight: block.type === "heading" ? "900" : "400",
                    lineHeight: block.type === "heading" ? 34 : 22,
                    textAlignVertical: "top",
                  }}
                  onFocus={() => {
                    setActiveEditor({
                      fieldId: contentField.id,
                      blockId: block.id,
                    });

                    setTypedDraftByBlock((prev) => ({
                      ...prev,
                      [block.id]: prev[block.id] ?? blockDraft,
                    }));
                  }}
                  onChangeText={(text) => {
                    setBlockDraftAndValue(contentField.id, block.id, text);
                  }}
                  onBlur={() => {
                    const finalText =
                      typedDraftByBlock[block.id] ?? blockDraft;

                    setBlockDraftAndValue(contentField.id, block.id, finalText);

                    setTypedDraftByBlock((prev) => {
                      const copy = { ...prev };
                      delete copy[block.id];
                      return copy;
                    });

                    if (activeEditor?.blockId === block.id) {
                      setActiveEditor(null);
                    }
                  }}
                />

                <Pressable
                  onPress={() => deleteBlock(contentField.id, block.id)}
                  style={{ marginTop: 6 }}
                >
                  <Text style={{ color: "#B91C1C", fontWeight: "700" }}>
                    Delete block
                  </Text>
                </Pressable>
              </View>
            );
          })}

{contentField && (
  <View style={{ flexDirection: "row", gap: 16, marginBottom: 20 }}>
    <Pressable onPress={() => addBlock(contentField.id, "heading")}>
      <Text style={{ color: "#2563EB", fontWeight: "900" }}>
        + Heading
      </Text>
    </Pressable>

    <Pressable onPress={() => addBlock(contentField.id, "paragraph")}>
      <Text style={{ color: "#2563EB", fontWeight: "900" }}>
        + Text
      </Text>
    </Pressable>

    <Pressable onPress={() => addBlock(contentField.id, "bullet")}>
      <Text style={{ color: "#2563EB", fontWeight: "900" }}>
        + Bullet
      </Text>
    </Pressable>
  </View>
)}

        <SourceEditor sources={sources} onChange={setSources} />
      </ScrollView>
    </Pressable>
      {!keyboardOpen && (
        <View style={{ padding: 12, backgroundColor: "#FFFFFF" }}>
          <View style={{ flexDirection: "row", gap: 12, marginBottom: 16 }}>
            <Pressable
              onPress={save}
              style={{
                flex: 1,
                paddingVertical: 10,
paddingHorizontal: 12,
                backgroundColor: "#166534",
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "900",
                  textAlign: "center",
                }}
              >
                Save
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                Keyboard.dismiss();

                if (!hasUnsavedChanges()) {
                  onClose();
                  return;
                }

   Alert.alert("Discard changes?", "You have unsaved changes.", [
  { text: "Keep Editing", style: "cancel" },
  {
    text: "Discard",
    style: "destructive",
onPress: async () => {
  const original = originalCardRef.current;

  setTitle(original.title);
  setFields(normalizeFieldsToBlocks(original.fields));
  setSources(original.sources ?? []);
  setImage(original.image ?? "");
  setTypedDraftByBlock({});
  setActiveEditor(null);

  await clearCardDraft(card.id);
  await onUpdate(original);

  onClose();
},
  },
]);
              }}
              style={{
                flex: 1,
                padding: 14,
                backgroundColor: "#334155",
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "900",
                  textAlign: "center",
                }}
              >
                Cancel
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              Alert.alert("Delete this page?", "This cannot be undone.", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete",
                  style: "destructive",
                  onPress: () => {
                    onDelete(card.id);
                    onClose();
                  },
                },
              ]);
            }}
            style={{
            paddingVertical: 10,
paddingHorizontal: 12,
              backgroundColor: "#B91C1C",
              borderRadius: 14,
            }}
          >
            <Text
              style={{
                color: "#FFFFFF",
                fontWeight: "900",
                textAlign: "center",
                fontSize: 14,
              }}
            >
              Delete Page
            </Text>
          </Pressable>
        </View>
      )}

      {Platform.OS === "ios" && (
        <InputAccessoryView nativeID={inputAccessoryViewID}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#F3F4F6",
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderTopWidth: 1,
              borderTopColor: "#DDD",
            }}
          >
            {/* Suggestions */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
            >
              {suggestions.map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    if (!activeEditor) return;

                    const { fieldId, blockId } = activeEditor;

                    const current = typedDraftByBlock[blockId] ?? "";
                    const next = replaceLastWordWithBracketString(
                      current,
                      lastWord,
                      s.title
                    );

                    setBlockDraftAndValue(fieldId, blockId, next);
                  }}
                  style={{
                    backgroundColor: "#E2E8F0",
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                    marginRight: 8,
                  }}
                >
                  <Text style={{ fontWeight: "800", fontSize: 13 }}>{s.title}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Done */}
            <Pressable onPress={() => Keyboard.dismiss()}>
              <Text style={{ fontWeight: "900", fontSize: 16 }}>Done</Text>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </KeyboardAvoidingView>
  );
}