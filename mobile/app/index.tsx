import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore, Session } from '../stores/useStore';

export default function Home() {
  const router = useRouter();
  const { servers, sessions, addSession } = useStore();

  const startChat = (serverId: string) => {
    const count = sessions.filter(s => s.serverId === serverId).length;
    const session = addSession(serverId, `Chat ${count + 1}`);
    router.push(`/chat?sessionId=${session.id}`);
  };

  const resumeChat = (session: Session) => {
    router.push(`/chat?sessionId=${session.id}`);
  };

  const recentSessions = [...sessions]
    .sort((a, b) => new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime())
    .slice(0, 10);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  return (
    <SafeAreaView style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.logo}>⚡</Text>
          <Text style={s.title}>Hermes</Text>
          <Text style={s.subtitle}>Connect</Text>
        </View>
        <TouchableOpacity style={s.settingsBtn} onPress={() => router.push('/servers')} activeOpacity={0.7}>
          <Text style={s.settingsIcon}>⚙</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Servers */}
        {servers.length === 0 ? (
          <TouchableOpacity style={s.emptyCard} onPress={() => router.push('/servers')} activeOpacity={0.8}>
            <Text style={s.emptyIcon}>＋</Text>
            <Text style={s.emptyTitle}>Add your first server</Text>
            <Text style={s.emptyDesc}>Connect to a Hermes instance to start chatting</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.serverGrid}>
            {servers.map(srv => (
              <TouchableOpacity
                key={srv.id}
                style={s.serverCard}
                onPress={() => startChat(srv.id)}
                activeOpacity={0.7}
              >
                <View style={s.serverTop}>
                  <View style={[s.dot, srv.status === 'online' ? s.dotOn : srv.status === 'offline' ? s.dotOff : s.dotWait]} />
                  <Text style={s.serverName} numberOfLines={1}>{srv.name}</Text>
                </View>
                <Text style={s.serverUrl} numberOfLines={1}>{srv.url.replace(/^https?:\/\//, '')}</Text>
                <View style={s.newChatBadge}>
                  <Text style={s.newChatText}>＋ New Chat</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Sessions */}
        {recentSessions.length > 0 && (
          <>
            <Text style={s.sectionLabel}>RECENT</Text>
            {recentSessions.map(sess => {
              const srv = servers.find(s => s.id === sess.serverId);
              const lastMsg = sess.messages[sess.messages.length - 1];
              return (
                <TouchableOpacity
                  key={sess.id}
                  style={s.sessionRow}
                  onPress={() => resumeChat(sess)}
                  activeOpacity={0.7}
                >
                  <View style={s.sessionLeft}>
                    <Text style={s.sessionName} numberOfLines={1}>{sess.name}</Text>
                    <Text style={s.sessionPreview} numberOfLines={1}>
                      {lastMsg ? (lastMsg.role === 'user' ? '→ ' : '← ') + lastMsg.content : 'No messages yet'}
                    </Text>
                  </View>
                  <View style={s.sessionRight}>
                    <Text style={s.sessionTime}>{timeAgo(sess.lastActive)}</Text>
                    <Text style={s.sessionServer} numberOfLines={1}>{srv?.name || '?'}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}
      </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  logo: { fontSize: 28, marginBottom: 2 },
  title: { color: '#FAFAFA', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: '#71717A', fontSize: 14, fontWeight: '500', marginTop: -2 },
  settingsBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#18181B', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#27272A',
  },
  settingsIcon: { fontSize: 18, color: '#A1A1AA' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 12 },

  // Empty state
  emptyCard: {
    backgroundColor: '#18181B', borderRadius: 16, padding: 32, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#27272A', borderStyle: 'dashed',
  },
  emptyIcon: { fontSize: 36, color: '#3F3F46', marginBottom: 12 },
  emptyTitle: { color: '#FAFAFA', fontSize: 17, fontWeight: '700', marginBottom: 6 },
  emptyDesc: { color: '#71717A', fontSize: 13, textAlign: 'center', lineHeight: 18 },

  // Server grid
  serverGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  serverCard: {
    backgroundColor: '#18181B', borderRadius: 14, padding: 16, width: '48%',
    borderWidth: 1, borderColor: '#27272A',
  },
  serverTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  dotOn: { backgroundColor: '#22C55E' },
  dotOff: { backgroundColor: '#EF4444' },
  dotWait: { backgroundColor: '#F59E0B' },
  serverName: { color: '#FAFAFA', fontSize: 15, fontWeight: '700', flex: 1 },
  serverUrl: { color: '#52525B', fontSize: 11, marginBottom: 12 },
  newChatBadge: {
    backgroundColor: '#2563EB', borderRadius: 8, paddingVertical: 6, alignItems: 'center',
  },
  newChatText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },

  // Sessions
  sectionLabel: {
    color: '#52525B', fontSize: 11, fontWeight: '700', letterSpacing: 1.2,
    marginTop: 28, marginBottom: 12,
  },
  sessionRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#18181B', borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: '#1E1E22',
  },
  sessionLeft: { flex: 1, marginRight: 12 },
  sessionName: { color: '#E4E4E7', fontSize: 14, fontWeight: '600' },
  sessionPreview: { color: '#52525B', fontSize: 12, marginTop: 3 },
  sessionRight: { alignItems: 'flex-end' },
  sessionTime: { color: '#52525B', fontSize: 11, fontWeight: '600' },
  sessionServer: { color: '#3F3F46', fontSize: 10, marginTop: 3 },
});
