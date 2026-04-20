import os
import sys
import json
import subprocess
import threading
import time
import hashlib
import secrets
from flask import Flask, request, jsonify, session
from flask_cors import CORS

app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", secrets.token_hex(32))
CORS(app, supports_credentials=True, origins="*")

DB_FILE = os.path.join(os.path.dirname(__file__), "users_db.json")
SESSIONS = {}

ADMIN_EMAIL = "admin123@gmail.com"
ADMIN_PASS = "8gcmic44"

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

running_processes = {}

def install_requirements():
    req_path = os.path.join(os.path.dirname(__file__), "requirements.txt")
    if os.path.exists(req_path):
        try:
            subprocess.run(
                [sys.executable, "-m", "pip", "install", "-r", req_path, "-q"],
                capture_output=True, timeout=120
            )
        except Exception:
            pass

install_requirements()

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
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
    user = SESSIONS.get(token)
    if not user:
        return jsonify({"success": False, "message": "Not authenticated"}), 401
    return jsonify({"success": True, "user": user})

@app.route("/tcp-api/admin/users", methods=["GET"])
def admin_users():
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
    user = SESSIONS.get(token)
    if not user or user.get("role") != "admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    db = load_db()
    safe_users = [{"email": u["email"], "username": u["username"], "uid": u.get("uid", ""), "created_at": u.get("created_at", 0)} for u in db["users"]]
    return jsonify({"success": True, "users": safe_users})

@app.route("/tcp-api/admin/delete-user", methods=["POST"])
def admin_delete_user():
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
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
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
    user = SESSIONS.get(token)
    if not user:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    data = request.json or {}
    uid = data.get("uid", "").strip()
    password = data.get("password", "").strip()

    if not uid or not password:
        return jsonify({"success": False, "message": "UID and Password required"}), 400

    session_id = token[:16]

    if session_id in running_processes:
        proc = running_processes[session_id].get("process")
        if proc and proc.poll() is None:
            return jsonify({"success": False, "message": "TCP already running. Stop it first."}), 409

    bot_txt_path = os.path.join(os.path.dirname(__file__), "bot.txt")
    with open(bot_txt_path, "w") as f:
        f.write(f"uid={uid}\npassword={password}\n")

    main_py = os.path.join(os.path.dirname(__file__), "main.py")
    
    output_lines = []
    output_lock = threading.Lock()

    def read_output(stream, prefix=""):
        for line in iter(stream.readline, ""):
            with output_lock:
                output_lines.append(line.rstrip())
        stream.close()

    try:
        proc = subprocess.Popen(
            [sys.executable, main_py],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            text=True,
            bufsize=1,
            cwd=os.path.dirname(__file__)
        )

        t = threading.Thread(target=read_output, args=(proc.stdout,), daemon=True)
        t.start()

        running_processes[session_id] = {
            "process": proc,
            "output": output_lines,
            "lock": output_lock,
            "uid": uid,
            "started": time.time()
        }

        return jsonify({"success": True, "session_id": session_id, "message": "TCP started"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@app.route("/tcp-api/tcp/logs", methods=["GET"])
def get_logs():
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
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
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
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

    return jsonify({"success": True, "message": "TCP stopped"})

@app.route("/tcp-api/tcp/status", methods=["GET"])
def tcp_status():
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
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
    app.run(host="0.0.0.0", port=port, debug=False)
