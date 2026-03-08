import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Card } from "../types/models";
import { loadCollection } from "../utils/storage";

export default function ShareCardScreen() {
  const params = useLocalSearchParams<{
    id: string;
    cardId: string;
  }>();

  const { id: collectionId, cardId } = params;
  const [card, setCard] = useState<Card | null>(null);

  useEffect(() => {
    async function load() {
      const stored = await loadCollection(collectionId);
      if (!stored) return;

      setCard(stored.cards.find(c => c.id === cardId) ?? null);
    }

    load();
  }, [collectionId, cardId]);

  if (!card) {
    return <Text style={{ padding: 24 }}>Loading…</Text>;
  }

  return (
    <ScrollView style={{ flex: 1, padding: 16 }}>
    <Pressable
  onPress={() =>
    router.replace({
      pathname: "/collection/[id]",
      params: { id: collectionId },
    })
  }
>
  <Text style={{ color: "blue", marginBottom: 12 }}>
    ← Back
  </Text>
</Pressable>

    {card.fields.map(field => {
  if (field.type === "text") {
    return (
      <Text key={field.id} style={{ marginTop: 8 }}>
        • {field.label}: {typeof field.value === "string"
          ? field.value
          : field.value
              .map(seg =>
                seg.type === "text"
                  ? seg.value
                  : seg.text
              )
              .join("")}
      </Text>
    );
  }

  if (field.type === "link") {
    return (
      <Text key={field.id} style={{ marginTop: 8 }}>
        • {field.label}: [Linked Page]
      </Text>
    );
  }

  return null;
})}

      {card.sources.length > 0 && (
        <View style={{ marginTop: 16 }}>
          <Text style={{ fontWeight: "bold" }}>Sources</Text>
          {card.sources.map(source => (
            <Text key={source.id} style={{ marginTop: 4 }}>
              – {source.text}
            </Text>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
