import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Source } from "../types/models";

type SourceEditorProps = {
  sources: Source[];
  onChange: (sources: Source[]) => void;
};

const SOURCE_TYPES: Source["type"][] = [
  "url",
  "book",
  "video",
  "note",
];

// ✅ SAFE ID GENERATOR (React Native friendly)
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function SourceEditor({
  sources,
  onChange,
}: SourceEditorProps) {

  function addSource() {
    const newSource: Source = {
      id: generateId(), // ✅ NO crypto, NO uuid
      type: "url",
      text: "",
    };

    onChange([...sources, newSource]);
  }

  function updateSource(
    id: string,
    patch: Partial<Source>
  ) {
    onChange(
      sources.map(s =>
        s.id === id ? { ...s, ...patch } : s
      )
    );
  }

  function removeSource(id: string) {
    onChange(sources.filter(s => s.id !== id));
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={{ marginTop: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: "bold", marginBottom: 8 }}>
            Sources
          </Text>

          {sources.map(source => (
            <View
              key={source.id}
              style={{
                borderWidth: 1,
                borderColor: "#000",
                padding: 8,
                marginBottom: 8,
              }}
            >
              {/* TYPE SELECTOR */}
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
                {SOURCE_TYPES.map(t => (
                  <Pressable
                    key={t}
                    onPress={() => updateSource(source.id, { type: t })}
                    style={{
                      paddingVertical: 4,
                      paddingHorizontal: 8,
                      borderWidth: 1,
                      borderColor: source.type === t ? "#000" : "#aaa",
                      backgroundColor: source.type === t ? "#ddd" : "transparent",
                    }}
                  >
                    <Text>{t}</Text>
                  </Pressable>
                ))}
              </View>

              {/* TEXT INPUT */}
              <TextInput
                placeholder="Source text (URL, note, citation, etc.)"
                placeholderTextColor="#666"
                value={source.text}
                onChangeText={text =>
                  updateSource(source.id, { text })
                }
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                style={{
                  borderWidth: 1,
                  borderColor: "#000",
                  padding: 6,
                  color: "#000",
                }}
              />

              <Pressable onPress={() => removeSource(source.id)}>
                <Text style={{ color: "red", marginTop: 6 }}>
                  Remove source
                </Text>
              </Pressable>
            </View>
          ))}

          <Pressable onPress={addSource}>
            <Text style={{ color: "blue" }}>+ Add Source</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}
