import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../stores/useStore';

export default function Home() {
  const router = useRouter();
  const { servers, sessions, setCurrentServer, setCurrentSession, addSession } = useStore();
  
  const startChat = (serverId: string) => {
    setCurrentServer(serverId);
    const session = addSession(serverId, `Chat ${sessions.filter(s => s.serverId === serverId).length + 1}`);
    router.push(`/chat?sessionId=${session.id}`);
  };
  
  const resumeChat = (sessionId: string) => {
    setCurrentSession(sessionId);
    router.push(`/chat?sessionId=${sessionId}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Hermes Connect</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/servers')}>
          <Text style={styles.btnText}>⚙ Servers</Text>
        </TouchableOpacity>
      </View>
      
      {servers.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No servers configured</Text>
          <TouchableOpacity style={styles.btnPrimary} onPress={() => router.push('/servers')}>
            <Text style={styles.btnPrimaryText}>Add Server</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {servers.map(s => (
        <View key={s.id} style={styles.serverCard}>
          <Text style={styles.serverName}>{s.name}</Text>
          <Text style={styles.serverUrl}>{s.url}</Text>
          <View style={styles.serverRow}>
            <TouchableOpacity style={styles.btnPrimary} onPress={() => startChat(s.id)}>
              <Text style={styles.btnPrimaryText}>+ New Chat</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
      
      <Text style={styles.sectionTitle}>Active Sessions</Text>
      <FlatList
        data={sessions}
        keyExtractor={s => s.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.sessionCard} onPress={() => resumeChat(item.id)}>
            <Text style={styles.sessionName}>{item.name}</Text>
            <Text style={styles.sessionMeta}>{item.messages.length} msgs · {new Date(item.lastActive).toLocaleTimeString()}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0C', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { color: '#FFFFFF', fontSize: 24, fontWeight: '700' },
  btn: { backgroundColor: '#1C1C1E', padding: 8, borderRadius: 6 },
  btnText: { color: '#007AFF', fontSize: 14 },
  empty: { alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#8E8E93', fontSize: 16, marginBottom: 16 },
  btnPrimary: { backgroundColor: '#007AFF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 6 },
  btnPrimaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  serverCard: { backgroundColor: '#131315', padding: 16, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#2C2C2E' },
  serverName: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', marginBottom: 4 },
  serverUrl: { color: '#8E8E93', fontSize: 12, marginBottom: 12 },
  serverRow: { flexDirection: 'row' },
  sectionTitle: { color: '#8E8E93', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginTop: 20, marginBottom: 12 },
  sessionCard: { backgroundColor: '#1C1C1E', padding: 14, borderRadius: 6, marginBottom: 8 },
  sessionName: { color: '#FFFFFF', fontSize: 14 },
  sessionMeta: { color: '#636366', fontSize: 12, marginTop: 4 },
});
