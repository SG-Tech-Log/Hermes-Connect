import React, { useState, useRef, useEffect } from 'react';
import {
  View, TextInput, TouchableOpacity, Text, StyleSheet,
  KeyboardAvoidingView, Platform, SafeAreaView, ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useStore, Message } from '../stores/useStore';
import API from '../hooks/api';

export default function ChatScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { sessions, servers, addMessage, removeSession } = useStore();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const session = sessions.find(s => s.id === sessionId);
  const server = servers.find(s => s.id === session?.serverId);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 100);
  }, [session?.messages.length]);

  const send = async () => {
    if (!input.trim() || !server || !sessionId || loading) return;
    const msg = input.trim();
    setInput('');
    setLoading(true);

    addMessage(sessionId, { role: 'user', content: msg, timestamp: new Date().toISOString() });

    try {
      const data = await API.chat(server, msg, sessionId);
      addMessage(sessionId, { role: 'assistant', content: data.response, timestamp: data.timestamp });
    } catch (e: any) {
      addMessage(sessionId, {
        role: 'assistant',
        content: `⚠ ${e.message || 'Connection error'}`,
        timestamp: new Date().toISOString(),
      });
    }
    setLoading(false);
  };

  if (!session || !server) {
    return (
      <SafeAreaView style={s.root}>
        <View style={s.errorWrap}>
          <Text style={s.errorText}>Session not found</Text>
          <TouchableOpacity onPress={() => router.replace('/')} style={s.backHomeBtn} activeOpacity={0.8}>
            <Text style={s.backHomeText}>Go Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn} activeOpacity={0.7}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={s.headerCenter}>
          <Text style={s.headerTitle} numberOfLines={1}>{session.name}</Text>
          <Text style={s.headerSub} numberOfLines={1}>{server.name}</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          style={s.messages}
          contentContainerStyle={s.messagesContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {session.messages.length === 0 && (
            <View style={s.welcomeCard}>
              <Text style={s.welcomeIcon}>⚡</Text>
              <Text style={s.welcomeTitle}>Start chatting</Text>
              <Text style={s.welcomeDesc}>Type a message below to talk to Hermes</Text>
            </View>
          )}

          {session.messages.map((msg, i) => (
            <View key={i} style={[s.bubble, msg.role === 'user' ? s.userBubble : s.assistantBubble]}>
              <Text style={[s.bubbleText, msg.role === 'user' ? s.userText : s.assistantText]}>
                {msg.content}
              </Text>
              <Text style={[s.bubbleTime, msg.role === 'user' ? s.userTime : s.assistantTime]}>
                {formatTime(msg.timestamp)}
              </Text>
            </View>
          ))}

          {loading && (
            <View style={[s.bubble, s.assistantBubble]}>
              <View style={s.typingRow}>
                <ActivityIndicator size="small" color="#71717A" />
                <Text style={s.typingText}>Thinking…</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input bar */}
        <View style={s.inputBar}>
          <TextInput
            style={s.input}
            value={input}
            onChangeText={setInput}
            placeholder="Type a message…"
            placeholderTextColor="#52525B"
            onSubmitEditing={send}
            returnKeyType="send"
            editable={!loading}
            multiline
            maxLength={10000}
          />
          <TouchableOpacity
            style={[s.sendBtn, (!input.trim() || loading) && s.sendBtnDisabled]}
            onPress={send}
            disabled={!input.trim() || loading}
            activeOpacity={0.7}
          >
            <Text style={s.sendIcon}>↑</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#09090B',
    paddingTop: Platform.OS === 'android' ? 32 : 0,
  },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#1E1E22',
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backIcon: { color: '#FAFAFA', fontSize: 28, fontWeight: '300' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { color: '#FAFAFA', fontSize: 16, fontWeight: '700' },
  headerSub: { color: '#52525B', fontSize: 11, marginTop: 1 },

  // Messages
  messages: { flex: 1, backgroundColor: '#09090B' },
  messagesContent: { padding: 16, paddingBottom: 8 },

  // Welcome
  welcomeCard: { alignItems: 'center', paddingVertical: 48 },
  welcomeIcon: { fontSize: 32, marginBottom: 12 },
  welcomeTitle: { color: '#FAFAFA', fontSize: 18, fontWeight: '700', marginBottom: 6 },
  welcomeDesc: { color: '#52525B', fontSize: 13, textAlign: 'center' },

  // Bubbles
  bubble: {
    maxWidth: '82%', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10,
    marginBottom: 8,
  },
  userBubble: {
    backgroundColor: '#2563EB', alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: '#1E1E22', alignSelf: 'flex-start',
    borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#27272A',
  },
  bubbleText: { fontSize: 15, lineHeight: 21 },
  userText: { color: '#FFFFFF' },
  assistantText: { color: '#D4D4D8' },
  bubbleTime: { fontSize: 10, marginTop: 4 },
  userTime: { color: 'rgba(255,255,255,0.5)', textAlign: 'right' },
  assistantTime: { color: '#52525B' },

  // Typing
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { color: '#71717A', fontSize: 13, fontStyle: 'italic' },

  // Input bar
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 12, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: '#1E1E22',
    backgroundColor: '#09090B',
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
  },
  input: {
    flex: 1, backgroundColor: '#18181B', color: '#FAFAFA',
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 15, maxHeight: 100,
    borderWidth: 1, borderColor: '#27272A',
  },
  sendBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center',
    marginLeft: 8, marginBottom: 1,
  },
  sendBtnDisabled: { backgroundColor: '#1E293B' },
  sendIcon: { color: '#FFF', fontSize: 20, fontWeight: '700', marginTop: -1 },

  // Error
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#71717A', fontSize: 16, marginBottom: 16 },
  backHomeBtn: { backgroundColor: '#2563EB', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  backHomeText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
});
