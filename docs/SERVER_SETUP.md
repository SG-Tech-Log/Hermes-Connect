# Hermes Connect - Server Setup Guide

## Overview

This guide sets up the **Hermes Connect Bridge** on any server running Hermes Agent. The bridge exposes a REST API that the mobile/web PWA uses to communicate with Hermes.

## Prerequisites

- Linux server (Ubuntu/Debian preferred)
- Hermes Agent installed (`hermes --version` works)
- Python 3.10+
- Internet access for pip installs

## Quick Setup (Copy-Paste)

```bash
# 1. Download and run the setup script
curl -fsSL https://raw.githubusercontent.com/SG-Tech-Log/Hermes-Connect/main/bridge/setup.sh | bash

# 2. Get your auth key
cat ~/hermes-bridge/config.yaml | grep auth_key

# 3. Check status
systemctl --user status hermes-bridge
```

## Manual Setup

### Step 1: Install Dependencies

```bash
pip3 install fastapi uvicorn pydantic
# Or: apt install python3-fastapi python3-uvicorn
```

### Step 2: Download Bridge

```bash
mkdir -p ~/hermes-bridge && cd ~/hermes-bridge
curl -fsSL https://raw.githubusercontent.com/SG-Tech-Log/Hermes-Connect/main/bridge/main.py -o main.py
```

### Step 3: Create Config

```bash
cat > config.yaml << 'EOF'
auth_key: "your-secure-random-key-here"
hermes_cmd: "hermes"
host: "0.0.0.0"
port: 8001
EOF
```

**Important:** Generate a strong auth key:
```bash
openssl rand -hex 16
```

### Step 4: Start Bridge

```bash
export HERMES_BRIDGE_KEY=$(grep auth_key config.yaml | awk '{print $2}')
python3 main.py
```

Or use systemd (see `setup.sh` for auto-install).

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `HERMES_BRIDGE_KEY` | Auth key for API access | `change-me` |
| `HERMES_BIN` | Full path to hermes binary | `hermes` |
| `PORT` | HTTP port | `8001` |
| `HOST` | Bind address | `0.0.0.0` |

### Finding Your Hermes Binary

```bash
which hermes
# If not found, use the venv path:
# /root/.hermes/hermes-agent/venv/bin/hermes
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Check bridge + Hermes status |
| `/session/new` | POST | Create new chat session |
| `/sessions` | GET | List all sessions |
| `/chat` | POST | Send message, get response |
| `/history/{id}` | GET | Get session history |
| `/session/{id}` | DELETE | Delete session |

All endpoints require `X-Auth-Key` header.

## Mobile App Connection

1. Open Hermes Connect PWA
2. Go to **Servers** → **Add Server**
3. Enter:
   - **Name**: My Server
   - **URL**: `http://YOUR_SERVER_IP:8001`
   - **Auth Key**: (from config.yaml)
4. Tap **Add Server** — it tests the connection
5. Tap **New Chat** to start

## Security Notes

- **Never expose port 8001 to the internet without HTTPS**
- Use a reverse proxy (Nginx/Caddy) with SSL
- Firewall rule: only allow your mobile IP
- Rotate auth keys periodically

## Troubleshooting

### "Hermes not found"
```bash
which hermes || echo "Install Hermes first"
```

### "Address already in use"
```bash
lsof -i :8001  # Find process
kill -9 <PID>   # Kill it
```

### "Invalid auth key"
- Check `HERMES_BRIDGE_KEY` env var matches what you typed in mobile app
- Restart bridge after changing config

## Files

- `main.py` — Bridge API server
- `config.yaml` — Your local config (not in git)
- `setup.sh` — Auto-install script

## Support

- GitHub Issues: https://github.com/SG-Tech-Log/Hermes-Connect/issues
- Hermes Docs: https://hermes-agent.nousresearch.com/docs/
