// app/help.tsx
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HelpScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#1B1F3A" }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: "#fff", fontWeight: "900", marginTop: 40 }}>
            ← Back
          </Text>
        </Pressable>

        <Text
          style={{
            color: "#fff",
            fontSize: 26,
            fontWeight: "900",
            marginTop: 30,
            marginBottom: 20,
          }}
        >
          How Bunko Works
        </Text>

        <Section
          title="📚 1. Collections (Your Books)"
          text="A Collection is your main container. Think of it like a book. You can organize anything — board games, lore, research notes, creative writing, campaigns, etc."
        />

        <Section
          title="📂 2. Chapters"
          text="Chapters help you organize large collections into sections. For example: 'Rules', 'Characters', 'Expansions', or 'Campaign Notes'."
        />

        <Section
          title="📄 3. Pages"
          text="Pages hold your detailed content. Add formatted text, notes, and internal links between pages."
        />

        <Divider />

       <Section
  title="Linking Pages"
  text={`When editing text, you can link to another page by placing square brackets around the page name.

Example:
If you have a page called "Orange" and you're writing on a page called "Juice", type:

Another type of juice is [Orange].

If the page exists, it will automatically become a link.`}
/>
        <Section
          title="🎨 Themes & Customization"
          text="Collections and chapters support visual themes. Free users get the core theme. Bunko Pro unlocks premium library styles."
        />

        <Divider />

        <Section
          title="💾 Backup & Restore (Pro)"
          text="Bunko Pro allows you to export your entire library as a JSON file and restore it later. This protects your data across devices."
        />

        <Section
  title="🚀 Bunko Pro Unlocks"
  text={`• Unlimited collections
• Unlimited chapters
• Unlimited pages
• Premium themes
• Backup & restore

A single lifetime purchase. No subscriptions.`}
/>
<Pressable
  onPress={() => router.push("/upgrade")}
  style={{
    backgroundColor: "#C7A252",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  }}
>
  <Text style={{ fontWeight: "900" }}>
    Unlock Bunko Pro
  </Text>
</Pressable>
        <Divider />

        <Section
          title="🔐 Security"
          text="Enable Face ID from Settings to protect your library."
        />

        <Section
          title="🗑 Account Management"
          text="You can permanently delete your account at any time from the Settings screen."
        />

        <Text
          style={{
            color: "#fff",
            opacity: 0.6,
            fontSize: 12,
            marginTop: 30,
          }}
        >
          Questions? Contact headknightstudios@gmail.com
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <Text
        style={{
          color: "#fff",
          fontWeight: "800",
          fontSize: 16,
          marginBottom: 6,
        }}
      >
        {title}
      </Text>
      <Text style={{ color: "#fff", opacity: 0.9, lineHeight: 20 }}>
        {text}
      </Text>
    </View>
  );
}

function Divider() {
  return (
    <View
      style={{
        height: 1,
        backgroundColor: "rgba(255,255,255,0.2)",
        marginVertical: 20,
      }}
    />
  );
}