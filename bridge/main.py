import os
import yaml
import json
import uuid
import asyncio
import subprocess
from datetime import datetime
from typing import Optional, List, Dict
from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

# ── Load Config ─────────────────────────────────────────────────────────────
CONFIG_PATH = os.path.join(os.path.dirname(__file__), "config.yaml")
with open(CONFIG_PATH, "r") as f:
    config = yaml.safe_load(f)

AUTH_KEY = config.get("auth_key", "default-key")
PORT = config.get("port", 8000)
HOST = config.get("host", "0.0.0.0")
HERMES_PATH = config.get("hermes_path", "hermes")
MAX_RESPONSE_TIME = config.get("max_response_time", 120)

# ── In-Memory Session Store ─────────────────────────────────────────────────
# Note: For production, use Redis or SQLite. This is simple per-server storage.
sessions: Dict[str, Dict] = {}

# ── FastAPI App ─────────────────────────────────────────────────────────────
app = FastAPI(title="Hermes Bridge", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Models ──────────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    session_name: Optional[str] = None

class ServerInfo(BaseModel):
    name: str
    url: str
    status: str
    version: str = "1.0.0"

# ── Auth Helper ─────────────────────────────────────────────────────────────
def verify_auth(x_auth_key: Optional[str] = Header(None)):
    if not x_auth_key or x_auth_key != AUTH_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing auth key")
    return True

# ── Endpoints ───────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    """Health check + server info."""
    hermes_installed = False
    try:
        result = subprocess.run(
            [HERMES_PATH, "--version"],
            capture_output=True,
            text=True,
            timeout=5
        )
        hermes_installed = result.returncode == 0
    except:
        pass

    return {
        "status": "ok",
        "hermes_installed": hermes_installed,
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat()
    }

@app.post("/chat")
async def chat(req: ChatRequest, x_auth_key: Optional[str] = Header(None)):
    """Send a message to Hermes and get response."""
    verify_auth(x_auth_key)

    # Create or resume session
    session_id = req.session_id or str(uuid.uuid4())
    if session_id not in sessions:
        sessions[session_id] = {
            "id": session_id,
            "name": req.session_name or f"Session {len(sessions) + 1}",
            "created_at": datetime.utcnow().isoformat(),
            "messages": []
        }

    session = sessions[session_id]

    # Add user message
    user_msg = {
        "role": "user",
        "content": req.message,
        "timestamp": datetime.utcnow().isoformat()
    }
    session["messages"].append(user_msg)

    # Build conversation history for Hermes context
    history_text = ""
    for msg in session["messages"][-10:]:  # Last 10 messages for context
        prefix = "User: " if msg["role"] == "user" else "Assistant: "
        history_text += f"{prefix}{msg['content']}\n"

    # Spawn Hermes process
    full_prompt = f"{history_text}User: {req.message}\n"

    try:
        proc = subprocess.Popen(
            [HERMES_PATH, "chat", "-q", full_prompt],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            env={**os.environ, "HERMES_HOME": os.path.expanduser("~/.hermes")}
        )

        stdout, stderr = proc.communicate(timeout=MAX_RESPONSE_TIME)

        if proc.returncode != 0:
            response_text = f"[Hermes Error] {stderr or 'Unknown error'}"
        else:
            response_text = stdout.strip()

    except subprocess.TimeoutExpired:
        proc.kill()
        response_text = "[Timeout] Hermes took too long to respond."
    except Exception as e:
        response_text = f"[Bridge Error] {str(e)}"

    # Add assistant message
    assistant_msg = {
        "role": "assistant",
        "content": response_text,
        "timestamp": datetime.utcnow().isoformat()
    }
    session["messages"].append(assistant_msg)

    return {
        "session_id": session_id,
        "session_name": session["name"],
        "response": response_text,
        "timestamp": assistant_msg["timestamp"]
    }

@app.get("/sessions")
async def list_sessions(x_auth_key: Optional[str] = Header(None)):
    """List all sessions for this server."""
    verify_auth(x_auth_key)
    return {
        "sessions": [
            {
                "id": s["id"],
                "name": s["name"],
                "created_at": s["created_at"],
                "message_count": len(s["messages"])
            }
            for s in sessions.values()
        ]
    }

@app.get("/sessions/{session_id}")
async def get_session(session_id: str, x_auth_key: Optional[str] = Header(None)):
    """Get full session with message history."""
    verify_auth(x_auth_key)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    return sessions[session_id]

@app.post("/sessions/{session_id}/rename")
async def rename_session(session_id: str, name: str, x_auth_key: Optional[str] = Header(None)):
    """Rename a session."""
    verify_auth(x_auth_key)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    sessions[session_id]["name"] = name
    return {"id": session_id, "name": name}

@app.delete("/sessions/{session_id}")
async def delete_session(session_id: str, x_auth_key: Optional[str] = Header(None)):
    """Delete a session."""
    verify_auth(x_auth_key)
    if session_id in sessions:
        del sessions[session_id]
    return {"deleted": True}

@app.post("/sessions/new")
async def new_session(name: Optional[str] = None, x_auth_key: Optional[str] = Header(None)):
    """Create a new empty session."""
    verify_auth(x_auth_key)
    session_id = str(uuid.uuid4())
    sessions[session_id] = {
        "id": session_id,
        "name": name or f"Session {len(sessions) + 1}",
        "created_at": datetime.utcnow().isoformat(),
        "messages": []
    }
    return {"id": session_id, "name": sessions[session_id]["name"]}

# ── Run ────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    print(f"🚀 Hermes Bridge starting on http://{HOST}:{PORT}")
    print(f"🔑 Auth Key: {AUTH_KEY}")
    print(f"🤖 Hermes Path: {HERMES_PATH}")
    uvicorn.run(app, host=HOST, port=PORT)
