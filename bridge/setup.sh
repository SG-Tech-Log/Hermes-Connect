#!/bin/bash
# Hermes Connect Bridge Setup Script
# Run on any server with Hermes installed

set -e

echo "🔧 Hermes Connect Bridge Setup"
echo "==============================="

# Check Hermes
if ! command -v hermes &> /dev/null; then
    echo "❌ Hermes not found. Install first: curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash"
    exit 1
fi

echo "✅ Hermes found: $(hermes --version 2>/dev/null || echo 'unknown')"

# Create directory
BRIDGE_DIR="$HOME/hermes-bridge"
mkdir -p "$BRIDGE_DIR"
cd "$BRIDGE_DIR"

# Install Python deps
pip3 install fastapi uvicorn pydantic pyyaml 2>/dev/null || pip install fastapi uvicorn pydantic pyyaml

# Download bridge files
if [ ! -f "main.py" ]; then
    echo "📥 Downloading bridge files..."
    curl -fsSL https://raw.githubusercontent.com/SG-Tech-Log/Hermes-Connect/main/bridge/main.py -o main.py
    curl -fsSL https://raw.githubusercontent.com/SG-Tech-Log/Hermes-Connect/main/bridge/requirements.txt -o requirements.txt
fi

# Create config
if [ ! -f "config.yaml" ]; then
    echo "⚙️  Creating config.yaml..."
    cat > config.yaml << 'EOF'
auth_key: "$(openssl rand -hex 16)"
hermes_cmd: "hermes"
host: "0.0.0.0"
port: 8000
session_timeout: 3600
EOF
    echo "🔑 Generated auth key: $(grep auth_key config.yaml | cut -d'"' -f2)"
fi

# Create systemd service
SERVICE_FILE="$HOME/.config/systemd/user/hermes-bridge.service"
mkdir -p "$(dirname "$SERVICE_FILE")"

cat > "$SERVICE_FILE" << EOF
[Unit]
Description=Hermes Connect Bridge
After=network.target

[Service]
Type=simple
WorkingDirectory=$BRIDGE_DIR
ExecStart=$(which python3) $BRIDGE_DIR/main.py
Restart=always
RestartSec=5
Environment="HERMES_BRIDGE_KEY=$(grep auth_key config.yaml | cut -d'"' -f2)"

[Install]
WantedBy=default.target
EOF

# Enable linger
loginctl enable-linger "$USER" 2>/dev/null || true

# Reload and start
systemctl --user daemon-reload
systemctl --user enable hermes-bridge
systemctl --user start hermes-bridge

echo ""
echo "✅ Bridge installed and started!"
echo "📋 Config: $BRIDGE_DIR/config.yaml"
echo "🔑 Auth Key: $(grep auth_key config.yaml | cut -d'"' -f2)"
echo "🌐 API URL: http://$(hostname -I | awk '{print $1}'):8000"
echo ""
echo "📱 Add to mobile app:"
echo "   Server URL: http://$(hostname -I | awk '{print $1}'):8000"
echo "   Auth Key: $(grep auth_key config.yaml | cut -d'"' -f2)"
echo ""
echo "🔍 Check status: systemctl --user status hermes-bridge"
echo "📊 View logs: journalctl --user -u hermes-bridge -f"
