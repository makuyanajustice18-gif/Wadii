
import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  TextInput, ScrollView, FlatList, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform
} from "react-native";
import { supabase } from "./supabase";

export default function App() {
  const [screen, setScreen] = useState("welcome");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [partner, setPartner] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  async function register() {
    if (!name.trim() || !email.trim() || password.length < 6) {
      Alert.alert("Check details", "Enter your name, email and a password of at least 6 characters.");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() } }
    });
    setLoading(false);
    if (error) return Alert.alert("Registration failed", error.message);
    if (data.session) {
      setCurrentUser(data.user);
      setScreen("home");
    } else {
      Alert.alert("Confirm email", "Check your email, then log in.");
      setScreen("login");
    }
  }

  async function login() {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(), password
    });
    setLoading(false);
    if (error) return Alert.alert("Login failed", error.message);
    setCurrentUser(data.user);
    setScreen("home");
  }

  async function loadUsers() {
    setLoading(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setLoading(false);
      return setScreen("login");
    }
    setCurrentUser(auth.user);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name")
      .neq("id", auth.user.id)
      .order("full_name");
    setLoading(false);
    if (error) return Alert.alert("Could not load people", error.message);
    setUsers(data || []);
  }

  async function startChat(person) {
    setLoading(true);
    const { data, error } = await supabase.rpc("create_private_conversation", {
      p_other_user_id: person.id
    });
    setLoading(false);
    if (error) return Alert.alert("Could not start chat", error.message);
    setPartner(person);
    setConversationId(data);
    setScreen("chat");
  }

  async function loadMessages(id) {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });
    if (error) return Alert.alert("Could not load messages", error.message);
    setMessages(data || []);
  }

  useEffect(() => {
    if (screen === "home") loadUsers();
  }, [screen]);

  useEffect(() => {
    if (screen !== "chat" || !conversationId) return;
    loadMessages(conversationId);
    const channel = supabase
      .channel("wadii-chat-" + conversationId)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: "conversation_id=eq." + conversationId
      }, payload => {
        setMessages(old => old.some(m => m.id === payload.new.id)
          ? old : [...old, payload.new]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [screen, conversationId]);

  async function sendMessage() {
    const body = messageText.trim();
    if (!body || !currentUser || !conversationId || sending) return;
    setSending(true);
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: currentUser.id,
      body
    });
    setSending(false);
    if (error) return Alert.alert("Message failed", error.message);
    setMessageText("");
  }

  async function logout() {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setUsers([]);
    setMessages([]);
    setConversationId(null);
    setPartner(null);
    setScreen("welcome");
  }

  const primary = (label, action) => (
    <TouchableOpacity style={styles.primary} onPress={action}>
      <Text style={styles.primaryText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {screen !== "chat" ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.logo}>WADII</Text>
          <Text style={styles.tagline}>Your people. Your conversations.</Text>

          {screen === "welcome" && <>
            <Text style={styles.greeting}>Mhoro! 👋</Text>
            <Text style={styles.title}>How are you?</Text>
            <Text style={styles.description}>Connect with friends and family through WADII.</Text>
            {primary("Get Started", () => setScreen("account"))}
          </>}

          {screen === "account" && <>
            <Text style={styles.title}>Welcome to WADII</Text>
            {primary("Create Account", () => setScreen("register"))}
            <TouchableOpacity style={styles.secondary} onPress={() => setScreen("login")}>
              <Text style={styles.secondaryText}>Log In</Text>
            </TouchableOpacity>
          </>}

          {(screen === "register" || screen === "login") && <>
            <Text style={styles.title}>{screen === "register" ? "Create Account" : "Log In"}</Text>
            {screen === "register" && <TextInput style={styles.input} placeholder="Your name" value={name} onChangeText={setName} />}
            <TextInput style={styles.input} placeholder="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
            {primary(loading ? "Please wait..." : screen === "register" ? "Create Account" : "Log In", screen === "register" ? register : login)}
          </>}

          {screen === "home" && <>
            <Text style={styles.title}>Your WADII people</Text>
            <Text style={styles.description}>Choose someone to start a private conversation.</Text>
            {loading ? <ActivityIndicator color="#073B35" /> : users.length === 0
              ? <Text style={styles.empty}>No other WADII users yet. Invite a friend to join!</Text>
              : <FlatList
                  data={users}
                  scrollEnabled={false}
                  keyExtractor={item => item.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.userRow} onPress={() => startChat(item)}>
                      <View style={styles.avatar}><Text style={styles.avatarText}>{(item.full_name || "W")[0].toUpperCase()}</Text></View>
                      <View style={{flex: 1, marginLeft: 12}}>
                        <Text style={styles.userName}>{item.full_name || "WADII user"}</Text>
                        <Text style={styles.userHint}>Tap to message</Text>
                      </View>
                      <Text style={styles.chevron}>›</Text>
                    </TouchableOpacity>
                  )}
                />}
            <TouchableOpacity style={styles.secondary} onPress={loadUsers}>
              <Text style={styles.secondaryText}>Refresh people</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={logout}>
              <Text style={styles.secondaryText}>Log Out</Text>
            </TouchableOpacity>
          </>}

          <Text style={styles.footer}>Made with pride in Zimbabwe 🇿🇼</Text>
        </ScrollView>
      ) : (
        <KeyboardAvoidingView style={styles.chat} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => {setScreen("home"); setMessages([]);}}>
              <Text style={styles.secondaryText}>‹ People</Text>
            </TouchableOpacity>
            <Text style={styles.chatTitle}>{partner?.full_name || "WADII chat"}</Text>
            <Text style={styles.userHint}>Private conversation</Text>
          </View>
          <FlatList
            style={{flex: 1}}
            contentContainerStyle={{padding: 14}}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={({item}) => {
              const mine = item.sender_id === currentUser?.id;
              return <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text style={{color: "#24332E", fontSize: 16}}>{item.body}</Text>
                <Text style={styles.time}>{new Date(item.created_at).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"})}</Text>
              </View>;
            }}
            ListEmptyComponent={<Text style={styles.empty}>No messages yet. Say hello!</Text>}
          />
          <View style={styles.composer}>
            <TextInput style={styles.composerInput} placeholder="Write a message..." value={messageText} onChangeText={setMessageText} multiline />
            <TouchableOpacity style={styles.send} onPress={sendMessage} disabled={sending || !messageText.trim()}>
              <Text style={styles.primaryText}>{sending ? "..." : "Send"}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: "#F7F8FC"},
  content: {flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 25},
  logo: {color: "#073B35", fontSize: 42, fontWeight: "900", letterSpacing: 5},
  tagline: {color: "#68736F", marginTop: 8, marginBottom: 35},
  greeting: {fontSize: 25, marginBottom: 12},
  title: {color: "#073B35", fontSize: 26, fontWeight: "bold", textAlign: "center", marginBottom: 16},
  description: {color: "#68736F", textAlign: "center", marginVertical: 12, lineHeight: 22},
  primary: {backgroundColor: "#D6A72C", padding: 17, borderRadius: 30, width: "100%", alignItems: "center", marginTop: 18},
  primaryText: {color: "#073B35", fontWeight: "bold", fontSize: 16},
  secondary: {borderWidth: 2, borderColor: "#073B35", padding: 14, borderRadius: 30, width: "100%", alignItems: "center", marginTop: 14},
  secondaryText: {color: "#073B35", fontWeight: "bold", fontSize: 16},
  input: {width: "100%", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D7DED9", borderRadius: 12, padding: 15, fontSize: 16, marginTop: 14},
  footer: {color: "#68736F", marginTop: 30, fontSize: 13},
  empty: {color: "#68736F", textAlign: "center", padding: 20},
  userRow: {flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", padding: 13, borderRadius: 14, marginTop: 10},
  avatar: {width: 44, height: 44, borderRadius: 22, backgroundColor: "#D6A72C", alignItems: "center", justifyContent: "center"},
  avatarText: {color: "#073B35", fontWeight: "bold", fontSize: 20},
  userName: {color: "#073B35", fontWeight: "bold", fontSize: 16},
  userHint: {color: "#68736F", fontSize: 12, marginTop: 3},
  chevron: {color: "#073B35", fontSize: 26},
  chat: {flex: 1},
  header: {backgroundColor: "#FFFFFF", padding: 16, borderBottomWidth: 1, borderColor: "#E1E7E3"},
  chatTitle: {color: "#073B35", fontSize: 20, fontWeight: "bold", marginTop: 8},
  bubble: {maxWidth: "82%", padding: 12, borderRadius: 15, marginVertical: 5},
  mine: {alignSelf: "flex-end", backgroundColor: "#D6A72C"},
  theirs: {alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1E7E3"},
  time: {color: "#68736F", fontSize: 10, textAlign: "right", marginTop: 5},
  composer: {flexDirection: "row", alignItems: "flex-end", padding: 10, backgroundColor: "#FFFFFF", borderTopWidth: 1, borderColor: "#E1E7E3"},
  composerInput: {flex: 1, maxHeight: 110, backgroundColor: "#F7F8FC", borderRadius: 20, padding: 12, fontSize: 16},
  send: {backgroundColor: "#D6A72C", borderRadius: 20, paddingHorizontal: 17, paddingVertical: 13, marginLeft: 8}
});
