import { useLocalSearchParams, router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View, FlatList } from "react-native";
import { Collection, Node } from "../types/models";
import { loadCollection } from "../utils/storage";
import { canExportCollection } from "../utils/visibilityRules";

export default function ShareOverviewScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const collectionId = params.id;

  const [collection, setCollection] = useState<Collection | null>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [blocked, setBlocked] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const stored = await loadCollection(collectionId);
      if (!stored) {
        setBlocked("Collection not found");
        return;
      }

      const failure = canExportCollection(
        stored.collection,
        stored.nodes,
        stored.cards
      );

      if (failure) {
        setBlocked(failure.reason);
        return;
      }

      setCollection(stored.collection);
      setNodes(stored.nodes);
    }

    load();
  }, [collectionId]);

  if (blocked) {
    return (
      <View style={{ flex: 1, padding: 24 }}>
        <Text style={{ color: "red" }}>{blocked}</Text>
      </View>
    );
  }

  if (!collection) {
    return <Text style={{ padding: 24 }}>Loading…</Text>;
  }

  const rootNodes = nodes.filter(n => n.parentNodeId === null);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "bold" }}>
        {collection.title}
      </Text>

      {collection.description ? (
        <Text style={{ marginTop: 8 }}>
          {collection.description}
        </Text>
      ) : null}

      <FlatList
        data={rootNodes}
        keyExtractor={item => item.id}
        style={{ marginTop: 16 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/share-folder",
                params: {
                  id: collectionId,
                  nodeId: item.id,
                },
              })
            }
            style={{
              borderWidth: 1,
              borderColor: "#000",
              padding: 12,
              marginBottom: 8,
            }}
          >
            <Text style={{ fontSize: 18 }}>{item.title}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}
