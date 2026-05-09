import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

interface TerminalProps {
  messages: Array<{ role: string; content: string; timestamp: string }>;
}

export default function Terminal({ messages }: TerminalProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {messages.map((msg, i) => (
        <View key={i} style={styles.line}>
          <Text style={styles.prompt}>{msg.role === 'user' ? '➜' : '◆'}</Text>
          <Text style={[styles.text, msg.role === 'user' ? styles.userText : styles.assistantText]}>
            {msg.content}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0C' },
  content: { padding: 12 },
  line: { flexDirection: 'row', marginBottom: 8 },
  prompt: { color: '#32D74B', marginRight: 8, fontFamily: 'monospace', fontSize: 13 },
  text: { color: '#FFFFFF', fontFamily: 'monospace', fontSize: 13, flex: 1, lineHeight: 18 },
  userText: { color: '#FFFFFF' },
  assistantText: { color: '#8E8E93' },
});
