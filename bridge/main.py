#!/usr/bin/env python3
"""
Hermes Connect - FastAPI Bridge v2
Correctly invokes hermes chat -q with --quiet --yolo flags
"""

import os
import subprocess
import time
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn
import yaml

# ── Config ──────────────────────────────────────────────────────────
_CFG_PATH = Path(__file__).parent / "config.yaml"
_cfg = {}
if _CFG_PATH.exists():
    with open(_CFG_PATH) as f:
        _cfg = yaml.safe_load(f) or {}

AUTH_KEY = os.getenv("HERMES_BRIDGE_KEY", _cfg.get("auth_key", "change-me-in-production"))
HERMES_BIN = os.getenv("HERMES_BIN", _cfg.get("hermes_path", _cfg.get("hermes_cmd", "hermes")))
PORT = int(os.getenv("PORT", str(_cfg.get("port", 8001))))
HOST = os.getenv("HOST", _cfg.get("host", "0.0.0.0"))

# ── Stores ──────────────────────────────────────────────────────────
sessions: Dict[str, dict] = {}
history: Dict[str, List[dict]] = {}

# ── Models ──────────────────────────────────────────────────────────
class ChatReq(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    session_id: Optional[str] = None

class ChatResp(BaseModel):
    session_id: str
    response: str
    timestamp: str

class SessionInfo(BaseModel):
    session_id: str
    name: str
    created_at: str
    last_active: str
    message_count: int

# ── App ─────────────────────────────────────────────────────────────
app = FastAPI(title="Hermes Connect", version="2.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
START = time.time()

def verify(key: Optional[str] = Header(None, alias="X-Auth-Key")):
    if not key or key != AUTH_KEY:
        raise HTTPException(status_code=403, detail="Invalid auth key")
    return key

def run_hermes(msg: str) -> str:
    cmd = [HERMES_BIN, "chat", "-q", msg, "--yolo", "--quiet"]
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=300, cwd=str(Path.home()))
        return r.stdout.strip() or r.stderr.strip() or "(empty)"
    except subprocess.TimeoutExpired:
        return "(timeout)"
    except Exception as e:
        return f"(error: {e})"

@app.get("/health")
def health():
    ver = "unknown"
    try:
        v = subprocess.run([HERMES_BIN, "--version"], capture_output=True, text=True, timeout=5)
        ver = v.stdout.strip()[:50] if v.returncode == 0 else "not found"
    except: pass
    return {"status": "ok", "hermes": ver, "sessions": len(sessions), "uptime": int(time.time()-START)}

@app.post("/session/new")
def new_session(name: str = "New Chat", auth=Header(..., alias="X-Auth-Key")):
    verify(auth)
    sid = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    sessions[sid] = {"sid": sid, "name": name, "created": now, "active": now}
    history[sid] = []
    return {"session_id": sid, "name": name, "created_at": now, "last_active": now, "message_count": 0}

@app.get("/sessions")
def list_sessions(auth=Header(..., alias="X-Auth-Key")):
    verify(auth)
    return [{"session_id": s["sid"], "name": s["name"], "created_at": s["created"], 
             "last_active": s["active"], "message_count": len(history.get(s["sid"], []))}
            for s in sorted(sessions.values(), key=lambda x: x["active"], reverse=True)]

@app.post("/chat")
def chat(req: ChatReq, auth=Header(..., alias="X-Auth-Key")):
    verify(auth)
    sid = req.session_id or str(uuid.uuid4())
    if sid not in sessions:
        now = datetime.utcnow().isoformat()
        sessions[sid] = {"sid": sid, "name": "New Chat", "created": now, "active": now}
        history[sid] = []
    
    history[sid].append({"role": "user", "content": req.message, "time": datetime.utcnow().isoformat()})
    resp = run_hermes(req.message)
    history[sid].append({"role": "assistant", "content": resp, "time": datetime.utcnow().isoformat()})
    sessions[sid]["active"] = datetime.utcnow().isoformat()
    
    return {"session_id": sid, "response": resp, "timestamp": datetime.utcnow().isoformat()}

@app.get("/history/{sid}")
def get_history(sid: str, auth=Header(..., alias="X-Auth-Key")):
    verify(auth)
    if sid not in history:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"session_id": sid, "messages": history[sid], "info": sessions.get(sid, {})}

@app.delete("/session/{sid}")
def del_session(sid: str, auth=Header(..., alias="X-Auth-Key")):
    verify(auth)
    sessions.pop(sid, None)
    history.pop(sid, None)
    return {"deleted": True}

if __name__ == "__main__":
    print(f"🚀 Hermes Connect Bridge on {HOST}:{PORT}")
    print(f"🔑 Auth: {AUTH_KEY[:8]}...")
    uvicorn.run(app, host=HOST, port=PORT)
