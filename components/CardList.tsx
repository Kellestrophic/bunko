import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
    Alert,
    FlatList,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";
import { Card, LinkSegment, Node, TextSegment } from "../types/models";
import { deleteCard, renameCard } from "../utils/cardMutations";
import { isCardVerified } from "../utils/cardStatus";
import { undoManager } from "../utils/UndoManager";
import CardPicker from "./CardPicker";

type CardListProps = {
  collectionId: string;
  nodeId: string;
  cards: Card[];
  nodes: Node[];
  readOnly?: boolean;
  onAddCard: (title: string, nodeId: string) => void;
  onUpdateCard: (updated: Card) => void;
};

type InlineMode = "rename" | "move" | null;

// Safe helper
function getPlainText(
  value: string | Array<TextSegment | LinkSegment>
): string {
  if (typeof value === "string") return value;
  return value
    .map(seg => (seg.type === "text" ? seg.value : seg.text))
    .join("");
}

export default function CardList({
  collectionId,
  nodeId,
  cards,
  nodes,
  readOnly = false,
  onAddCard,
  onUpdateCard,
}: CardListProps) {
  const [title, setTitle] = useState("");
  const [inlineCardId, setInlineCardId] = useState<string | null>(null);
  const [inlineMode, setInlineMode] = useState<InlineMode>(null);
  const [renameText, setRenameText] = useState("");

  const nodeCards = useMemo(
    () => cards.filter(c => c.nodeId === nodeId),
    [cards, nodeId]
  );

  function addCard() {
    if (readOnly || !title.trim()) return;
    onAddCard(title.trim(), nodeId);
    setTitle("");
  }

  function closeInline() {
    setInlineCardId(null);
    setInlineMode(null);
    setRenameText("");
  }

  function commitRename(card: Card) {
    const next = renameText.trim();
    if (!next) return;

    const before = [...cards];
    const after = renameCard(cards, card.id, next);

    undoManager.execute({
      label: "Rename Page",
      do: () => after.forEach(onUpdateCard),
      undo: () => before.forEach(onUpdateCard),
    });

    closeInline();
  }

  function commitMove(card: Card, targetNodeId: string) {
    if (card.nodeId === targetNodeId) {
      closeInline();
      return;
    }

    const before = [...cards];
    const after = cards.map(c =>
      c.id === card.id ? { ...c, nodeId: targetNodeId } : c
    );

    undoManager.execute({
      label: "Move Page",
      do: () => after.forEach(onUpdateCard),
      undo: () => before.forEach(onUpdateCard),
    });

    closeInline();
  }

  function confirmDelete(card: Card) {
    Alert.alert("Delete Page", "Delete this page? (Undo available)", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const before = [...cards];
          const after = deleteCard(cards, card.id);

          undoManager.execute({
            label: "Delete Page",
            do: () => after.forEach(onUpdateCard),
            undo: () => before.forEach(onUpdateCard),
          });
        },
      },
    ]);
  }

  function renderCardTile(item: Card) {
    const verified = isCardVerified(item);

    const borderColor = verified ? "#111" : "#CC0000";
    const backgroundColor = "#FFF";
    const titleColor = "#000";

    return (
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/page",
            params: {
              collectionId,
              nodeId: item.nodeId,
              pageIndex: nodeCards.findIndex(c => c.id === item.id),
            },
          })
        }
        onLongPress={() => {
          if (readOnly) return;
          Alert.alert(item.title, "Choose an action", [
            {
              text: "Rename",
              onPress: () => {
                setInlineCardId(item.id);
                setInlineMode("rename");
                setRenameText(item.title);
              },
            },
            {
              text: "Move",
              onPress: () => {
                setInlineCardId(item.id);
                setInlineMode("move");
              },
            },
            {
              text: "Delete",
              style: "destructive",
              onPress: () => confirmDelete(item),
            },
            { text: "Cancel", style: "cancel" },
          ]);
        }}
      >
        <View
          style={{
            borderWidth: 2,
            borderColor,
            borderRadius: 14,
            padding: 12,
            marginVertical: 6,
            backgroundColor,
          }}
        >
          <Text
            style={{
              fontWeight: "800",
              fontSize: 16,
              color: titleColor,
            }}
          >
            {item.title}
          </Text>

          {!verified && (
            <Text
              style={{
                color: "#CC0000",
                fontSize: 12,
                marginTop: 6,
              }}
            >
              Needs source
            </Text>
          )}

          {!readOnly &&
            inlineCardId === item.id &&
            inlineMode === "rename" && (
              <>
                <TextInput
                  value={renameText}
                  onChangeText={setRenameText}
                  style={{
                    borderWidth: 1,
                    borderColor,
                    padding: 8,
                    marginTop: 8,
                    borderRadius: 8,
                    backgroundColor: "#FFF",
                  }}
                />
                <Pressable onPress={() => commitRename(item)}>
                  <Text style={{ color: "green", marginTop: 6 }}>
                    Save
                  </Text>
                </Pressable>
              </>
            )}
        </View>
      </Pressable>
    );
  }

  if (inlineMode === "move" && inlineCardId) {
    const movingCard = cards.find(c => c.id === inlineCardId);
    if (!movingCard) return null;

    return (
      <CardPicker
        title="Move page to chapter"
        cards={nodes.map(n => ({
          id: n.id,
          title: n.title,
        })) as any}
        onSelect={node => commitMove(movingCard, node.id)}
        onCancel={closeInline}
      />
    );
  }

  return (
    <View style={{ flex: 1, marginTop: 12 }}>
      <Text style={{ fontSize: 18, fontWeight: "800", color: "#000" }}>
        Pages
      </Text>

      {!readOnly && (
        <>
          <TextInput
            placeholder="New page"
            placeholderTextColor="#666"
            value={title}
            onChangeText={setTitle}
            style={{
              borderWidth: 1,
              borderColor: "#111",
              padding: 12,
              marginTop: 10,
              borderRadius: 12,
              backgroundColor: "#FFF",
              color: "#000",
            }}
          />
          <Pressable onPress={addCard}>
            <Text style={{ color: "blue", marginTop: 8 }}>
              + Add Page
            </Text>
          </Pressable>
        </>
      )}

      <FlatList
        data={nodeCards}
        keyExtractor={item => item.id}
        renderItem={({ item }) => renderCardTile(item)}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}
