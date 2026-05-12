import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, Platform, Alert, KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useStore, Server } from '../stores/useStore';
import API from '../hooks/api';

export default function ServersScreen() {
  const router = useRouter();
  const { servers, addServer, removeServer, setServerStatus } = useStore();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [showForm, setShowForm] = useState(servers.length === 0);

  const add = async () => {
    if (!name.trim() || !url.trim() || !key.trim()) {
      Alert.alert('Missing fields', 'Fill in all fields to add a server.');
      return;
    }
    setTesting(true);
    let cleanUrl = url.trim();
    if (!cleanUrl.startsWith('http')) cleanUrl = 'http://' + cleanUrl;
    cleanUrl = cleanUrl.replace(/\/+$/, '');

    const ok = await API.checkHealth({ url: cleanUrl, authKey: key.trim() });
    if (ok) {
      addServer({ name: name.trim(), url: cleanUrl, authKey: key.trim() });
      setName(''); setUrl(''); setKey('');
      setShowForm(false);
    } else {
      Alert.alert('Connection failed', 'Server unreachable or invalid auth key.');
    }
    setTesting(false);
  };

  const test = async (srv: Server) => {
    setServerStatus(srv.id, 'checking');
    const ok = await API.checkHealth(srv);
    setServerStatus(srv.id, ok ? 'online' : 'offline');
  };

  const confirmRemove = (srv: Server) => {
    Alert.alert('Remove server', `Remove "${srv.name}" and all its sessions?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeServer(srv.id) },
    ]);
  };

  return (
    <SafeAreaView style={s.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn} activeOpacity={0.7}>
            <Text style={s.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Servers</Text>
          {!showForm && (
            <TouchableOpacity onPress={() => setShowForm(true)} style={s.addBtn} activeOpacity={0.7}>
              <Text style={s.addBtnText}>＋</Text>
            </TouchableOpacity>
          )}
          {showForm && <View style={{ width: 44 }} />}
        </View>

        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Add form */}
          {showForm && (
            <View style={s.form}>
              <Text style={s.formTitle}>Add Server</Text>
              <View style={s.inputGroup}>
                <Text style={s.label}>Name</Text>
                <TextInput
                  style={s.input}
                  placeholder="My Server"
                  placeholderTextColor="#3F3F46"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
              <View style={s.inputGroup}>
                <Text style={s.label}>URL</Text>
                <TextInput
                  style={s.input}
                  placeholder="http://103.150.136.184:8001"
                  placeholderTextColor="#3F3F46"
                  value={url}
                  onChangeText={setUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>
              <View style={s.inputGroup}>
                <Text style={s.label}>Auth Key</Text>
                <TextInput
                  style={s.input}
                  placeholder="paste your key"
                  placeholderTextColor="#3F3F46"
                  value={key}
                  onChangeText={setKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry
                />
              </View>
              <TouchableOpacity
                style={[s.primaryBtn, testing && s.primaryBtnDisabled]}
                onPress={add}
                disabled={testing}
                activeOpacity={0.8}
              >
                <Text style={s.primaryBtnText}>{testing ? 'Testing connection…' : 'Connect'}</Text>
              </TouchableOpacity>
              {servers.length > 0 && (
                <TouchableOpacity onPress={() => setShowForm(false)} style={s.cancelLink} activeOpacity={0.7}>
                  <Text style={s.cancelText}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Server list */}
          {servers.length > 0 && (
            <>
              <Text style={s.sectionLabel}>{showForm ? 'EXISTING SERVERS' : 'YOUR SERVERS'}</Text>
              {servers.map(srv => (
                <View key={srv.id} style={s.card}>
                  <View style={s.cardHeader}>
                    <View style={[s.statusDot, srv.status === 'online' ? s.dotOn : srv.status === 'offline' ? s.dotOff : s.dotWait]} />
                    <Text style={s.cardName} numberOfLines={1}>{srv.name}</Text>
                    <TouchableOpacity onPress={() => test(srv)} activeOpacity={0.7}>
                      <Text style={s.testBtn}>Test</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={s.cardUrl}>{srv.url}</Text>
                  <View style={s.cardActions}>
                    <TouchableOpacity onPress={() => confirmRemove(srv)} activeOpacity={0.7}>
                      <Text style={s.removeBtn}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          )}
        </ScrollView>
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
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#1E1E22',
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backIcon: { color: '#FAFAFA', fontSize: 28, fontWeight: '300' },
  headerTitle: { color: '#FAFAFA', fontSize: 17, fontWeight: '700' },
  addBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center',
  },
  addBtnText: { color: '#FFF', fontSize: 22, fontWeight: '300' },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },

  // Form
  form: {
    backgroundColor: '#18181B', borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: '#27272A', marginBottom: 24,
  },
  formTitle: { color: '#FAFAFA', fontSize: 18, fontWeight: '700', marginBottom: 16 },
  inputGroup: { marginBottom: 14 },
  label: { color: '#71717A', fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: '#09090B', color: '#FAFAFA', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    borderWidth: 1, borderColor: '#27272A',
  },
  primaryBtn: {
    backgroundColor: '#2563EB', borderRadius: 12, paddingVertical: 14,
    alignItems: 'center', marginTop: 4,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  cancelLink: { alignItems: 'center', marginTop: 14 },
  cancelText: { color: '#71717A', fontSize: 14 },

  // Server cards
  sectionLabel: {
    color: '#52525B', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 14,
  },
  card: {
    backgroundColor: '#18181B', borderRadius: 14, padding: 16, marginBottom: 10,
    borderWidth: 1, borderColor: '#1E1E22',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
  dotOn: { backgroundColor: '#22C55E' },
  dotOff: { backgroundColor: '#EF4444' },
  dotWait: { backgroundColor: '#F59E0B' },
  cardName: { color: '#E4E4E7', fontSize: 16, fontWeight: '700', flex: 1 },
  testBtn: { color: '#2563EB', fontSize: 13, fontWeight: '600' },
  cardUrl: { color: '#52525B', fontSize: 12, marginTop: 6, marginLeft: 18 },
  cardActions: { flexDirection: 'row', marginTop: 12, marginLeft: 18 },
  removeBtn: { color: '#EF4444', fontSize: 13, fontWeight: '600' },
});
