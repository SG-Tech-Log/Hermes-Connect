import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../stores/useStore';
import API from '../hooks/api';

export default function ServersScreen() {
  const router = useRouter();
  const { servers, addServer, removeServer, setServerStatus } = useStore();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [testing, setTesting] = useState(false);
  
  const add = async () => {
    if (!name || !url || !key) return;
    setTesting(true);
    const tempServer = { id: 'temp', name, url, authKey: key, status: 'checking' as const };
    const ok = await API.checkHealth(tempServer);
    if (ok) {
      addServer({ name, url, authKey: key });
      setName(''); setUrl(''); setKey('');
      router.back();
    } else {
      alert('Server unreachable or invalid key');
    }
    setTesting(false);
  };
  
  const test = async (s: any) => {
    setServerStatus(s.id, 'checking');
    const ok = await API.checkHealth(s);
    setServerStatus(s.id, ok ? 'online' : 'offline');
  };
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add Server</Text>
      <TextInput style={styles.input} placeholder="Name (e.g. Home Server)" placeholderTextColor="#636366" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="URL (e.g. http://103.150.136.184:8001)" placeholderTextColor="#636366" value={url} onChangeText={setUrl} autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Auth Key" placeholderTextColor="#636366" value={key} onChangeText={setKey} secureTextEntry />
      
      <TouchableOpacity style={styles.btn} onPress={add} disabled={testing}>
        <Text style={styles.btnText}>{testing ? 'Testing...' : 'Add Server'}</Text>
      </TouchableOpacity>
      
      <Text style={styles.section}>Configured Servers</Text>
      <FlatList
        data={servers}
        keyExtractor={s => s.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.name}>{item.name}</Text>
              <View style={[styles.dot, item.status === 'online' ? styles.online : item.status === 'offline' ? styles.offline : styles.checking]} />
            </View>
            <Text style={styles.url}>{item.url}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => test(item)}><Text style={styles.action}>Test</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => removeServer(item.id)}><Text style={[styles.action, styles.danger]}>Remove</Text></TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0C', padding: 16 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '700', marginBottom: 16 },
  input: { backgroundColor: '#1C1C1E', color: '#FFFFFF', padding: 12, borderRadius: 6, marginBottom: 12, fontSize: 14 },
  btn: { backgroundColor: '#007AFF', padding: 12, borderRadius: 6, alignItems: 'center', marginBottom: 24 },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  section: { color: '#8E8E93', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  card: { backgroundColor: '#131315', padding: 14, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#2C2C2E' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  url: { color: '#8E8E93', fontSize: 12, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  online: { backgroundColor: '#32D74B' },
  offline: { backgroundColor: '#FF3B30' },
  checking: { backgroundColor: '#FF9500' },
  actions: { flexDirection: 'row', marginTop: 10, gap: 16 },
  action: { color: '#007AFF', fontSize: 14 },
  danger: { color: '#FF3B30' },
});
