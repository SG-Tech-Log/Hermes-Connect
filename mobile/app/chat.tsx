import React, { useState, useEffect } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useStore } from '../stores/useStore';
import API from '../hooks/api';
import Terminal from '../components/Terminal';

export default function ChatScreen() {
  const { sessionId } = useLocalSearchParams();
  const { sessions, servers, addMessage } = useStore();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  
  const session = sessions.find(s => s.id === sessionId);
  const server = servers.find(s => s.id === session?.serverId);
  
  const send = async () => {
    if (!input.trim() || !server) return;
    const msg = input.trim();
    setInput('');
    setLoading(true);
    
    addMessage(sessionId as string, { role: 'user', content: msg, timestamp: new Date().toISOString() });
    
    try {
      const data = await API.chat(server, msg, sessionId as string);
      addMessage(sessionId as string, { role: 'assistant', content: data.response, timestamp: data.timestamp });
    } catch (e: any) {
      addMessage(sessionId as string, { role: 'assistant', content: `Error: ${e.message}`, timestamp: new Date().toISOString() });
    }
    setLoading(false);
  };
  
  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.headerText}>{server?.name || 'Unknown'} · {session?.name || 'Chat'}</Text>
      </View>
      
      <Terminal messages={session?.messages || []} />
      
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Type command..."
          placeholderTextColor="#636366"
          onSubmitEditing={send}
          editable={!loading}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={send} disabled={loading}>
          <Text style={styles.sendText}>{loading ? '...' : '➜'}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0C' },
  header: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#2C2C2E' },
  headerText: { color: '#8E8E93', fontSize: 12, fontFamily: 'monospace' },
  inputBar: { flexDirection: 'row', padding: 12, borderTopWidth: 1, borderTopColor: '#2C2C2E', alignItems: 'center' },
  input: { flex: 1, color: '#FFFFFF', backgroundColor: '#1C1C1E', padding: 10, borderRadius: 6, fontFamily: 'monospace', fontSize: 14 },
  sendBtn: { marginLeft: 10, backgroundColor: '#007AFF', padding: 10, borderRadius: 6, minWidth: 44, alignItems: 'center' },
  sendText: { color: '#FFFFFF', fontSize: 16 },
});
