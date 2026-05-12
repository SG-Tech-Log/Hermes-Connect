import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

interface TerminalProps {
  messages: Array<{ role: string; content: string; timestamp: string }>;
}

export default function Terminal({ messages }: TerminalProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {messages.map((msg, i) => (
        <View key={i} style={[styles.line, msg.role === 'user' ? styles.userLine : styles.assistantLine]}>
          <Text style={[styles.text, msg.role === 'user' ? styles.userText : styles.assistantText]}>
            {msg.content}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090B' },
  content: { padding: 16 },
  line: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 8 },
  userLine: { backgroundColor: '#2563EB', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  assistantLine: { backgroundColor: '#1E1E22', alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#27272A' },
  text: { fontSize: 15, lineHeight: 21 },
  userText: { color: '#FFFFFF' },
  assistantText: { color: '#D4D4D8' },
});
