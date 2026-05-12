import { Server } from '../stores/useStore';

const API = {
  async checkHealth(server: Pick<Server, 'url' | 'authKey'>): Promise<boolean> {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch(`${server.url}/health`, {
        headers: { 'X-Auth-Key': server.authKey },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      return r.ok;
    } catch {
      return false;
    }
  },

  async chat(server: Server, message: string, sessionId?: string) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 300000);
    const r = await fetch(`${server.url}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Auth-Key': server.authKey },
      body: JSON.stringify({ message, session_id: sessionId }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`Server error ${r.status}`);
    return r.json();
  },

  async newSession(server: Server, name: string) {
    const r = await fetch(`${server.url}/session/new?name=${encodeURIComponent(name)}`, {
      method: 'POST',
      headers: { 'X-Auth-Key': server.authKey },
    });
    if (!r.ok) throw new Error(`Server error ${r.status}`);
    return r.json();
  },

  async getHistory(server: Server, sessionId: string) {
    const r = await fetch(`${server.url}/history/${sessionId}`, {
      headers: { 'X-Auth-Key': server.authKey },
    });
    if (!r.ok) throw new Error(`Server error ${r.status}`);
    return r.json();
  },
};

export default API;
