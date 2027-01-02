import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  TextInput, ScrollView, FlatList, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform
} from "react-native";
import {
  AudioSession, LiveKitRoom, useTracks, VideoTrack,
  isTrackReference, registerGlobals
} from "@livekit/react-native";
import { Track } from "livekit-client";
import {
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { supabase } from "./supabase";

registerGlobals();

function CallRoomView({ video, onEnd }) {
  const tracks = useTracks(video ? [Track.Source.Camera] : []);
  const [muted, setMuted] = useState(false);

  // LiveKitRoom owns the connection. This component displays remote/local cameras.
  useEffect(() => {
    let active = true;
    AudioSession.startAudioSession().catch(() => {});
    return () => {
      if (active) AudioSession.stopAudioSession().catch(() => {});
      active = false;
    };
  }, []);

  return (
    <View style={styles.callRoom}>
      <Text style={styles.callHeading}>
        {video ? "WADII video call" : "WADII audio call connected"}
      </Text>
      {video && (
        <FlatList
          data={tracks}
          keyExtractor={(item, index) =>
            (item.participant?.identity || "camera") + "-" + index
          }
          renderItem={({ item }) =>
            isTrackReference(item)
              ? <VideoTrack trackRef={item} style={styles.videoTile} />
              : <View style={styles.videoTile} />
          }
          ListEmptyComponent={
            <Text style={styles.callInfo}>Waiting for camera video…</Text>
          }
        />
      )}
      <Text style={styles.callInfo}>
        {muted ? "Mute control is not available in this build yet." : "You're connected to the call."}
      </Text>
      <TouchableOpacity style={styles.endCall} onPress={onEnd}>
        <Text style={styles.callButtonText}>End call</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function App() {
    const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);

  const [recording, setRecording] = useState(false);
  const [audioUploading, setAudioUploading] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState(null);
const audioPlayerRef = useRef(null);
const audioPlayerMessageRef = useRef(null);
    useEffect(() => {
    async function prepareAudio() {
      const permission = await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert("Microphone permission", "WADII needs microphone access to record voice messages.");
        return;
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
    }

    prepareAudio().catch(error => {
      Alert.alert("Audio setup failed", error.message);
    });
  }, []);
  const [screen, setScreen] = useState("welcome");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [messages, setMessages] = useState([]);
  const [partner, setPartner] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [groupTitle, setGroupTitle] = useState("");
  const [isGroupChat, setIsGroupChat] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [callSession, setCallSession] = useState(null);
  const [callToken, setCallToken] = useState(null);
  const [callServerUrl, setCallServerUrl] = useState(null);
  const [callLoading, setCallLoading] = useState(false);

  async function register() {
    if (!name.trim() || !email.trim() || password.length < 6) {
      return Alert.alert("Check details", "Enter your name, email and a password of at least 6 characters.");
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(), password,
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
      setScreen("login");
      return;
    }
    setCurrentUser(auth.user);

    const { data, error } = await supabase.from("profiles")
      .select("id, full_name").neq("id", auth.user.id).order("full_name");
    if (error) {
      setLoading(false);
      return Alert.alert("Could not load people", error.message);
    }
    setUsers(data || []);

    const { data: memberships, error: membershipError } =
      await supabase.from("conversation_members")
        .select("conversation_id").eq("user_id", auth.user.id);
    if (membershipError) {
      setLoading(false);
      return Alert.alert("Could not load groups", membershipError.message);
    }
    const ids = (memberships || []).map(x => x.conversation_id);
    if (ids.length) {
      const { data: groupData, error: groupError } =
        await supabase.from("conversations").select("id, name")
          .in("id", ids).eq("is_group", true);
      if (groupError) {
        setLoading(false);
        return Alert.alert("Could not load groups", groupError.message);
      }
      setGroups(groupData || []);
    } else setGroups([]);
    setLoading(false);
  }

  async function startChat(person) {
    setLoading(true);
    const { data, error } = await supabase.rpc(
      "create_private_conversation", { p_other_user_id: person.id }
    );
    setLoading(false);
    if (error) return Alert.alert("Could not start chat", error.message);
    setPartner(person);
    setGroupTitle("");
    setIsGroupChat(false);
    setConversationId(data);
    setScreen("chat");
  }

  function toggleMember(id) {
    setSelectedMembers(old =>
      old.includes(id) ? old.filter(x => x !== id) : [...old, id]
    );
  }

  async function createGroup() {
    if (!groupName.trim()) return Alert.alert("Group name required", "Enter a name for your group.");
    if (!selectedMembers.length) return Alert.alert("Select members", "Choose at least one person.");
    setLoading(true);
    const { data, error } = await supabase.rpc("create_group_conversation", {
      p_name: groupName.trim(), p_member_ids: selectedMembers
    });
    setLoading(false);
    if (error) return Alert.alert("Group creation failed", error.message);
    setPartner(null);
    setGroupTitle(groupName.trim());
    setIsGroupChat(true);
    setConversationId(data);
    setGroupName("");
    setSelectedMembers([]);
    setScreen("chat");
  }

  function openGroup(group) {
    setPartner(null);
    setGroupTitle(group.name || "WADII Group");
    setIsGroupChat(true);
    setConversationId(group.id);
    setScreen("chat");
  }

  async function loadMessages(id) {
    const { data, error } = await supabase.from("messages").select("*")
      .eq("conversation_id", id).order("created_at", { ascending: true });
    if (error) return Alert.alert("Could not load messages", error.message);
    setMessages(data || []);
  }

  useEffect(() => {
    if (screen === "home") loadUsers();
  }, [screen]);

  useEffect(() => {
    if (screen !== "chat" || !conversationId) return;
    setMessages([]);
    loadMessages(conversationId);
    const channel = supabase.channel("wadii-chat-" + conversationId)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: "conversation_id=eq." + conversationId
      }, payload => {
        setMessages(old => old.some(m => m.id === payload.new.id)
          ? old : [...old, payload.new]);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [screen, conversationId]);

  // Listen for call invitations and status changes in this conversation.
  useEffect(() => {
    if (screen !== "chat" || !conversationId) return;
    const channel = supabase.channel("wadii-calls-" + conversationId)
      .on("postgres_changes", {
        event: "*", schema: "public", table: "call_sessions",
        filter: "conversation_id=eq." + conversationId
      }, payload => {
        const row = payload.new;
        if (!row?.id) return;
        if (row.status === "rejected" || row.status === "ended") {
          setCallSession(old => old?.id === row.id ? null : old);
          setCallToken(null);
          setCallServerUrl(null);
        } else {
          setCallSession(row);
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [screen, conversationId]);

  async function startCall(type) {
    if (!conversationId || !currentUser || callLoading) return;
    if (callSession) return Alert.alert("Call already active", "End the current call before starting another.");
    setCallLoading(true);
    const { data, error } = await supabase.from("call_sessions").insert({
      conversation_id: conversationId,
      caller_id: currentUser.id,
      call_type: type,
      status: "ringing"
    }).select().single();
    setCallLoading(false);
    if (error) return Alert.alert("Could not start call", error.message);
    setCallSession(data);
  }

  async function updateCallStatus(status) {
    if (!callSession) return;
    const { data, error } = await supabase.from("call_sessions")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", callSession.id).select().single();
    if (error) return Alert.alert("Call update failed", error.message);
    if (status === "ended" || status === "rejected") {
      setCallSession(null);
      setCallToken(null);
      setCallServerUrl(null);
    } else setCallSession(data);
  }

  useEffect(() => {
    let cancelled = false;
    async function connectAcceptedCall() {
      if (!callSession || callSession.status !== "accepted" || callToken) return;
      setCallLoading(true);
      const { data, error } = await supabase.functions.invoke("wadii-call-token", {
        body: { conversationId: callSession.conversation_id }
      });
      if (cancelled) return;
      setCallLoading(false);
      if (error || !data?.token || !data?.serverUrl) {
        Alert.alert("Call connection failed", error?.message || data?.error || "The call token could not be created.");
        return;
      }
      setCallToken(data.token);
      setCallServerUrl(data.serverUrl);
    }
    connectAcceptedCall();
    return () => { cancelled = true; };
  }, [callSession?.id, callSession?.status]);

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

  async function startVoiceRecording() {
    if (!currentUser || !conversationId || recording || audioUploading) return;

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setRecording(true);
    } catch (error) {
      Alert.alert("Recording failed", error.message);
    }
  }

  async function stopAndSendVoiceNote() {
    if (!recording || audioUploading) return;

    setAudioUploading(true);

    try {
      await audioRecorder.stop();
      setRecording(false);

      const uri = audioRecorder.uri;
      if (!uri) throw new Error("Recording file was not created.");

      const response = await fetch(uri);
      const audioBlob = await response.blob();

      const path = `${conversationId}/${currentUser.id}/${Date.now()}.m4a`;

      const { error: uploadError } = await supabase.storage
        .from("wadii-voice-notes")
        .upload(path, audioBlob, {
          contentType: "audio/mp4",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: messageError } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: currentUser.id,
        body: "",
        message_type: "audio",
        audio_path: path,
        audio_duration: Math.max(1, Math.round(recorderState.durationMillis / 1000)),
      });

      if (messageError) {
        await supabase.storage.from("wadii-voice-notes").remove([path]);
        throw messageError;
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: false,
      });

      Alert.alert("WADII", "Voice message sent!");
    } catch (error) {
      Alert.alert("Voice message failed", error.message);
    } finally {
      setRecording(false);
      setAudioUploading(false);
    }
  } 

 
async function toggleVoicePlayback(item) {
  try {
    if (audioPlayerRef.current && audioPlayerMessageRef.current === item.id) {
      if (audioPlayerRef.current.playing) {
        audioPlayerRef.current.pause();
        setPlayingMessageId(null);
      } else {
        audioPlayerRef.current.play();
        setPlayingMessageId(item.id);
      }
      return;
    }

    if (audioPlayerRef.current) {
      audioPlayerRef.current.remove();
      audioPlayerRef.current = null;
    }

    const { data, error } = await supabase.storage
      .from("wadii-voice-notes")
      .createSignedUrl(item.audio_path, 3600);

    if (error) throw error;

    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
    });

    const player = createAudioPlayer(data.signedUrl);
    audioPlayerRef.current = player;
    audioPlayerMessageRef.current = item.id;
    player.play();
    setPlayingMessageId(item.id);
  } catch (error) {
    setPlayingMessageId(null);
    Alert.alert("Voice playback failed", error.message);
  }
}
  async function logout() {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setUsers([]);
    setGroups([]);
    setMessages([]);
    setConversationId(null);
    setPartner(null);
    setCallSession(null);
    setCallToken(null);
    setCallServerUrl(null);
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
            <Text style={styles.description}>Start private conversations or create a group.</Text>
            {primary("＋ Create a Group", () => setScreen("createGroup"))}
            <Text style={styles.sectionTitle}>Your Groups</Text>
            {groups.length === 0 ? <Text style={styles.empty}>No groups yet. Create your first group!</Text> :
              groups.map(group => (
                <TouchableOpacity key={group.id} style={styles.userRow} onPress={() => openGroup(group)}>
                  <View style={styles.avatar}><Text style={styles.avatarText}>G</Text></View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.userName}>{group.name}</Text>
                    <Text style={styles.userHint}>Open group conversation</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              ))}
            <Text style={styles.sectionTitle}>People</Text>
            {loading ? <ActivityIndicator color="#073B35" /> :
              users.length === 0 ? <Text style={styles.empty}>No other WADII users yet.</Text> :
              users.map(item => (
                <TouchableOpacity key={item.id} style={styles.userRow} onPress={() => startChat(item)}>
                  <View style={styles.avatar}><Text style={styles.avatarText}>{(item.full_name || "W")[0].toUpperCase()}</Text></View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.userName}>{item.full_name || "WADII user"}</Text>
                    <Text style={styles.userHint}>Private message</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              ))}
            <TouchableOpacity style={styles.secondary} onPress={loadUsers}><Text style={styles.secondaryText}>Refresh people and groups</Text></TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={logout}><Text style={styles.secondaryText}>Log Out</Text></TouchableOpacity>
          </>}

          {screen === "createGroup" && <>
            <Text style={styles.title}>Create a Group</Text>
            <Text style={styles.description}>Give your group a name and select the people to invite.</Text>
            <TextInput style={styles.input} placeholder="Group name" value={groupName} onChangeText={setGroupName} />
            <Text style={styles.sectionTitle}>Select members</Text>
            {users.map(item => {
              const selected = selectedMembers.includes(item.id);
              return (
                <TouchableOpacity key={item.id} style={styles.userRow} onPress={() => toggleMember(item.id)}>
                  <View style={styles.avatar}><Text style={styles.avatarText}>{(item.full_name || "W")[0].toUpperCase()}</Text></View>
                  <Text style={[styles.userName, { flex: 1, marginLeft: 12 }]}>{item.full_name || "WADII user"}</Text>
                  <Text style={styles.checkMark}>{selected ? "✓" : "＋"}</Text>
                </TouchableOpacity>
              );
            })}
            <Text style={styles.description}>{selectedMembers.length} member(s) selected</Text>
            {primary(loading ? "Creating..." : "Create Group", createGroup)}
            <TouchableOpacity style={styles.secondary} onPress={() => { setSelectedMembers([]); setGroupName(""); setScreen("home"); }}>
              <Text style={styles.secondaryText}>Cancel</Text>
            </TouchableOpacity>
          </>}

          <Text style={styles.footer}>Made with pride in Zimbabwe 🇿🇼</Text>
        </ScrollView>
      ) : (
        <KeyboardAvoidingView style={styles.chat} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <TouchableOpacity style={styles.backButton} onPress={() => { setScreen("home"); setMessages([]); }}>
                <Text style={styles.secondaryText}>‹ People</Text>
              </TouchableOpacity>
              <View style={styles.headerText}>
                <Text numberOfLines={2} style={styles.chatTitle}>{isGroupChat ? groupTitle : partner?.full_name || "WADII chat"}</Text>
                <Text style={styles.userHint}>{isGroupChat ? "Group conversation" : "Private conversation"}</Text>
              </View>
            </View>
            <View style={styles.callButtons}>
              <TouchableOpacity style={styles.audioButton} disabled={callLoading || !!callSession} onPress={() => startCall("audio")}>
                <Text style={styles.callButtonText}>Audio call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.videoButton} disabled={callLoading || !!callSession} onPress={() => startCall("video")}>
                <Text style={styles.callButtonText}>Video call</Text>
              </TouchableOpacity>
            </View>
          </View>

          {callSession && callSession.status === "ringing" && (
            <View style={styles.callNotice}>
              <Text style={styles.callNoticeText}>
                {callSession.caller_id === currentUser?.id
                  ? "Calling… waiting for a member to answer."
                  : `Incoming ${callSession.call_type} call`}
              </Text>
              {callSession.caller_id !== currentUser?.id ? (
                <View style={styles.callButtons}>
                  <TouchableOpacity style={styles.acceptButton} onPress={() => updateCallStatus("accepted")}>
                    <Text style={styles.callButtonText}>Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.rejectButton} onPress={() => updateCallStatus("rejected")}>
                    <Text style={styles.callButtonText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.rejectButton} onPress={() => updateCallStatus("ended")}>
                  <Text style={styles.callButtonText}>Cancel call</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {callSession?.status === "accepted" && !callToken && (
            <View style={styles.callNotice}>
              <Text style={styles.callNoticeText}>{callLoading ? "Connecting call…" : "Call accepted. Connecting…"}</Text>
              <TouchableOpacity style={styles.rejectButton} onPress={() => updateCallStatus("ended")}>
                <Text style={styles.callButtonText}>End call</Text>
              </TouchableOpacity>
            </View>
          )}

          {callToken && callServerUrl && (
            <View style={styles.liveCall}>
              <LiveKitRoom
                serverUrl={callServerUrl}
                token={callToken}
                connect={true}
                audio={true}
                video={callSession?.call_type === "video"}
                options={{ adaptiveStream: { pixelDensity: "screen" } }}
                onDisconnected={() => { setCallToken(null); setCallServerUrl(null); }}
              >
                <CallRoomView video={callSession?.call_type === "video"} onEnd={() => updateCallStatus("ended")} />
              </LiveKitRoom>
            </View>
          )}

          <FlatList
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 14 }}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={({ item }) => {
              const mine = item.sender_id === currentUser?.id;
              return (
                <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  {!mine && isGroupChat && <Text style={styles.senderName}>{users.find(u => u.id === item.sender_id)?.full_name || "Member"}</Text>}
                  {item.message_type === "audio" ? (
  <Text style={{ color: "#073B35", fontWeight: "bold", fontSize: 15 }}>
    {item.message_type === "audio" ? (
  <TouchableOpacity onPress={() => toggleVoicePlayback(item)}>
    <Text style={{ color: "#073B35", fontWeight: "bold", fontSize: 15 }}>
      {playingMessageId === item.id ? "Ⅱ Pause voice message" : "▶ Play voice message"} ({item.audio_duration || 0}s)
    </Text>
  </TouchableOpacity>
) : (
  <Text style={{ color: "#24332E", fontSize: 16 }}>{item.body}</Text>
)}
                  <Text style={styles.time}>{new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
                </View>
              );
            }}
            ListEmptyComponent={<Text style={styles.empty}>No messages yet. Say hello!</Text>}
          />
          {!callToken && (
            <View style={styles.composer}>
              <TextInput
                style={styles.composerInput}
                placeholder="Write a message..."
                value={messageText}
                onChangeText={setMessageText}
                multiline
              />

              {recording ? (
                <TouchableOpacity
                  style={styles.recordButton}
                  onPress={stopAndSendVoiceNote}
                  disabled={audioUploading}
                >
                  <Text style={styles.recordButtonText}>
                    {audioUploading
                      ? "Sending..."
                      : `● ${Math.floor(recorderState.durationMillis / 1000)}s · Send`}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.micButton}
                  onPress={startVoiceRecording}
                  disabled={audioUploading}
                >
                  <Text style={styles.micButtonText}>🎙</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.send}
                onPress={sendMessage}
                disabled={sending || !messageText.trim()}
              >
                <Text style={styles.primaryText}>
                  {sending ? "..." : "Send"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F8FC" },
  content: { flexGrow: 1, padding: 25 },
  logo: { color: "#073B35", fontSize: 42, fontWeight: "900", letterSpacing: 5, textAlign: "center" },
  tagline: { color: "#68736F", marginTop: 8, marginBottom: 35, textAlign: "center" },
  greeting: { fontSize: 25, marginBottom: 12, textAlign: "center" },
  title: { color: "#073B35", fontSize: 26, fontWeight: "bold", textAlign: "center", marginBottom: 16 },
  description: { color: "#68736F", textAlign: "center", marginVertical: 12, lineHeight: 22 },
  sectionTitle: { color: "#073B35", fontSize: 19, fontWeight: "bold", marginTop: 25, marginBottom: 8 },
  primary: { backgroundColor: "#D6A72C", padding: 17, borderRadius: 30, width: "100%", alignItems: "center", marginTop: 18 },
  primaryText: { color: "#073B35", fontWeight: "bold", fontSize: 16 },
  secondary: { borderWidth: 2, borderColor: "#073B35", padding: 14, borderRadius: 30, width: "100%", alignItems: "center", marginTop: 14 },
  secondaryText: { color: "#073B35", fontWeight: "bold", fontSize: 16 },
  input: { width: "100%", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D7DED9", borderRadius: 12, padding: 15, fontSize: 16, marginTop: 14 },
  footer: { color: "#68736F", marginTop: 30, fontSize: 13, textAlign: "center" },
  empty: { color: "#68736F", textAlign: "center", padding: 20 },
  userRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", padding: 13, borderRadius: 14, marginTop: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#D6A72C", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#073B35", fontWeight: "bold", fontSize: 20 },
  userName: { color: "#073B35", fontWeight: "bold", fontSize: 16 },
  userHint: { color: "#68736F", fontSize: 12, marginTop: 3 },
  chevron: { color: "#073B35", fontSize: 26 },
  checkMark: { color: "#073B35", fontWeight: "bold", fontSize: 22 },
  chat: { flex: 1 },
  header: { backgroundColor: "#FFFFFF", paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: "#E1E7E3" },
  headerRow: { flexDirection: "row", alignItems: "center", width: "100%" },
  backButton: { paddingVertical: 8, paddingRight: 12, flexShrink: 0 },
  headerText: { flex: 1, minWidth: 0 },
  chatTitle: { color: "#073B35", fontSize: 18, fontWeight: "bold", flexShrink: 1 },
  callButtons: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 8 },
  audioButton: { backgroundColor: "#16834A", padding: 10, borderRadius: 18, opacity: 1 },
  videoButton: { backgroundColor: "#1769AA", padding: 10, borderRadius: 18 },
  callNotice: { backgroundColor: "#FFF4D6", padding: 12, margin: 10, borderRadius: 12, alignItems: "center" },
  callNoticeText: { color: "#073B35", fontWeight: "bold", marginBottom: 8, textAlign: "center" },
  acceptButton: { backgroundColor: "#16834A", padding: 12, borderRadius: 20 },
  rejectButton: { backgroundColor: "#B83232", padding: 12, borderRadius: 20, marginTop: 6 },
  callButtonText: { color: "#FFFFFF", fontWeight: "bold" },
  liveCall: { minHeight: 170, flex: 1, backgroundColor: "#10211D" },
  callRoom: { flex: 1, minHeight: 170, padding: 8, backgroundColor: "#10211D" },
  callHeading: { color: "#FFFFFF", textAlign: "center", fontWeight: "bold", padding: 8 },
  callInfo: { color: "#FFFFFF", textAlign: "center", padding: 8 },
  videoTile: { height: 220, marginBottom: 8, backgroundColor: "#24332E" },
  endCall: { backgroundColor: "#B83232", padding: 14, borderRadius: 22, alignItems: "center", margin: 8 },
  bubble: { maxWidth: "82%", padding: 12, borderRadius: 15, marginVertical: 5 },
  mine: { alignSelf: "flex-end", backgroundColor: "#D6A72C" },
  theirs: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1E7E3" },
  senderName: { color: "#073B35", fontWeight: "bold", fontSize: 12, marginBottom: 4 },
  time: { color: "#68736F", fontSize: 10, textAlign: "right", marginTop: 5 },
  composer: { flexDirection: "row", alignItems: "flex-end", padding: 10, backgroundColor: "#FFFFFF", borderTopWidth: 1, borderColor: "#E1E7E3" },
  composerInput: { flex: 1, minWidth: 0, minHeight: 44, maxHeight: 110, backgroundColor: "#F7F8FC", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, textAlignVertical: "top" },
    send: {
    backgroundColor: "#D6A72C",
    borderRadius: 20,
    paddingHorizontal: 17,
    paddingVertical: 13,
    marginLeft: 8,
  },

  micButton: {
    backgroundColor: "#D6A72C",
    borderRadius: 22,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  micButtonText: {
    color: "#073B35",
    fontSize: 21,
  },

  recordButton: {
    backgroundColor: "#073B35",
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingVertical: 13,
    marginLeft: 8,
  },

  recordButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 12,
  },
});
