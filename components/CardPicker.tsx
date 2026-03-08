import { useMemo, useState } from "react";
import {
    FlatList,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";
import { Card } from "../types/models";

type CardPickerProps = {
  cards: Card[];
  onSelect: (card: Card) => void;
  onCancel: () => void;
  title?: string;
};

export default function CardPicker({
  cards,
  onSelect,
  onCancel,
  title = "Select a card",
}: CardPickerProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards;

    return cards.filter(c =>
      c.title.toLowerCase().includes(q)
    );
  }, [cards, query]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#fff",
        padding: 16,
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "800", color: "#000" }}>
          {title}
        </Text>

        <Pressable onPress={onCancel}>
          <Text style={{ color: "red", fontWeight: "700" }}>Cancel</Text>
        </Pressable>
      </View>

      {/* Search */}
      <TextInput
        placeholder="Search cards…"
        placeholderTextColor="#666"
        value={query}
        onChangeText={setQuery}
        style={{
          borderWidth: 1,
          borderColor: "#111",
          padding: 12,
          borderRadius: 12,
          marginBottom: 12,
          color: "#000",
          backgroundColor: "#fff",
        }}
      />

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onSelect(item)}
            style={{
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderColor: "#eee",
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: "#000",
              }}
            >
              {item.title}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={{ color: "#666", marginTop: 24 }}>
            No matching cards
          </Text>
        }
      />
    </View>
  );
}
