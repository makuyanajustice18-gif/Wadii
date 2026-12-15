
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from "react-native";

export default function App() {
  const [language, setLanguage] = useState("English");
  const [started, setStarted] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>WADII</Text>
        <Text style={styles.tagline}>Your people. Your conversations.</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.greeting}>Mhoro! 👋</Text>
        <Text style={styles.title}>
          {started ? "Welcome to WADII!" : "How are you?"}
        </Text>
        <Text style={styles.description}>
          Connect with friends and family through messages,
          voice calls and video calls.
        </Text>

        <Text style={styles.languageTitle}>Choose your language</Text>

        <View style={styles.languages}>
          {["English", "Shona", "Ndebele"].map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.languageButton,
                language === item && styles.selectedLanguage,
              ]}
              onPress={() => setLanguage(item)}
            >
              <Text
                style={[
                  styles.languageText,
                  language === item && styles.selectedText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={styles.startButton}
          onPress={() => setStarted(true)}
        >
          <Text style={styles.startText}>Get Started</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Made with pride in Zimbabwe 🇿🇼
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FC",
  },
  header: {
    backgroundColor: "#073B35",
    paddingTop: 65,
    paddingBottom: 55,
    alignItems: "center",
    borderBottomLeftRadius: 35,
    borderBottomRightRadius: 35,
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 42,
    fontWeight: "900",
    letterSpacing: 5,
  },
  tagline: {
    color: "#D8E8DF",
    fontSize: 14,
    marginTop: 10,
  },
  content: {
    flex: 1,
    alignItems: "center",
    padding: 25,
    paddingTop: 45,
  },
  greeting: {
    fontSize: 25,
    marginBottom: 12,
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#073B35",
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    color: "#68736F",
    textAlign: "center",
    lineHeight: 24,
    marginTop: 15,
    marginBottom: 35,
  },
  languageTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#073B35",
    marginBottom: 15,
  },
  languages: {
    flexDirection: "row",
    gap: 10,
  },
  languageButton: {
    borderWidth: 1,
    borderColor: "#073B35",
    borderRadius: 20,
    paddingVertical: 11,
    paddingHorizontal: 15,
  },
  selectedLanguage: {
    backgroundColor: "#073B35",
  },
  languageText: {
    color: "#073B35",
    fontWeight: "600",
  },
  selectedText: {
    color: "#FFFFFF",
  },
  startButton: {
    backgroundColor: "#D6A72C",
    paddingVertical: 16,
    borderRadius: 30,
    width: "100%",
    alignItems: "center",
    marginTop: 40,
  },
  startText: {
    color: "#073B35",
    fontSize: 17,
    fontWeight: "bold",
  },
  footer: {
    color: "#68736F",
    marginTop: 35,
    fontSize: 13,
  },
});
