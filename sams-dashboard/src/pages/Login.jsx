import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const { login } = useContext(AuthContext);
  const navigate  = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // Backend returns: { success, token, data: { id, name, email, role, ... } }
      const res = await API.post("/auth/login", { email, password });
      const { token, data: userData } = res.data;

      // login(token, userData) — two separate args, matching AuthContext
      login(token, userData);

      if      (userData.role === "admin")     navigate("/admin");
      else if (userData.role === "hod")       navigate("/hod");
      else if (userData.role === "professor") navigate("/professor");
      else    setError("This dashboard is for admin, HOD, and professors only.");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg)",
      display: "flex", alignItems: "center",
      justifyContent: "center", padding: 24,
    }}>
      <div style={{
        width: "100%", maxWidth: 400,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-md)",
        overflow: "hidden",
      }}>
        {/* Top accent bar */}
        <div style={{ height: 4, background: "var(--accent)" }} />

        <div style={{ padding: "40px 36px" }}>
          {/* Logo */}
          <div style={{
            display: "flex", alignItems: "center",
            gap: 12, marginBottom: 32,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: "var(--accent)",
              display: "flex", alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 12px rgba(37,99,235,0.3)",
              fontSize: 20,
            }}>
              📋
            </div>
            <div>
              <div style={{
                fontSize: 18, fontWeight: 700,
                color: "var(--text-primary)", letterSpacing: -0.5,
              }}>
                SAMS
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Attendance Management
              </div>
            </div>
          </div>

          <h2 style={{
            fontSize: 20, fontWeight: 700,
            color: "var(--text-primary)",
            marginBottom: 6, letterSpacing: -0.3,
          }}>
            Welcome back
          </h2>
          <p style={{
            fontSize: 13, color: "var(--text-secondary)",
            marginBottom: 28,
          }}>
            Sign in to your account to continue
          </p>

          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            {/* Email */}
            <div>
              <label style={{
                display: "block", fontSize: 13, fontWeight: 500,
                color: "var(--text-primary)", marginBottom: 6,
              }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sams.com"
                required
                style={{
                  width: "100%", padding: "10px 13px",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  fontSize: 14, color: "var(--text-primary)",
                  background: "var(--surface)", outline: "none",
                  transition: "border-color 0.15s",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
                onBlur={(e)  => (e.target.style.borderColor = "var(--border)")}
              />
            </div>

            {/* Password */}
            <div>
              <label style={{
                display: "block", fontSize: 13, fontWeight: 500,
                color: "var(--text-primary)", marginBottom: 6,
              }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  width: "100%", padding: "10px 13px",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  fontSize: 14, color: "var(--text-primary)",
                  background: "var(--surface)", outline: "none",
                  transition: "border-color 0.15s",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
                onBlur={(e)  => (e.target.style.borderColor = "var(--border)")}
              />
            </div>

            {/* Error message */}
            {error && (
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "10px 13px",
                background: "var(--danger-light)",
                border: "1px solid var(--danger-border)",
                borderRadius: "var(--radius-sm)",
                fontSize: 13, color: "var(--danger)",
              }}>
                <span>⚠</span> {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%", padding: "11px",
                background: loading ? "#93B4F7" : "var(--accent)",
                color: "#fff", border: "none",
                borderRadius: "var(--radius-sm)",
                fontSize: 14, fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                marginTop: 4, transition: "background 0.15s",
                boxShadow: "0 2px 8px rgba(37,99,235,0.25)",
              }}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>

        <div style={{
          padding: "14px 36px",
          background: "#F8FAFC",
          borderTop: "1px solid var(--border)",
          fontSize: 12, color: "var(--text-muted)",
          textAlign: "center",
        }}>
          Access restricted to admin · professor · hod
        </div>
      </div>
    </div>
  );
}