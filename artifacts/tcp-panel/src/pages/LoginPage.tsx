import { useState } from "react";
import { useLocation } from "wouter";
import type { User } from "@/App";

type Props = { setUser: (u: User) => void };

export default function LoginPage({ setUser }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [, navigate] = useLocation();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/tcp-api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("tcp_token", data.token);
        setUser({ email: data.email, role: data.role });
        navigate("/panel");
      } else {
        setError(data.message || "Login failed");
      }
    } catch {
      setError("Server error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4" style={{ backgroundImage: "radial-gradient(ellipse at center, #1a0000 0%, #000000 70%)" }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-4xl font-black tracking-widest mb-2" style={{ color: "#ff0000", textShadow: "0 0 20px #ff0000, 0 0 40px #ff0000, 0 0 80px #ff0000" }}>
            HASIB CODEX
          </div>
          <div className="text-lg font-bold tracking-widest" style={{ color: "#ff4444", textShadow: "0 0 10px #ff4444" }}>
            &amp; MEHEDI CODEX
          </div>
          <div className="text-xs text-red-700 tracking-[0.3em] mt-2 uppercase">
            TCP Control Panel
          </div>
        </div>

        <div className="rounded-2xl p-8 border" style={{ background: "rgba(20,0,0,0.95)", borderColor: "#ff0000", boxShadow: "0 0 30px #ff000033, 0 0 60px #ff000011, inset 0 0 30px #ff000011" }}>
          <h2 className="text-xl font-bold text-center mb-6" style={{ color: "#ff2222", textShadow: "0 0 10px #ff2222" }}>
            ⚡ ADMIN LOGIN
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg text-sm text-red-200 text-center" style={{ background: "rgba(255,0,0,0.15)", border: "1px solid #ff000066" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1 tracking-widest" style={{ color: "#ff6666" }}>EMAIL</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter email..."
                className="w-full px-4 py-3 rounded-lg text-white text-sm outline-none transition-all"
                style={{
                  background: "rgba(50,0,0,0.8)",
                  border: "1px solid #ff333366",
                  boxShadow: "0 0 0 0 transparent",
                }}
                onFocus={(e) => {
                  e.target.style.border = "1px solid #ff0000";
                  e.target.style.boxShadow = "0 0 15px #ff000044";
                }}
                onBlur={(e) => {
                  e.target.style.border = "1px solid #ff333366";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1 tracking-widest" style={{ color: "#ff6666" }}>PASSWORD</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter password..."
                className="w-full px-4 py-3 rounded-lg text-white text-sm outline-none transition-all"
                style={{
                  background: "rgba(50,0,0,0.8)",
                  border: "1px solid #ff333366",
                }}
                onFocus={(e) => {
                  e.target.style.border = "1px solid #ff0000";
                  e.target.style.boxShadow = "0 0 15px #ff000044";
                }}
                onBlur={(e) => {
                  e.target.style.border = "1px solid #ff333366";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg font-black text-sm tracking-widest uppercase transition-all"
              style={{
                background: loading ? "#330000" : "linear-gradient(135deg, #ff0000, #cc0000)",
                color: "#ffffff",
                border: "1px solid #ff0000",
                boxShadow: loading ? "none" : "0 0 20px #ff0000, 0 0 40px #ff000066, 0 0 60px #ff000033",
                cursor: loading ? "not-allowed" : "pointer",
                animation: loading ? "none" : "glow-pulse 2s infinite",
              }}
            >
              {loading ? "LOGGING IN..." : "⚡ LOGIN"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-red-700 text-sm">Don't have an account? </span>
            <button
              onClick={() => navigate("/signup")}
              className="text-sm font-bold transition-all"
              style={{ color: "#ff4444", textShadow: "0 0 8px #ff4444" }}
              onMouseOver={(e) => (e.currentTarget.style.textShadow = "0 0 15px #ff0000")}
              onMouseOut={(e) => (e.currentTarget.style.textShadow = "0 0 8px #ff4444")}
            >
              Sign Up
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 20px #ff0000, 0 0 40px #ff000066, 0 0 60px #ff000033; }
          50% { box-shadow: 0 0 30px #ff0000, 0 0 60px #ff000099, 0 0 90px #ff000055; }
        }
      `}</style>
    </div>
  );
}
