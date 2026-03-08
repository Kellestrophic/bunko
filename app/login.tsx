import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { supabase } from "../utils/supabase";

const REMEMBER_KEY = "auth:remember";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(true);

  /* ================= AUTO SESSION CHECK ================= */

 useEffect(() => {
  async function initialize() {
    try {
      const savedRemember = await AsyncStorage.getItem(REMEMBER_KEY);
      const { data } = await supabase.auth.getSession();

      if (savedRemember === "true" && data.session) {

        let biometric = false;
        let enrolled = false;

        try {
          biometric = await LocalAuthentication.hasHardwareAsync();
          enrolled = await LocalAuthentication.isEnrolledAsync();
        } catch {}

        if (biometric && enrolled) {
          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: "Authenticate to continue",
          });

          if (result.success) {
            setTimeout(() => router.replace("/"), 0);
            return;
          }
        }

        // If biometric not available or skipped
        setTimeout(() => router.replace("/"), 0);
        return;
      }

    } catch (err) {
      console.log("Login init error:", err);
    }

    setLoading(false);
  }

  initialize();
}, []);
  /* ================= LOGIN ================= */

  async function signIn() {
    setLoading(true);

    const { error, data } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
      setLoading(false);
      return;
    }

    if (remember) {
      await AsyncStorage.setItem(REMEMBER_KEY, "true");
      await SecureStore.setItemAsync("user_session", "active");
    } else {
      await AsyncStorage.removeItem(REMEMBER_KEY);
      await SecureStore.deleteItemAsync("user_session");
    }

    router.replace("/");
  }
async function signUp() {
  if (!email || !password) {
    alert("Enter email and password.");
    return;
  }

  setLoading(true);

  const { error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    alert(error.message);
    setLoading(false);
    return;
  }

  alert("Account created. You can now log in.");
  setLoading(false);
}
  /* ================= RESET PASSWORD ================= */

  async function resetPassword() {
    if (!email) {
      alert("Enter your email first.");
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Password reset email sent.");
  }

  /* ================= LOGOUT (for later use) ================= */

  async function logout() {
    await supabase.auth.signOut();
    await AsyncStorage.removeItem(REMEMBER_KEY);
    await SecureStore.deleteItemAsync("user_session");
  }

  /* ================= LOADING STATE ================= */

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#C7A252" />
      </View>
    );
  }

  /* ================= UI ================= */

  return (
    <View style={styles.container}>
      <Image
        source={require("../assets/icon.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      <Text style={styles.tagline}>Build your personal library.</Text>

      <View style={styles.card}>
        <TextInput
          placeholder="Email"
          placeholderTextColor="#999"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
        />

        <TextInput
          placeholder="Password"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={styles.input}
        />

        <Pressable
          style={styles.rememberRow}
          onPress={() => setRemember(!remember)}
        >
          <View style={[styles.checkbox, remember && styles.checked]} />
          <Text style={styles.rememberText}>Remember me</Text>
        </Pressable>

        <Pressable style={styles.button} onPress={signIn}>
          <Text style={styles.buttonText}>Continue</Text>
        </Pressable>

        <Pressable onPress={resetPassword}>
          <Text style={styles.link}>Forgot password?</Text>
        </Pressable>
        <Pressable onPress={signUp}>
  <Text style={[styles.link, { marginTop: 10 }]}>
    Create account
  </Text>
</Pressable>
      </View>
    </View>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1B1F3A",
    alignItems: "center",
    paddingTop: 110,
  },
  loader: {
    flex: 1,
    backgroundColor: "#1B1F3A",
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    width: 160,
    height: 160,
    marginBottom: 10,
  },
  tagline: {
    color: "#F4F6FA",
    fontSize: 16,
    marginBottom: 30,
    opacity: 0.9,
  },
  card: {
    width: "85%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 22,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 12,
    padding: 14,
    marginBottom: 15,
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: "#1B1F3A",
    borderRadius: 4,
    marginRight: 10,
  },
  checked: {
    backgroundColor: "#C7A252",
  },
  rememberText: {
    color: "#1B1F3A",
  },
  button: {
    backgroundColor: "#C7A252",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 15,
  },
  buttonText: {
    color: "#1B1F3A",
    fontWeight: "600",
  },
  link: {
    textAlign: "center",
    color: "#888",
  },
});