import { useContext, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

/* ── Per-role navigation ───────────────────────────────────────────── */
const NAV = {
  admin: [
    { label: "Overview",  icon: "⊞",  tab: "Overview"  },
    { label: "Users",     icon: "👥",  tab: "Users"     },
    { label: "Classes",   icon: "📚",  tab: "Classes"   },
    { label: "Devices",   icon: "📡",  tab: "Devices"   },
    { label: "Sessions",  icon: "⏱",  tab: "Sessions"  },
    { label: "At-Risk",   icon: "⚠️",  tab: "At-Risk"   },
  ],
  hod: [
    { label: "Overview",  icon: "⊞",  tab: "Overview"  },
    { label: "Classes",   icon: "📚",  tab: "Classes"   },
    { label: "At-Risk",   icon: "⚠️",  tab: "At-Risk"   },
    { label: "Analytics", icon: "📊",  tab: "Analytics" },
  ],
  professor: [
    { label: "Overview",   icon: "⊞",  tab: "Overview"   },
    { label: "My Classes", icon: "📚",  tab: "My Classes" },
    { label: "Analytics",  icon: "📊",  tab: "Analytics"  },
  ],
};

/* ── Per-role colour ────────────────────────────────────────────────── */
const ROLE_ACCENT = {
  admin:     { color: "#2563EB", light: "#EFF6FF", label: "Administrator" },
  hod:       { color: "#7C3AED", light: "#F5F3FF", label: "Head of Dept."  },
  professor: { color: "#059669", light: "#ECFDF5", label: "Professor"      },
};

/* ── Sidebar component ─────────────────────────────────────────────── */
export default function Sidebar({ activeTab, onTabChange }) {
  const { user, logout } = useContext(AuthContext);
  const navigate         = useNavigate();
  const [hovered, setHovered] = useState(null);

  if (!user) return null;

  const items  = NAV[user.role] || [];
  const accent = ROLE_ACCENT[user.role] || ROLE_ACCENT.admin;
  const initials = user.name
    ? user.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  const handleNav = (item) => {
    if (onTabChange) onTabChange(item.tab);
  };

  return (
    <aside style={{
      width: 240,
      minHeight: "100vh",
      background: "#FFFFFF",
      borderRight: "1px solid #E8ECF0",
      display: "flex",
      flexDirection: "column",
      flexShrink: 0,
      boxShadow: "2px 0 12px rgba(0,0,0,0.04)",
      position: "sticky",
      top: 0,
      height: "100vh",
      overflowY: "auto",
    }}>

      {/* ── Logo ──────────────────────────────────────────────────── */}
      <div style={{
        padding: "22px 20px 18px",
        borderBottom: "1px solid #F0F2F5",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}>
        <div style={{
          width: 36, height: 36,
          borderRadius: 10,
          background: accent.color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 3px 10px ${accent.color}40`,
          fontSize: 16,
          flexShrink: 0,
        }}>
          📋
        </div>
        <div>
          <div style={{
            fontSize: 17, fontWeight: 800,
            color: "#0D1117", letterSpacing: -0.5,
            lineHeight: 1,
          }}>
            SAMS
          </div>
          <div style={{ fontSize: 10, color: "#9AAAB8", marginTop: 2, fontWeight: 500 }}>
            Attendance System
          </div>
        </div>
      </div>

      {/* ── User card ─────────────────────────────────────────────── */}
      <div style={{
        margin: "14px 12px",
        padding: "14px",
        borderRadius: 12,
        background: accent.light,
        border: `1px solid ${accent.color}20`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 40, height: 40,
            borderRadius: "50%",
            background: accent.color,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 15, fontWeight: 700, color: "#fff",
            flexShrink: 0,
            boxShadow: `0 2px 8px ${accent.color}40`,
          }}>
            {initials}
          </div>
          <div style={{ overflow: "hidden" }}>
            <div style={{
              fontSize: 13, fontWeight: 700,
              color: "#0D1117",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}>
              {user.name}
            </div>
            <div style={{
              fontSize: 11, color: accent.color,
              fontWeight: 600, marginTop: 1,
            }}>
              {accent.label}
            </div>
            <div style={{
              fontSize: 10, color: "#9AAAB8",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              marginTop: 1,
            }}>
              {user.email}
            </div>
          </div>
        </div>
      </div>

      {/* ── Navigation ────────────────────────────────────────────── */}
      <nav style={{ flex: 1, padding: "4px 10px" }}>
        <div style={{
          fontSize: 10, fontWeight: 700,
          color: "#B0BAC8", letterSpacing: 1,
          padding: "6px 10px 8px",
          textTransform: "uppercase",
        }}>
          Navigation
        </div>

        {items.map((item) => {
          const isActive  = activeTab === item.tab;
          const isHovered = hovered === item.tab;

          return (
            <button
              key={item.tab}
              onClick={() => handleNav(item)}
              onMouseEnter={() => setHovered(item.tab)}
              onMouseLeave={() => setHovered(null)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "10px 12px",
                borderRadius: 9,
                border: "none",
                cursor: "pointer",
                marginBottom: 3,
                textAlign: "left",
                transition: "all 0.15s ease",
                background: isActive
                  ? accent.color
                  : isHovered
                  ? "#F5F7FA"
                  : "transparent",
                boxShadow: isActive ? `0 2px 8px ${accent.color}35` : "none",
              }}
            >
              {/* Icon bubble */}
              <div style={{
                width: 30, height: 30,
                borderRadius: 8,
                background: isActive ? "rgba(255,255,255,0.2)" : isHovered ? "#EAECF0" : "#F5F7FA",
                display: "flex", alignItems: "center",
                justifyContent: "center",
                fontSize: 15,
                flexShrink: 0,
                transition: "all 0.15s",
              }}>
                {item.icon}
              </div>

              <span style={{
                fontSize: 14,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? "#FFFFFF" : isHovered ? "#0D1117" : "#4A5568",
                transition: "all 0.15s",
              }}>
                {item.label}
              </span>

              {/* Active indicator dot */}
              {isActive && (
                <div style={{
                  marginLeft: "auto",
                  width: 6, height: 6,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.7)",
                }} />
              )}
            </button>
          );
        })}
      </nav>

      {/* ── Bottom section ────────────────────────────────────────── */}
      <div style={{
        padding: "12px 10px 16px",
        borderTop: "1px solid #F0F2F5",
      }}>
        {/* App version badge */}
        <div style={{
          padding: "8px 12px",
          borderRadius: 8,
          background: "#F8FAFC",
          border: "1px solid #E8ECF0",
          marginBottom: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <span style={{ fontSize: 11, color: "#9AAAB8", fontWeight: 500 }}>SAMS v1.0</span>
          <span style={{
            fontSize: 10, fontWeight: 600,
            color: "#059669",
            background: "#ECFDF5",
            padding: "2px 7px",
            borderRadius: 20,
          }}>● Live</span>
        </div>

        {/* Sign out */}
        <button
          onClick={() => { logout(); navigate("/"); }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#FEF2F2";
            e.currentTarget.style.borderColor = "#FECACA";
            e.currentTarget.style.color = "#DC2626";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.borderColor = "#E8ECF0";
            e.currentTarget.style.color = "#6B7280";
          }}
          style={{
            display: "flex", alignItems: "center",
            gap: 8, width: "100%",
            padding: "9px 12px", borderRadius: 8,
            border: "1px solid #E8ECF0",
            background: "transparent",
            color: "#6B7280", fontSize: 13,
            fontWeight: 500, cursor: "pointer",
            transition: "all 0.15s",
          }}
        >
          <span style={{ fontSize: 15 }}>⎋</span>
          Sign out
        </button>
      </div>
    </aside>
  );
}