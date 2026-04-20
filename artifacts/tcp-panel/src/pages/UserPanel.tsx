import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import type { User } from "@/App";

type Props = { user: User; setUser: (u: User | null) => void };

export default function UserPanel({ user, setUser }: Props) {
  const [uid, setUid] = useState("");
  const [password, setPassword] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [, navigate] = useLocation();
  const logRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const token = localStorage.getItem("tcp_token") || "";

  function logout() {
    localStorage.removeItem("tcp_token");
    setUser(null);
    navigate("/login");
  }

  async function fetchStatus() {
    try {
      const res = await fetch("/tcp-api/tcp/status", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setRunning(data.running);
    } catch {}
  }

  async function fetchLogs() {
    try {
      const res = await fetch("/tcp-api/tcp/logs", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) {
        setLogs(data.logs || []);
        setRunning(data.running);
      }
    } catch {}
  }

  useEffect(() => {
    fetchStatus();
    fetchLogs();
  }, []);

  useEffect(() => {
    if (running) {
      pollRef.current = setInterval(fetchLogs, 1500);
    } else {
      if (pollRef.current) clearInterval(pollRef.current);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [running]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  async function runTcp() {
    if (!uid || !password) {
      setError("Please enter UID and Password");
      return;
    }
    setError("");
    setStatusMsg("Starting TCP...");
    try {
      const res = await fetch("/tcp-api/tcp/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ uid, password }),
      });
      const data = await res.json();
      if (data.success) {
        setRunning(true);
        setStatusMsg("TCP Running!");
        setLogs([]);
        pollRef.current = setInterval(fetchLogs, 1500);
      } else {
        setError(data.message || "Failed to start TCP");
        setStatusMsg("");
      }
    } catch {
      setError("Server error");
      setStatusMsg("");
    }
  }

  async function stopTcp() {
    setStatusMsg("Stopping...");
    try {
      const res = await fetch("/tcp-api/tcp/stop", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setRunning(false);
      setStatusMsg("TCP Stopped.");
      if (pollRef.current) clearInterval(pollRef.current);
    } catch {
      setStatusMsg("Stop failed");
    }
  }

  return (
    <div className="min-h-screen bg-black" style={{ backgroundImage: "radial-gradient(ellipse at top, #1a0000 0%, #000000 70%)" }}>
      <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "#ff000033", background: "rgba(20,0,0,0.95)", boxShadow: "0 2px 20px #ff000033" }}>
        <div>
          <div className="text-xl font-black tracking-widest" style={{ color: "#ff0000", textShadow: "0 0 15px #ff0000, 0 0 30px #ff000066" }}>
            HASIB CODEX &amp; MEHEDI CODEX
          </div>
          <div className="text-xs tracking-[0.3em] text-red-700">TCP CONTROL PANEL</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-red-500 font-mono">{user.email}</div>
            <div className="text-xs text-red-800">USER</div>
          </div>
          <button
            onClick={logout}
            className="px-4 py-2 rounded-lg text-xs font-bold tracking-widest uppercase"
            style={{ background: "rgba(255,0,0,0.15)", border: "1px solid #ff000066", color: "#ff4444" }}
            onMouseOver={(e) => { e.currentTarget.style.background = "rgba(255,0,0,0.3)"; }}
            onMouseOut={(e) => { e.currentTarget.style.background = "rgba(255,0,0,0.15)"; }}
          >
            LOGOUT
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="rounded-2xl p-6 border" style={{ background: "rgba(20,0,0,0.9)", borderColor: "#ff000044", boxShadow: "0 0 20px #ff000022" }}>
          <h2 className="text-sm font-bold tracking-widest mb-4" style={{ color: "#ff4444" }}>
            ⚡ TCP RUNNER
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg text-sm text-red-200" style={{ background: "rgba(255,0,0,0.15)", border: "1px solid #ff000066" }}>
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold mb-1 tracking-widest" style={{ color: "#ff6666" }}>GUEST UID</label>
              <input
                type="text"
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                placeholder="Enter UID..."
                disabled={running}
                className="w-full px-4 py-3 rounded-lg text-white text-sm outline-none font-mono"
                style={{ background: "rgba(50,0,0,0.8)", border: "1px solid #ff333366", opacity: running ? 0.6 : 1 }}
                onFocus={(e) => { if (!running) { e.target.style.border = "1px solid #ff0000"; e.target.style.boxShadow = "0 0 15px #ff000044"; } }}
                onBlur={(e) => { e.target.style.border = "1px solid #ff333366"; e.target.style.boxShadow = "none"; }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 tracking-widest" style={{ color: "#ff6666" }}>PASSWORD</label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password..."
                disabled={running}
                className="w-full px-4 py-3 rounded-lg text-white text-sm outline-none font-mono"
                style={{ background: "rgba(50,0,0,0.8)", border: "1px solid #ff333366", opacity: running ? 0.6 : 1 }}
                onFocus={(e) => { if (!running) { e.target.style.border = "1px solid #ff0000"; e.target.style.boxShadow = "0 0 15px #ff000044"; } }}
                onBlur={(e) => { e.target.style.border = "1px solid #ff333366"; e.target.style.boxShadow = "none"; }}
              />
            </div>
          </div>

          <div className="flex gap-3">
            {!running ? (
              <button
                onClick={runTcp}
                className="flex-1 py-3 rounded-lg font-black text-sm tracking-widest uppercase"
                style={{
                  background: "linear-gradient(135deg, #ff0000, #cc0000)",
                  color: "#ffffff",
                  border: "1px solid #ff0000",
                  boxShadow: "0 0 20px #ff0000, 0 0 40px #ff000066, 0 0 60px #ff000033",
                  animation: "glow-pulse 2s infinite",
                  cursor: "pointer",
                }}
              >
                ⚡ RUN TCP
              </button>
            ) : (
              <button
                onClick={stopTcp}
                className="flex-1 py-3 rounded-lg font-black text-sm tracking-widest uppercase"
                style={{
                  background: "linear-gradient(135deg, #880000, #550000)",
                  color: "#ffaaaa",
                  border: "1px solid #ff000066",
                  cursor: "pointer",
                }}
              >
                ⏹ STOP TCP
              </button>
            )}
          </div>

          {statusMsg && (
            <div className="mt-3 text-center text-xs font-mono" style={{ color: running ? "#ff4444" : "#ff8888", textShadow: running ? "0 0 8px #ff4444" : "none" }}>
              {running && <span className="mr-2" style={{ animation: "blink 1s infinite" }}>●</span>}
              {statusMsg}
            </div>
          )}
        </div>

        <div className="rounded-2xl border overflow-hidden" style={{ borderColor: "#ff000044", boxShadow: "0 0 20px #ff000022" }}>
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ background: "rgba(30,0,0,0.95)", borderColor: "#ff000033" }}>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: running ? "#ff0000" : "#440000", boxShadow: running ? "0 0 8px #ff0000" : "none", animation: running ? "blink 1s infinite" : "none" }}></div>
              <span className="text-xs font-bold tracking-widest" style={{ color: "#ff4444" }}>
                CONSOLE OUTPUT
              </span>
            </div>
            {running && (
              <span className="text-xs font-mono" style={{ color: "#ff2222", textShadow: "0 0 8px #ff2222" }}>LIVE</span>
            )}
          </div>
          <div
            ref={logRef}
            className="font-mono text-xs overflow-y-auto"
            style={{
              background: "rgba(5,0,0,0.98)",
              height: "350px",
              padding: "12px",
              color: "#ff6666",
            }}
          >
            {logs.length === 0 ? (
              <div style={{ color: "#550000" }}>
                {running ? "Waiting for output..." : "No logs yet. Run TCP to see output."}
              </div>
            ) : (
              logs.map((line, i) => (
                <div
                  key={i}
                  className="mb-0.5 leading-relaxed"
                  style={{
                    color: line.includes("ERROR") || line.includes("error") ? "#ff4444" :
                           line.includes("SUCCESS") || line.includes("success") ? "#44ff88" :
                           line.includes("WARNING") || line.includes("warn") ? "#ffaa00" :
                           "#ff6666",
                    textShadow: line.includes("ERROR") ? "0 0 6px #ff4444" :
                                line.includes("SUCCESS") ? "0 0 6px #44ff88" : "none",
                  }}
                >
                  &gt; {line || " "}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="text-center text-xs font-mono" style={{ color: "#330000" }}>
          HASIB CODEX &amp; MEHEDI CODEX TCP PANEL v1.0
        </div>
      </div>

      <style>{`
        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 20px #ff0000, 0 0 40px #ff000066, 0 0 60px #ff000033; }
          50% { box-shadow: 0 0 30px #ff0000, 0 0 60px #ff000099, 0 0 90px #ff000055; }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}
