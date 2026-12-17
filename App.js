
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  ScrollView,
} from "react-native";

export default function App() {
  const [language, setLanguage] = useState("English");
  const [screen, setScreen] = useState("welcome");

  const words = {
    English: ["How are you?", "Choose your language", "Get Started", "Welcome to WADII", "Connect with your people.", "Create Account", "Log In", "Back", "Your name", "Email address", "Password", "Account services will be connected in the next development stage."],
    Shona: ["Makadii?", "Sarudza mutauro", "Tanga", "Titambire kuWADII", "Batana nevanhu vako.", "Gadzira Account", "Pinda", "Dzoka", "Zita rako", "Email", "Password", "Masevhisi eaccount achabatanidzwa muchikamu chinotevera."],
    Ndebele: ["Unjani?", "Khetha ulimi", "Qalisa", "Siyakwamukela kuWADII", "Hlala uxhumene labantu bakho.", "Vula i-Akhawunti", "Ngena", "Buyela emuva", "Ibizo lakho", "Email", "Iphasiwedi", "Amasevisi e-akhawunti azaxhunywa esigabeni esilandelayo."]
  };

  const w = words[language];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>WADII</Text>
        <Text style={styles.tagline}>Your people. Your conversations.</Text>

        {screen === "welcome" ? (
          <>
            <Text style={styles.greeting}>Mhoro! 👋</Text>
            <Text style={styles.title}>{w[0]}</Text>
            <Text style={styles.label}>{w[1]}</Text>

            <View style={styles.languages}>
              {["English", "Shona", "Ndebele"].map(item => (
                <TouchableOpacity
                  key={item}
                  style={[styles.language, language === item && styles.selected]}
                  onPress={() => setLanguage(item)}
                >
                  <Text style={[styles.languageText, language === item && styles.selectedText]}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.primary} onPress={() => setScreen("account")}>
              <Text style={styles.primaryText}>{w[2]}</Text>
            </TouchableOpacity>
          </>
        ) : screen === "account" ? (
          <>
            <Text style={styles.title}>{w[3]}</Text>
            <Text style={styles.description}>{w[4]}</Text>
            <TouchableOpacity style={styles.primary} onPress={() => setScreen("register")}>
              <Text style={styles.primaryText}>{w[5]}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={() => setScreen("login")}>
              <Text style={styles.secondaryText}>{w[6]}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setScreen("welcome")} style={styles.back}>
              <Text style={styles.backText}>← {w[7]}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.title}>{screen === "register" ? w[5] : w[6]}</Text>
            {screen === "register" && <TextInput style={styles.input} placeholder={w[8]} />}
            <TextInput style={styles.input} placeholder={w[9]} keyboardType="email-address" autoCapitalize="none" />
            <TextInput style={styles.input} placeholder={w[10]} secureTextEntry />
            <Text style={styles.description}>{w[11]}</Text>
            <TouchableOpacity onPress={() => setScreen("account")} style={styles.back}>
              <Text style={styles.backText}>← {w[7]}</Text>
            </TouchableOpacity>
          </>
        )}

        <Text style={styles.footer}>Made with pride in Zimbabwe 🇿🇼</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F8FC" },
  content: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 25 },
  logo: { color: "#073B35", fontSize: 42, fontWeight: "900", letterSpacing: 5 },
  tagline: { color: "#68736F", marginTop: 8, marginBottom: 45 },
  greeting: { fontSize: 25, marginBottom: 12 },
  title: { color: "#073B35", fontSize: 28, fontWeight: "bold", textAlign: "center", marginBottom: 20 },
  label: { color: "#073B35", fontSize: 16, fontWeight: "bold", marginBottom: 15 },
  languages: { flexDirection: "row", gap: 8 },
  language: { borderWidth: 1, borderColor: "#073B35", borderRadius: 20, padding: 11 },
  selected: { backgroundColor: "#073B35" },
  languageText: { color: "#073B35", fontWeight: "600" },
  selectedText: { color: "#FFFFFF" },
  primary: { backgroundColor: "#D6A72C", padding: 17, borderRadius: 30, width: "100%", alignItems: "center", marginTop: 30 },
  primaryText: { color: "#073B35", fontWeight: "bold", fontSize: 17 },
  secondary: { borderWidth: 2, borderColor: "#073B35", padding: 15, borderRadius: 30, width: "100%", alignItems: "center", marginTop: 15 },
  secondaryText: { color: "#073B35", fontWeight: "bold", fontSize: 17 },
  description: { color: "#68736F", textAlign: "center", marginVertical: 15, lineHeight: 22 },
  input: { width: "100%", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D7DED9", borderRadius: 12, padding: 15, fontSize: 16, marginTop: 15 },
  back: { padding: 18, marginTop: 10 },
  backText: { color: "#073B35", fontWeight: "bold" },
  footer: { color: "#68736F", marginTop: 40, fontSize: 13 }
});
    
