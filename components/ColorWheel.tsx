import { Pressable, View } from "react-native";

const COLORS = [
  "#FFFFFF",
  "#000000",
  "#DC2626",
  "#EA580C",
  "#FACC15",
  "#16A34A",
  "#0891B2",
  "#2563EB",
  "#7C3AED",
  "#DB2777",
  "#6B7280",
];

type Props = {
  value?: string;
  onChange: (color: string) => void;
};

export default function ColorWheel({ value, onChange }: Props) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
      }}
    >
      {COLORS.map(c => (
        <Pressable
          key={c}
          onPress={() => onChange(c)}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: c,
            borderWidth: value === c ? 4 : 1,
            borderColor: value === c ? "#111" : "#ccc",
          }}
        />
      ))}
    </View>
  );
}
