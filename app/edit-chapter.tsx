import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../utils/supabase";

type NodeRow = {
  id: string;
  collection_id: string;
  parent_node_id: string | null;
  title: string;
};

export default function EditChapterScreen() {

  const params = useLocalSearchParams<{ nodeId?: string }>();

  const nodeId =
    typeof params.nodeId === "string" ? params.nodeId : "";

  const [chapter, setChapter] = useState<NodeRow | null>(null);
  const [title, setTitle] = useState("");

  /* =========================
     LOAD CHAPTER
  ========================= */

  useEffect(() => {

    if (!nodeId) return;

    (async () => {

      const { data, error } = await supabase
        .from("nodes")
        .select("*")
        .eq("id", nodeId)
        .single();

      if (error) {
        Alert.alert("Load failed", error.message);
        return;
      }

      const loaded: NodeRow = {
        id: data.id,
        collection_id: data.collection_id,
        parent_node_id: data.parent_node_id,
        title: data.title,
      };

      setChapter(loaded);
      setTitle(loaded.title);

    })();

  }, [nodeId]);

  /* =========================
     SAVE
  ========================= */

  async function saveTitle() {

    if (!chapter) return;

    const { error } = await supabase
      .from("nodes")
      .update({ title })
      .eq("id", chapter.id);

    if (error) {
      Alert.alert("Save failed", error.message);
      return;
    }

    router.back();
  }

  /* =========================
     DELETE
  ========================= */

  function confirmDelete() {

    Alert.alert(
      "Delete Chapter",
      "Are you sure you want to delete this chapter?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: deleteChapter }
      ]
    );
  }

  async function deleteChapter() {

    if (!chapter) return;

    const { error } = await supabase
      .from("nodes")
      .delete()
      .eq("id", chapter.id);

    if (error) {
      Alert.alert("Delete failed", error.message);
      return;
    }

    router.back();
  }

  /* =========================
     LOADING
  ========================= */

  if (!chapter) {
    return (
      <SafeAreaView style={{ flex:1, justifyContent:"center", alignItems:"center" }}>
        <Text>Loading…</Text>
      </SafeAreaView>
    );
  }

  /* =========================
     UI
  ========================= */

  return (

    <SafeAreaView style={{ flex:1, backgroundColor:"#F2E6CF" }}>

      <View style={{ flex:1, padding:24 }}>

        {/* HEADER */}

        <View style={{ flexDirection:"row", justifyContent:"space-between", marginBottom:24 }}>

          <Pressable onPress={()=>router.back()}>
            <Text style={{ fontWeight:"900", fontSize:16 }}>
              ← Back
            </Text>
          </Pressable>

          <Pressable onPress={saveTitle}>
            <Text style={{ fontWeight:"900", fontSize:16 }}>
              Save
            </Text>
          </Pressable>

        </View>

        {/* TITLE INPUT */}

        <Text style={{ fontWeight:"800", marginBottom:8 }}>
          Chapter Title
        </Text>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Chapter title"
          style={{
            borderWidth:2,
            borderColor:"#222",
            borderRadius:12,
            padding:12,
            marginBottom:24
          }}
        />

        {/* DELETE BUTTON */}

        <Pressable
          onPress={confirmDelete}
          style={{
            padding:14,
            borderRadius:12,
            backgroundColor:"#B91C1C",
            alignItems:"center"
          }}
        >
          <Text style={{ color:"#FFF", fontWeight:"900" }}>
            Delete Chapter
          </Text>
        </Pressable>

      </View>

    </SafeAreaView>

  );
}