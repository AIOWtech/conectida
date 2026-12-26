import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform,
  Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, View
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./src/lib/supabase";

type Profile = {
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_verified: boolean;
};
type FeedPost = {
  id: string;
  body: string;
  title: string | null;
  kind: string;
  created_at: string;
  reaction_count: number;
  comment_count: number;
  author: Profile | null;
};

const INK = "#101827";
const MUTED = "#7B8494";
const BRAND = "#5B6CFF";
const BG = "#F5F7FB";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("Home");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [composer, setComposer] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const loadFeed = useCallback(async () => {
    if (!session?.user) return;
    setRefreshing(true);
    const { data, error } = await supabase
      .from("posts")
      .select("id,body,title,kind,created_at,reaction_count,comment_count,author:profiles!posts_author_id_fkey(username,display_name,avatar_url,is_verified)")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) {
      Alert.alert("Couldn't load the feed", error.message);
    } else {
      setPosts((data ?? []) as unknown as FeedPost[]);
    }
    setRefreshing(false);
  }, [session]);

  useEffect(() => { loadFeed(); }, [loadFeed]);

  async function authenticate() {
    if (!isSupabaseConfigured) {
      Alert.alert("Setup required", "Add the Supabase URL and publishable/anon key to the mobile environment.");
      return;
    }
    if (!email.trim() || password.length < 8) {
      Alert.alert("Check your details", "Enter an email and a password with at least 8 characters.");
      return;
    }
    setLoading(true);
    const result = authMode === "signin"
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim(), username: username.trim().toLowerCase() } }
        });
    setLoading(false);
    if (result.error) Alert.alert("Authentication failed", result.error.message);
    else if (authMode === "signup" && !result.data.session) {
      Alert.alert("Check your email", "Confirm your email address, then sign in.");
      setAuthMode("signin");
    }
  }

  async function publishPost() {
    const body = composer.trim();
    if (!body || !session?.user) return;
    setPublishing(true);
    const { error } = await supabase.from("posts").insert({
      author_id: session.user.id,
      kind: "text",
      body
    });
    setPublishing(false);
    if (error) Alert.alert("Couldn't publish", error.message);
    else {
      setComposer("");
      await loadFeed();
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={BRAND} /></View>;
  if (!session) {
    return (
      <SafeAreaView style={styles.authPage}>
        <StatusBar barStyle="dark-content" />
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.authInner}>
          <View style={styles.logoMark}><Text style={styles.logoLetter}>C</Text></View>
          <Text style={styles.brand}>Conectida</Text>
          <Text style={styles.tagline}>One world. Every voice. Unlimited connections.</Text>
          <Text style={styles.authTitle}>{authMode === "signin" ? "Welcome back" : "Create your account"}</Text>
          {authMode === "signup" && <>
            <TextInput style={styles.input} placeholder="Your name" value={displayName} onChangeText={setDisplayName} autoCapitalize="words" />
            <TextInput style={styles.input} placeholder="Username (3–20 letters, numbers or _)" value={username} onChangeText={setUsername} autoCapitalize="none" />
          </>}
          <TextInput style={styles.input} placeholder="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <TextInput style={styles.input} placeholder="Password (at least 8 characters)" value={password} onChangeText={setPassword} secureTextEntry />
          <Pressable style={styles.primaryButton} onPress={authenticate}><Text style={styles.primaryButtonText}>{authMode === "signin" ? "Sign in" : "Create account"}</Text></Pressable>
          <Pressable onPress={() => setAuthMode(authMode === "signin" ? "signup" : "signin")} style={styles.switchAuth}>
            <Text style={styles.switchText}>{authMode === "signin" ? "New to Conectida? Create an account" : "Already have an account? Sign in"}</Text>
          </Pressable>
          <Text style={styles.legal}>By continuing, you agree to use Conectida respectfully and follow our community guidelines.</Text>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View><Text style={styles.brandSmall}>Conectida</Text><Text style={styles.headerSub}>One world. Every voice.</Text></View>
        <Pressable style={styles.avatarButton} onPress={() => setTab("Profile")}><Text style={styles.avatarLetter}>{(session.user.email ?? "C")[0].toUpperCase()}</Text></Pressable>
      </View>
      <View style={styles.tabBar}>
        {["Home", "Explore", "Messages", "Alerts", "Profile"].map(item => (
          <Pressable key={item} onPress={() => setTab(item)} style={styles.tabItem}>
            <Text style={[styles.tabText, tab === item && styles.tabActive]}>{item}</Text>
            {tab === item && <View style={styles.tabIndicator} />}
          </Pressable>
        ))}
      </View>
      {tab === "Home" ? (
        <FlatList
          data={posts}
          keyExtractor={item => item.id}
          refreshing={refreshing}
          onRefresh={loadFeed}
          contentContainerStyle={styles.feed}
          ListHeaderComponent={
            <View style={styles.composerCard}>
              <Text style={styles.sectionTitle}>Share something with your world</Text>
              <TextInput style={styles.composerInput} multiline placeholder="What's happening?" value={composer} onChangeText={setComposer} />
              <View style={styles.composerFooter}><Text style={styles.mutedSmall}>Be kind. Add value.</Text><Pressable style={[styles.postButton, !composer.trim() && styles.disabled]} disabled={!composer.trim() || publishing} onPress={publishPost}><Text style={styles.postButtonText}>{publishing ? "Posting…" : "Post"}</Text></Pressable></View>
            </View>
          }
          ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyTitle}>Your feed starts here</Text><Text style={styles.muted}>Follow people and join communities to see conversations.</Text></View>}
          renderItem={({ item }) => (
            <View style={styles.postCard}>
              <View style={styles.postAuthor}>
                <View style={styles.postAvatar}><Text style={styles.postAvatarText}>{(item.author?.display_name || item.author?.username || "C")[0].toUpperCase()}</Text></View>
                <View style={{ flex: 1 }}><Text style={styles.authorName}>{item.author?.display_name || item.author?.username || "Conectida member"} {item.author?.is_verified ? "✓" : ""}</Text><Text style={styles.postMeta}>@{item.author?.username || "member"} · {new Date(item.created_at).toLocaleDateString()}</Text></View>
              </View>
              {!!item.title && <Text style={styles.postTitle}>{item.title}</Text>}
              <Text style={styles.postBody}>{item.body}</Text>
              <View style={styles.postActions}><Text style={styles.actionText}>♡ {item.reaction_count ?? 0}</Text><Text style={styles.actionText}>▢ {item.comment_count ?? 0} comments</Text></View>
            </View>
          )}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.otherPage}>
          <Text style={styles.sectionTitle}>{tab}</Text>
          {tab === "Profile" ? <>
            <View style={styles.profileCircle}><Text style={styles.profileInitial}>{(session.user.email ?? "C")[0].toUpperCase()}</Text></View>
            <Text style={styles.profileEmail}>{session.user.email}</Text>
            <Text style={styles.muted}>Your Conectida account</Text>
            <Pressable style={styles.secondaryButton} onPress={() => supabase.auth.signOut()}><Text style={styles.secondaryButtonText}>Sign out</Text></Pressable>
          </> : <Text style={styles.muted}>This section will connect to your Conectida account data in the next mobile feature pass. Your existing web account and data remain unchanged.</Text>}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: BG },
  page: { flex: 1, backgroundColor: BG },
  authPage: { flex: 1, backgroundColor: "#FFFFFF" },
  authInner: { flex: 1, justifyContent: "center", paddingHorizontal: 26, paddingVertical: 24 },
  logoMark: { width: 58, height: 58, borderRadius: 18, backgroundColor: INK, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  logoLetter: { color: "#FFFFFF", fontSize: 30, fontWeight: "800" },
  brand: { fontSize: 31, fontWeight: "800", color: INK, letterSpacing: -1 },
  tagline: { color: MUTED, marginTop: 5, marginBottom: 38, fontSize: 13 },
  authTitle: { color: INK, fontSize: 22, fontWeight: "700", marginBottom: 18 },
  input: { backgroundColor: "#F3F5F9", borderRadius: 13, paddingHorizontal: 15, paddingVertical: 15, marginBottom: 12, color: INK, fontSize: 15 },
  primaryButton: { backgroundColor: BRAND, borderRadius: 13, paddingVertical: 16, alignItems: "center", marginTop: 5 },
  primaryButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  switchAuth: { paddingVertical: 18, alignItems: "center" },
  switchText: { color: BRAND, fontWeight: "600", fontSize: 13 },
  legal: { color: MUTED, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 20 },
  header: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 13, flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#FFFFFF" },
  brandSmall: { color: INK, fontSize: 23, fontWeight: "800", letterSpacing: -0.7 },
  headerSub: { color: MUTED, fontSize: 11, marginTop: 1 },
  avatarButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#E6E9FF", alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: BRAND, fontWeight: "800", fontSize: 16 },
  tabBar: { flexDirection: "row", justifyContent: "space-around", backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E9ECF2" },
  tabItem: { alignItems: "center", paddingTop: 13, paddingBottom: 9, minWidth: 55 },
  tabText: { color: MUTED, fontSize: 12, fontWeight: "600" },
  tabActive: { color: BRAND },
  tabIndicator: { height: 3, width: 22, borderRadius: 3, backgroundColor: BRAND, marginTop: 8 },
  feed: { padding: 14, paddingBottom: 35 },
  composerCard: { backgroundColor: "#FFFFFF", borderRadius: 17, padding: 16, marginBottom: 13, borderWidth: 1, borderColor: "#ECEFF5" },
  sectionTitle: { color: INK, fontSize: 18, fontWeight: "700", marginBottom: 12 },
  composerInput: { minHeight: 76, color: INK, fontSize: 14, textAlignVertical: "top", paddingTop: 10 },
  composerFooter: { borderTopWidth: 1, borderTopColor: "#F0F1F5", paddingTop: 11, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  mutedSmall: { color: MUTED, fontSize: 11 },
  postButton: { backgroundColor: BRAND, borderRadius: 10, paddingHorizontal: 19, paddingVertical: 9 },
  disabled: { opacity: 0.45 },
  postButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  postCard: { backgroundColor: "#FFFFFF", borderRadius: 17, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#ECEFF5" },
  postAuthor: { flexDirection: "row", alignItems: "center", marginBottom: 13 },
  postAvatar: { width: 39, height: 39, borderRadius: 20, backgroundColor: "#E6E9FF", alignItems: "center", justifyContent: "center", marginRight: 10 },
  postAvatarText: { color: BRAND, fontWeight: "800" },
  authorName: { color: INK, fontWeight: "700", fontSize: 13 },
  postMeta: { color: MUTED, fontSize: 10, marginTop: 3 },
  postTitle: { color: INK, fontWeight: "700", fontSize: 16, marginBottom: 7 },
  postBody: { color: "#30394A", fontSize: 14, lineHeight: 21 },
  postActions: { borderTopWidth: 1, borderTopColor: "#F0F1F5", marginTop: 15, paddingTop: 12, flexDirection: "row", gap: 25 },
  actionText: { color: MUTED, fontSize: 12, fontWeight: "600" },
  empty: { alignItems: "center", padding: 30, backgroundColor: "#FFFFFF", borderRadius: 16 },
  emptyTitle: { color: INK, fontWeight: "700", fontSize: 16, marginBottom: 7 },
  muted: { color: MUTED, fontSize: 13, lineHeight: 20, textAlign: "center" },
  otherPage: { padding: 24, alignItems: "center" },
  profileCircle: { width: 86, height: 86, borderRadius: 43, backgroundColor: "#E6E9FF", alignItems: "center", justifyContent: "center", marginVertical: 22 },
  profileInitial: { color: BRAND, fontSize: 34, fontWeight: "800" },
  profileEmail: { color: INK, fontSize: 16, fontWeight: "700", marginBottom: 7 },
  secondaryButton: { marginTop: 25, paddingHorizontal: 26, paddingVertical: 13, borderRadius: 12, backgroundColor: "#E9ECF2" },
  secondaryButtonText: { color: INK, fontWeight: "700" }
});