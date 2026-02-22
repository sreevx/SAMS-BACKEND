/* ─── Shared UI Components ─────────────────────────────────────────── */

export function StatCard({ title, value, sub, accent = "blue", icon }) {
  const accents = {
    blue:    { bg: "var(--accent-light)",   border: "var(--accent-border)",   text: "var(--accent)" },
    green:   { bg: "var(--success-light)",  border: "var(--success-border)",  text: "var(--success)" },
    red:     { bg: "var(--danger-light)",   border: "var(--danger-border)",   text: "var(--danger)" },
    yellow:  { bg: "var(--warning-light)",  border: "var(--warning-border)",  text: "var(--warning)" },
  };
  const a = accents[accent] || accents.blue;

  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      padding: "22px 24px",
      boxShadow: "var(--shadow-sm)",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", letterSpacing: 0.3 }}>
          {title}
        </span>
        {icon && (
          <div style={{
            width: 32, height: 32, borderRadius: "var(--radius-sm)",
            background: a.bg, border: `1px solid ${a.border}`,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
          }}>{icon}</div>
        )}
      </div>
      <div style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1 }}>
        {value ?? "—"}
      </div>
      {sub && (
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>{sub}</div>
      )}
    </div>
  );
}

export function Badge({ label, variant = "default" }) {
  const variants = {
    default: { bg: "#F1F5F9", color: "#64748B" },
    blue:    { bg: "var(--accent-light)", color: "var(--accent)" },
    green:   { bg: "var(--success-light)", color: "var(--success)" },
    red:     { bg: "var(--danger-light)", color: "var(--danger)" },
    yellow:  { bg: "var(--warning-light)", color: "var(--warning)" },
  };
  const v = variants[variant] || variants.default;
  return (
    <span style={{
      display: "inline-block",
      fontSize: 11, fontWeight: 600, padding: "3px 9px",
      borderRadius: 20, background: v.bg, color: v.color,
    }}>{label}</span>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <h3 style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", letterSpacing: 0.2 }}>
        {children}
      </h3>
      {action}
    </div>
  );
}

export function PageShell({ title, subtitle, action, children }) {
  return (
    <div style={{
      flex: 1, minHeight: "100vh", background: "var(--bg)",
      padding: "36px 40px", overflowY: "auto",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 32 }}>
        <div>
          {subtitle && (
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4, fontWeight: 500 }}>
              {subtitle}
            </div>
          )}
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", letterSpacing: -0.5 }}>
            {title}
          </h1>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      padding: "20px 24px",
      boxShadow: "var(--shadow-sm)",
      ...style,
    }}>
      {children}
    </div>
  );
}

export function Table({ headers, rows }) {
  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      boxShadow: "var(--shadow-sm)",
      overflow: "hidden",
    }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)" }}>
            {headers.filter(Boolean).map((h, i) => (
              <th key={i} style={{
                padding: "11px 16px", textAlign: "left",
                fontSize: 11, fontWeight: 600, color: "var(--text-muted)",
                letterSpacing: 0.5, textTransform: "uppercase",
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} style={{
              borderBottom: ri < rows.length - 1 ? "1px solid #F1F5F9" : "none",
              transition: "background 0.1s",
            }}
              onMouseEnter={(e) => e.currentTarget.style.background = "#FAFBFC"}
              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
            >
              {row.filter((_, ci) => headers[ci] !== "").map((cell, ci) => (
                <td key={ci} style={{ padding: "13px 16px", fontSize: 13, color: "var(--text-primary)" }}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={headers.length} style={{
                padding: "40px", textAlign: "center",
                fontSize: 13, color: "var(--text-muted)",
              }}>No records found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function TabBar({ tabs, active, onChange }) {
  return (
    <div style={{
      display: "flex", gap: 2, marginBottom: 28,
      background: "var(--surface)", border: "1px solid var(--border)",
      borderRadius: "var(--radius-md)", padding: 4,
      width: "fit-content", boxShadow: "var(--shadow-sm)",
    }}>
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)} style={{
          padding: "7px 18px", borderRadius: "var(--radius-sm)",
          fontSize: 13, fontWeight: active === t ? 600 : 400,
          border: "none", cursor: "pointer", transition: "all 0.15s",
          background: active === t ? "var(--accent)" : "transparent",
          color: active === t ? "#FFFFFF" : "var(--text-secondary)",
        }}>{t.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</button>
      ))}
    </div>
  );
}

export function Btn({ children, onClick, variant = "primary", size = "md" }) {
  const sizes = { sm: "7px 14px", md: "9px 20px", lg: "12px 28px" };
  const variants = {
    primary: { bg: "var(--accent)", color: "#fff", border: "1px solid var(--accent-hover)" },
    ghost:   { bg: "transparent", color: "var(--text-secondary)", border: "1px solid var(--border)" },
    danger:  { bg: "var(--danger-light)", color: "var(--danger)", border: "1px solid var(--danger-border)" },
  };
  const v = variants[variant] || variants.primary;
  return (
    <button onClick={onClick} style={{
      padding: sizes[size], borderRadius: "var(--radius-sm)",
      fontSize: 13, fontWeight: 500, ...v, cursor: "pointer",
      display: "inline-flex", alignItems: "center", gap: 6,
    }}>
      {children}
    </button>
  );
}

export function Divider() {
  return <div style={{ height: 1, background: "var(--border)", margin: "20px 0" }} />;
}

export function MiniStat({ label, value, accent = "blue" }) {
  const colors = { blue: "var(--accent)", green: "var(--success)", red: "var(--danger)", yellow: "var(--warning)", gray: "var(--text-secondary)" };
  return (
    <div style={{ flex: 1, textAlign: "center" }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: colors[accent] || colors.blue, lineHeight: 1 }}>
        {value ?? "—"}
      </div>
      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 5, fontWeight: 500, letterSpacing: 0.3 }}>
        {label}
      </div>
    </div>
  );
}