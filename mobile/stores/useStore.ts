import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface Server {
  id: string;
  name: string;
  url: string;
  authKey: string;
  status: 'online' | 'offline' | 'checking';
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Session {
  id: string;
  serverId: string;
  name: string;
  messages: Message[];
  createdAt: string;
  lastActive: string;
}

interface AppState {
  servers: Server[];
  sessions: Session[];
  currentServerId: string | null;
  currentSessionId: string | null;
  
  addServer: (server: Omit<Server, 'id' | 'status'>) => void;
  removeServer: (id: string) => void;
  setServerStatus: (id: string, status: Server['status']) => void;
  
  addSession: (serverId: string, name: string) => Session;
  removeSession: (id: string) => void;
  addMessage: (sessionId: string, message: Message) => void;
  setCurrentServer: (id: string | null) => void;
  setCurrentSession: (id: string | null) => void;
  getServerById: (id: string) => Server | undefined;
  getSessionById: (id: string) => Session | undefined;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      servers: [],
      sessions: [],
      currentServerId: null,
      currentSessionId: null,
      
      addServer: (server) => {
        const id = Math.random().toString(36).slice(2, 10);
        set({ servers: [...get().servers, { ...server, id, status: 'checking' }] });
      },
      removeServer: (id) => {
        set({ 
          servers: get().servers.filter(s => s.id !== id),
          sessions: get().sessions.filter(s => s.serverId !== id)
        });
      },
      setServerStatus: (id, status) => {
        set({ servers: get().servers.map(s => s.id === id ? { ...s, status } : s) });
      },
      
      addSession: (serverId, name) => {
        const id = Math.random().toString(36).slice(2, 10);
        const session: Session = {
          id,
          serverId,
          name,
          messages: [],
          createdAt: new Date().toISOString(),
          lastActive: new Date().toISOString(),
        };
        set({ sessions: [...get().sessions, session], currentSessionId: id });
        return session;
      },
      removeSession: (id) => {
        set({ sessions: get().sessions.filter(s => s.id !== id) });
      },
      addMessage: (sessionId, message) => {
        set({
          sessions: get().sessions.map(s =>
            s.id === sessionId
              ? { ...s, messages: [...s.messages, message], lastActive: new Date().toISOString() }
              : s
          )
        });
      },
      setCurrentServer: (id) => set({ currentServerId: id }),
      setCurrentSession: (id) => set({ currentSessionId: id }),
      getServerById: (id) => get().servers.find(s => s.id === id),
      getSessionById: (id) => get().sessions.find(s => s.id === id),
    }),
    { name: 'hermes-connect-storage', storage: createJSONStorage(() => localStorage) }
  )
);
