import { useStore, Server } from '../stores/useStore';

const API = {
  async checkHealth(server: Server) {
    try {
      const r = await fetch(`${server.url}/health`, { method: 'GET', headers: { 'X-Auth-Key': server.authKey } });
      return r.ok;
    } catch { return false; }
  },
  
  async chat(server: Server, message: string, sessionId?: string) {
    const r = await fetch(`${server.url}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Auth-Key': server.authKey },
      body: JSON.stringify({ message, session_id: sessionId }),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
  
  async newSession(server: Server, name: string) {
    const r = await fetch(`${server.url}/session/new?name=${encodeURIComponent(name)}`, {
      method: 'POST',
      headers: { 'X-Auth-Key': server.authKey },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
  
  async getHistory(server: Server, sessionId: string) {
    const r = await fetch(`${server.url}/history/${sessionId}`, {
      headers: { 'X-Auth-Key': server.authKey },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
};

export default API;
