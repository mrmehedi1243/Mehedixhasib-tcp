import os
import sys
import json
import subprocess
import threading
import time
import hashlib
import secrets
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", secrets.token_hex(32))
CORS(app, supports_credentials=True, origins="*")

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(SCRIPT_DIR, "users_db.json")
SESSIONS = {}

ADMIN_EMAIL = "admin123@gmail.com"
ADMIN_PASS = "8gcmic44"

PYTHON_BIN = sys.executable

def load_db():
    if os.path.exists(DB_FILE):
        with open(DB_FILE, "r") as f:
            return json.load(f)
    return {"users": []}

def save_db(data):
    with open(DB_FILE, "w") as f:
        json.dump(data, f, indent=2)

def hash_password(pw):
    return hashlib.sha256(pw.encode()).hexdigest()

def install_requirements():
    req_path = os.path.join(SCRIPT_DIR, "requirements.txt")
    if not os.path.exists(req_path):
        return
    print("[Flask] Installing requirements.txt ...", flush=True)
    try:
        result = subprocess.run(
            [PYTHON_BIN, "-m", "pip", "install", "-r", req_path, "-q", "--disable-pip-version-check"],
            capture_output=True, text=True, timeout=180, cwd=SCRIPT_DIR
        )
        if result.returncode == 0:
            print("[Flask] Requirements installed.", flush=True)
        else:
            print(f"[Flask] pip install warning: {result.stderr[:200]}", flush=True)
    except Exception as e:
        print(f"[Flask] Could not install requirements: {e}", flush=True)

install_requirements()

running_processes = {}

def stream_output(proc, output_list, lock):
    try:
        for line in iter(proc.stdout.readline, ""):
            stripped = line.rstrip("\n\r")
            with lock:
                output_list.append(stripped)
    except Exception:
        pass
    finally:
        try:
            proc.stdout.close()
        except Exception:
            pass

def get_token():
    return request.headers.get("Authorization", "").replace("Bearer ", "").strip()

@app.route("/tcp-api/auth/login", methods=["POST"])
def login():
    data = request.json or {}
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()

    if email == ADMIN_EMAIL and password == ADMIN_PASS:
        token = secrets.token_hex(32)
        SESSIONS[token] = {"email": email, "role": "admin", "uid": "admin"}
        return jsonify({"success": True, "token": token, "role": "admin", "email": email})

    db = load_db()
    for user in db["users"]:
        if user["email"] == email and user["password"] == hash_password(password):
            token = secrets.token_hex(32)
            SESSIONS[token] = {"email": email, "role": "user", "uid": user.get("uid", ""), "username": user.get("username", "")}
            return jsonify({"success": True, "token": token, "role": "user", "email": email})

    return jsonify({"success": False, "message": "Invalid email or password"}), 401

@app.route("/tcp-api/auth/signup", methods=["POST"])
def signup():
    data = request.json or {}
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()
    username = data.get("username", "").strip()

    if not email or not password or not username:
        return jsonify({"success": False, "message": "All fields are required"}), 400

    db = load_db()
    for user in db["users"]:
        if user["email"] == email:
            return jsonify({"success": False, "message": "Email already registered"}), 409

    db["users"].append({
        "email": email,
        "password": hash_password(password),
        "username": username,
        "uid": "",
        "created_at": time.time()
    })
    save_db(db)
    return jsonify({"success": True, "message": "Account created successfully"})

@app.route("/tcp-api/auth/me", methods=["GET"])
def me():
    token = get_token()
    user = SESSIONS.get(token)
    if not user:
        return jsonify({"success": False, "message": "Not authenticated"}), 401
    return jsonify({"success": True, "user": user})

@app.route("/tcp-api/admin/users", methods=["GET"])
def admin_users():
    token = get_token()
    user = SESSIONS.get(token)
    if not user or user.get("role") != "admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    db = load_db()
    safe_users = [
        {"email": u["email"], "username": u["username"], "uid": u.get("uid", ""), "created_at": u.get("created_at", 0)}
        for u in db["users"]
    ]
    return jsonify({"success": True, "users": safe_users})

@app.route("/tcp-api/admin/delete-user", methods=["POST"])
def admin_delete_user():
    token = get_token()
    user = SESSIONS.get(token)
    if not user or user.get("role") != "admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    data = request.json or {}
    email = data.get("email", "")
    db = load_db()
    db["users"] = [u for u in db["users"] if u["email"] != email]
    save_db(db)
    return jsonify({"success": True, "message": "User deleted"})

@app.route("/tcp-api/tcp/run", methods=["POST"])
def run_tcp():
    token = get_token()
    user = SESSIONS.get(token)
    if not user:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    data = request.json or {}
    uid = data.get("uid", "").strip()
    password = data.get("password", "").strip()

    if not uid or not password:
        return jsonify({"success": False, "message": "UID and Password required"}), 400

    session_id = token[:16]

    # Stop any existing process for this session
    existing = running_processes.get(session_id)
    if existing:
        proc = existing.get("process")
        if proc and proc.poll() is None:
            try:
                proc.terminate()
                proc.wait(timeout=3)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass

    # Write bot.txt with user credentials
    bot_txt_path = os.path.join(SCRIPT_DIR, "bot.txt")
    with open(bot_txt_path, "w") as f:
        f.write(f"uid={uid}\npassword={password}\n")

    main_py = os.path.join(SCRIPT_DIR, "main.py")

    output_list = []
    lock = threading.Lock()

    # Environment with unbuffered Python output
    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"
    env["PYTHONDONTWRITEBYTECODE"] = "1"

    try:
        proc = subprocess.Popen(
            [PYTHON_BIN, "-u", main_py],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            text=True,
            bufsize=1,
            env=env,
            cwd=SCRIPT_DIR
        )

        t = threading.Thread(target=stream_output, args=(proc, output_list, lock), daemon=True)
        t.start()

        running_processes[session_id] = {
            "process": proc,
            "output": output_list,
            "lock": lock,
            "uid": uid,
            "started": time.time(),
            "thread": t
        }

        return jsonify({"success": True, "session_id": session_id, "message": "TCP started"})

    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@app.route("/tcp-api/tcp/logs", methods=["GET"])
def get_logs():
    token = get_token()
    user = SESSIONS.get(token)
    if not user:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    session_id = token[:16]
    info = running_processes.get(session_id)

    if not info:
        return jsonify({"success": True, "logs": [], "running": False})

    proc = info["process"]
    running = proc.poll() is None

    with info["lock"]:
        logs = list(info["output"])

    return jsonify({"success": True, "logs": logs, "running": running, "uid": info.get("uid", "")})

@app.route("/tcp-api/tcp/stop", methods=["POST"])
def stop_tcp():
    token = get_token()
    user = SESSIONS.get(token)
    if not user:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    session_id = token[:16]
    info = running_processes.get(session_id)

    if not info:
        return jsonify({"success": False, "message": "No TCP running"}), 404

    proc = info["process"]
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()

    with info["lock"]:
        info["output"].append("[SYSTEM] TCP process stopped by user.")

    return jsonify({"success": True, "message": "TCP stopped"})

@app.route("/tcp-api/tcp/status", methods=["GET"])
def tcp_status():
    token = get_token()
    user = SESSIONS.get(token)
    if not user:
        return jsonify({"success": False}), 401

    session_id = token[:16]
    info = running_processes.get(session_id)
    if not info:
        return jsonify({"success": True, "running": False})
    running = info["process"].poll() is None
    return jsonify({"success": True, "running": running, "uid": info.get("uid", "")})

if __name__ == "__main__":
    port = int(os.environ.get("TCP_FLASK_PORT", 5001))
    print(f"[Flask] Starting on port {port}", flush=True)
    app.run(host="0.0.0.0", port=port, debug=False, threaded=True)
