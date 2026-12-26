
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert
} from "react-native";
import { supabase } from "./supabase";

export default function App() {
  const [screen, setScreen] = useState("welcome");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function createAccount() {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert("Missing details", "Complete all fields.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Password", "Use at least 6 characters.");
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() } }
    });
    setLoading(false);

    if (error) {
      Alert.alert("Registration failed", error.message);
      return;
    }

    if (data.session) {
      setScreen("home");
    } else {
      Alert.alert("Check your email", "Confirm your email, then log in.");
      setScreen("login");
    }
  }

  async function login() {
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Enter your email and password.");
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    setLoading(false);

    if (error) {
      Alert.alert("Login failed", error.message);
      return;
    }

    if (data.session) setScreen("home");
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert("Error", error.message);
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setScreen("welcome");
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>WADII</Text>
        <Text style={styles.tagline}>Your people. Your conversations.</Text>

        {screen === "welcome" && (
          <>
            <Text style={styles.greeting}>Mhoro! 👋</Text>
            <Text style={styles.title}>How are you?</Text>
            <Text style={styles.description}>
              Connect with friends and family through messages,
              voice calls and video calls.
            </Text>
            <TouchableOpacity
              style={styles.primary}
              onPress={() => setScreen("account")}
            >
              <Text style={styles.primaryText}>Get Started</Text>
            </TouchableOpacity>
          </>
        )}

        {screen === "account" && (
          <>
            <Text style={styles.title}>Welcome to WADII</Text>
            <TouchableOpacity
              style={styles.primary}
              onPress={() => setScreen("register")}
            >
              <Text style={styles.primaryText}>Create Account</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondary}
              onPress={() => setScreen("login")}
            >
              <Text style={styles.secondaryText}>Log In</Text>
            </TouchableOpacity>
          </>
        )}

        {(screen === "register" || screen === "login") && (
          <>
            <Text style={styles.title}>
              {screen === "register" ? "Create Account" : "Log In"}
            </Text>

            {screen === "register" && (
              <TextInput
                style={styles.input}
                placeholder="Your name"
                value={name}
                onChangeText={setName}
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Email address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <TouchableOpacity
              style={styles.primary}
              disabled={loading}
              onPress={screen === "register" ? createAccount : login}
            >
              {loading ? (
                <ActivityIndicator color="#073B35" />
              ) : (
                <Text style={styles.primaryText}>
                  {screen === "register" ? "Create Account" : "Log In"}
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {screen === "home" && (
          <>
            <Text style={styles.title}>Welcome to WADII!</Text>
            <Text style={styles.description}>
              You are signed in. Messaging is the next development stage.
            </Text>
            <TouchableOpacity style={styles.secondary} onPress={logout}>
              <Text style={styles.secondaryText}>Log Out</Text>
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          style={styles.back}
          onPress={() => setScreen("account")}
        >
          {screen !== "welcome" && screen !== "account" && screen !== "home" && (
            <Text style={styles.backText}>← Back</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>Made with pride in Zimbabwe 🇿🇼</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F8FC" },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25
  },
  logo: {
    color: "#073B35",
    fontSize: 42,
    fontWeight: "900",
    letterSpacing: 5
  },
  tagline: { color: "#68736F", marginTop: 8, marginBottom: 45 },
  greeting: { fontSize: 25, marginBottom: 12 },
  title: {
    color: "#073B35",
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20
  },
  description: {
    color: "#68736F",
    textAlign: "center",
    marginVertical: 15,
    lineHeight: 22
  },
  primary: {
    backgroundColor: "#D6A72C",
    padding: 17,
    borderRadius: 30,
    width: "100%",
    alignItems: "center",
    marginTop: 20
  },
  primaryText: { color: "#073B35", fontWeight: "bold", fontSize: 17 },
  secondary: {
    borderWidth: 2,
    borderColor: "#073B35",
    padding: 15,
    borderRadius: 30,
    width: "100%",
    alignItems: "center",
    marginTop: 15
  },
  secondaryText: { color: "#073B35", fontWeight: "bold", fontSize: 17 },
  input: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D7DED9",
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    marginTop: 15
  },
  back: { padding: 10, marginTop: 10 },
  backText: { color: "#073B35", fontWeight: "bold" },
  footer: { color: "#68736F", marginTop: 40, fontSize: 13 }
});
