# Hermes Connect

A terminal-style chat application that connects to multiple Hermes AI Agent instances across different servers. Built with Expo (React Native + Web PWA).

## Architecture

```
┌─────────────────┐     HTTP + Auth Key     ┌──────────────────┐
│   Hermes Connect │  ─────────────────────→ │  Hermes Bridge   │
│   (Expo App)     │    X-Auth-Key header   │  (FastAPI)       │
│                  │                        │                  │
│  - Server Manager│                        │  - Spawns hermes │
│  - Session List  │                        │  - Captures stdout│
│  - Terminal Chat │                        │  - Streams resp  │
└─────────────────┘                        └──────────────────┘
                                                    │
                                                    ▼
                                           ┌──────────────────┐
                                           │  Hermes Agent    │
                                           │  (CLI)           │
                                           └──────────────────┘
```

## Structure

```
Hermes-Connect/
├── bridge/              # FastAPI bridge (server-side)
│   ├── main.py
│   ├── config.yaml
│   └── requirements.txt
├── mobile/              # Expo app (React Native + Web)
│   ├── App.tsx
│   ├── app.json
│   ├── package.json
│   └── src/
│       ├── screens/
│       ├── components/
│       └── stores/
└── docs/
    └── SERVER_SETUP.md  # Copy-paste guide for other servers
```

## Quick Start

### 1. Bridge Setup (Per Server)

```bash
cd bridge/
pip install -r requirements.txt
python main.py
```

Edit `config.yaml` to set your auth key:
```yaml
auth_key: "your-secret-key-here"
port: 8000
```

### 2. Mobile App

```bash
cd mobile/
npm install
npx expo start
```

Scan QR code with Expo Go (mobile) or press `w` for web.

## Multi-Server Support

Each device manages its own connections. No server data is shared between devices.

1. Open Server Manager
2. Tap "Add Server"
3. Enter: Name, URL (http://server-ip:8000), Auth Key
4. Save → Server appears in list
5. Create sessions per server, chat independently

## License

MIT
