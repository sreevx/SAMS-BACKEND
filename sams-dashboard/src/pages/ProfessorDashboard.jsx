import { useEffect, useState, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import { StatCard, SectionTitle, Badge, Table, Card, MiniStat } from "../components/UI";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";
import { CloseSessionButton, ExportCSVButton } from "../components/DashboardActions";

export default function ProfessorDashboard() {
  const { user } = useContext(AuthContext);
  const [classes,       setClasses]       = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [classSummary,  setClassSummary]  = useState(null);
  const [todaySessions, setTodaySessions] = useState([]);
  const [activeTab,     setActiveTab]     = useState("Overview");
  const [loading,       setLoading]       = useState(true);
  const [overrideModal, setOverrideModal] = useState(null);
  const [overrideForm,  setOverrideForm]  = useState({ status: "present", reason: "" });
  const [overrideMsg,   setOverrideMsg]   = useState("");
  const [startingSession, setStartingSession] = useState(false);
  const [sessionMsg,    setSessionMsg]    = useState("");

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [classRes, sessionRes] = await Promise.all([API.get("/classes"), API.get("/sessions/today")]);
      const myClasses = (classRes.data.data || []).filter(
        c => c.professorId?._id === user?.id || c.professorId?.email === user?.email
      );
      setClasses(myClasses);
      setTodaySessions(sessionRes.data.data || []);
    } catch { }
    finally { setLoading(false); }
  };

  const fetchClassSummary = async (classId) => {
    try {
      setClassSummary(null);
      const res = await API.get(`/analytics/class/${classId}/summary`);
      setClassSummary(res.data.data);
    } catch { }
  };

  const startSession = async (cls) => {
    setStartingSession(true);
    setSessionMsg("");
    try {
      await API.post("/sessions/start", {
        classId:      cls._id,
        periodNumber: 1,
      });
      setSessionMsg("success");
      await fetchAll();
      fetchClassSummary(cls._id);
      setTimeout(() => setSessionMsg(""), 3000);
    } catch (err) {
      setSessionMsg(err.response?.data?.message || "Failed to start session");
    }
    setStartingSession(false);
  };

  const handleClassSelect = (cls) => {
    setSelectedClass(cls);
    fetchClassSummary(cls._id);
    setActiveTab("Class Detail");
  };

  const submitOverride = async () => {
    if (!overrideForm.reason.trim()) { setOverrideMsg("Reason is required."); return; }
    try {
      await API.patch("/attendance/override", { sessionId: overrideModal.sessionId, studentId: overrideModal.studentId, status: overrideForm.status, reason: overrideForm.reason });
      setOverrideMsg("success");
      setTimeout(() => { setOverrideModal(null); setOverrideMsg(""); if (selectedClass) fetchClassSummary(selectedClass._id); }, 1500);
    } catch (err) { setOverrideMsg(err.response?.data?.message || "Override failed"); }
  };

  const activeSession = selectedClass
    ? todaySessions.find(s => s.classId?._id === selectedClass._id && s.status === "active")
    : null;

  if (loading) return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main style={mainStyle}><Loader /></main>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main style={mainStyle}>
        <PageHeader title={`Good day, ${user?.name?.split(" ")[0] || "Professor"}`} subtitle="Professor View" />
        {activeTab === "Overview"     && <OverviewTab classes={classes} todaySessions={todaySessions} onViewClasses={() => setActiveTab("My Classes")} />}
        {activeTab === "My Classes"   && <MyClassesTab classes={classes} onSelect={handleClassSelect} />}
        {activeTab === "Analytics"    && <AnalyticsTab classes={classes} />}
        {activeTab === "Class Detail" && selectedClass && (
          <ClassDetailTab cls={selectedClass} summary={classSummary} activeSession={activeSession}
            onOverride={(sessionId, studentId, studentName) => { setOverrideModal({ sessionId, studentId, studentName }); setOverrideForm({ status: "present", reason: "" }); }}
            onRefresh={() => { fetchAll(); fetchClassSummary(selectedClass._id); }}
            onStartSession={() => startSession(selectedClass)}
            startingSession={startingSession}
            sessionMsg={sessionMsg} />
        )}
        {overrideModal && (
          <OverrideModal modal={overrideModal} form={overrideForm} setForm={setOverrideForm}
            onSubmit={submitOverride} onClose={() => { setOverrideModal(null); setOverrideMsg(""); }} message={overrideMsg} />
        )}
      </main>
    </div>
  );
}

/* ── Overview ──────────────────────────────────────────────────────── */
function OverviewTab({ classes, todaySessions, onViewClasses }) {
  const activeToday = todaySessions.filter(s => s.status === "active").length;

  const sessionStatusData = [
    { name: "Active",  value: activeToday,                          color: "#059669" },
    { name: "Closed",  value: todaySessions.length - activeToday,   color: "#E2E8F0" },
  ].filter(d => d.value > 0);

  return (
    <>
      <div style={grid(3)}>
        <StatCard title="My Classes"       value={classes.length}       icon="📚" accent="blue" />
        <StatCard title="Active Sessions"   value={activeToday}          icon="🔴" accent="green" />
        <StatCard title="Sessions Today"   value={todaySessions.length} icon="📋" accent="yellow" />
      </div>

      <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <SectionTitle>Today's Sessions</SectionTitle>
          <Table
            headers={["Subject", "Period", "Status", "Started"]}
            rows={todaySessions.map(s => [
              <span style={{ fontWeight: 500 }}>{s.classId?.subject || "—"}</span>,
              `Period ${s.periodNumber}`,
              <Badge label={s.status === "active" ? "Active" : "Closed"} variant={s.status === "active" ? "green" : "default"} />,
              s.startedAt ? new Date(s.startedAt).toLocaleTimeString() : "—",
            ])}
          />
        </Card>
        <Card>
          <SectionTitle>Session Status</SectionTitle>
          {sessionStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={sessionStatusData} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={3}>
                  {sessionStatusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty label="No sessions today" height={200} />}
        </Card>
      </div>

      <div style={{ marginTop: 16 }}>
        <button onClick={onViewClasses} style={linkBtn}>View my classes →</button>
      </div>
    </>
  );
}

/* ── My Classes ────────────────────────────────────────────────────── */
function MyClassesTab({ classes, onSelect }) {
  return (
    <>
      <SectionTitle>{classes.length} Classes assigned to you</SectionTitle>
      {classes.length === 0 && <Card><Empty label="No classes assigned yet." height={80} /></Card>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {classes.map(cls => (
          <div key={cls._id} onClick={() => onSelect(cls)} style={classCard}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--success)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--success-light)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "var(--shadow-sm)"; }}>
            <div style={{ width: 40, height: 40, borderRadius: "var(--radius-sm)", background: "var(--success-light)", border: "1px solid var(--success-border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📗</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{cls.subject}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{cls.subjectCode} · {cls.department} · Sem {cls.semester}</div>
            </div>
            <div style={{ textAlign: "right", marginRight: 8 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{cls.students?.length || 0}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>students</div>
            </div>
            <span style={{ color: "var(--text-muted)", fontSize: 16 }}>›</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ── Analytics ─────────────────────────────────────────────────────── */
function AnalyticsTab({ classes }) {
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const results = await Promise.all(classes.map(c =>
        API.get(`/analytics/class/${c._id}/summary`).then(r => ({ ...r.data.data, classId: c._id, subjectCode: c.subjectCode })).catch(() => null)
      ));
      setSummaries(results.filter(Boolean));
      setLoading(false);
    };
    if (classes.length) fetch();
    else setLoading(false);
  }, [classes]);

  if (loading) return <Loader />;

  const classAvg = summaries.map(s => ({
    name: s.subjectCode || s.class?.subjectCode,
    avg: s.studentStats?.length
      ? Math.round(s.studentStats.reduce((acc, st) => acc + st.percentage, 0) / s.studentStats.length)
      : 0,
    atRisk: s.atRiskStudents?.length || 0,
    total: s.studentStats?.length || 0,
  }));

  return (
    <>
      <Card style={{ marginBottom: 24 }}>
        <SectionTitle>Average Attendance by Class</SectionTitle>
        {classAvg.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={classAvg} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0,100]} tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={v => [`${v}%`, "Avg Attendance"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="avg" radius={[6, 6, 0, 0]}>
                {classAvg.map((d, i) => <Cell key={i} fill={d.avg < 75 ? "#F59E0B" : "#059669"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : <Empty label="No data yet" height={180} />}
      </Card>

      <div style={grid(classAvg.length || 1)}>
        {classAvg.map((c, i) => (
          <Card key={i}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)", marginBottom: 12 }}>{c.name}</div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <MiniStat label="Avg %" value={`${c.avg}%`} accent={c.avg < 75 ? "yellow" : "green"} />
              <VDiv />
              <MiniStat label="Students" value={c.total} accent="blue" />
              <VDiv />
              <MiniStat label="At Risk" value={c.atRisk} accent="red" />
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

/* ── Class Detail ──────────────────────────────────────────────────── */
function ClassDetailTab({ cls, summary, activeSession, onOverride, onRefresh, onStartSession, startingSession, sessionMsg }) {
  if (!summary) return <Loader />;
  const { class: classInfo, studentStats, atRiskStudents } = summary;
  const chartData = studentStats.map(s => ({ name: s.name?.split(" ")[0], attendance: s.percentage }));

  return (
    <>
      {activeSession ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", marginBottom: 20, background: "var(--success-light)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-md)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--success)" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
            <strong>Live session active</strong>
            <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>· Period {activeSession.periodNumber}</span>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <CloseSessionButton
              sessionId={activeSession._id}
              onClosed={onRefresh}
            />
            <button onClick={onRefresh} style={{ padding: "6px 14px", fontSize: 12, borderRadius: "var(--radius-sm)", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer" }}>↻ Refresh</button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", marginBottom: 20, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: "var(--radius-md)" }}>
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
            No active session for this class today
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {sessionMsg === "success" && (
              <span style={{ fontSize: 12, color: "var(--success)", fontWeight: 600 }}>✅ Session started!</span>
            )}
            {sessionMsg && sessionMsg !== "success" && (
              <span style={{ fontSize: 12, color: "var(--danger)" }}>{sessionMsg}</span>
            )}
            <button
              onClick={onStartSession}
              disabled={startingSession}
              style={{
                padding: "8px 18px", fontSize: 13, fontWeight: 600, borderRadius: "var(--radius-sm)",
                background: startingSession ? "var(--border)" : "var(--accent)",
                color: startingSession ? "var(--text-muted)" : "#fff",
                border: "none", cursor: startingSession ? "not-allowed" : "pointer",
              }}
            >
              {startingSession ? "Starting…" : "▶ Start Session"}
            </button>
          </div>
        </div>
      )}

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <div style={{ width: 48, height: 48, borderRadius: "var(--radius-md)", background: "var(--success-light)", border: "1px solid var(--success-border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>📗</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>{classInfo.subject}</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>{classInfo.subjectCode} · {classInfo.department}</div>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
            <MiniStat label="Sessions" value={classInfo.totalSessions} accent="blue" />
            <MiniStat label="Students" value={classInfo.totalStudents} accent="green" />
            <MiniStat label="At Risk"  value={atRiskStudents.length}   accent="red" />
            <ExportCSVButton classId={cls._id} />
          </div>
        </div>
      </Card>

      {chartData.length > 0 && (
        <Card style={{ marginBottom: 20 }}>
          <SectionTitle>Student Attendance Breakdown</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0,100]} tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={v => [`${v}%`, "Attendance"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="attendance" radius={[5, 5, 0, 0]}>
                {chartData.map((d, i) => <Cell key={i} fill={d.attendance < 75 ? "#DC2626" : d.attendance < 85 ? "#F59E0B" : "#059669"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {atRiskStudents.length > 0 && (
        <div style={{ padding: "11px 16px", marginBottom: 16, background: "var(--danger-light)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-md)", fontSize: 13, color: "var(--danger)" }}>
          ⚠️ {atRiskStudents.length} student(s) below 75% in this class
        </div>
      )}

      <SectionTitle>Student Attendance</SectionTitle>
      <Table
        headers={["Student", "Present", "Absent", "Attendance", "Streak", "Status", activeSession ? "Override" : ""]}
        rows={studentStats.map(s => [
          <div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{s.name}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{s.studentId}</div>
          </div>,
          <span style={{ color: "var(--success)", fontWeight: 600 }}>{s.present}</span>,
          <span style={{ color: "var(--danger)", fontWeight: 600 }}>{s.absent}</span>,
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 50, height: 5, borderRadius: 3, background: "var(--border)", overflow: "hidden" }}>
              <div style={{ height: "100%", borderRadius: 3, width: `${s.percentage}%`, background: s.percentage < 75 ? "var(--danger)" : "var(--success)" }} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: s.percentage < 75 ? "var(--danger)" : s.percentage < 80 ? "var(--warning)" : "var(--success)" }}>{s.percentage}%</span>
          </div>,
          <span style={{ fontSize: 13 }}>🔥 {s.currentStreak}</span>,
          <Badge label={s.atRisk ? "At Risk" : "Good"} variant={s.atRisk ? "red" : "green"} />,
          activeSession ? (
            <button onClick={() => onOverride(activeSession._id, s.studentId, s.name)} style={{ padding: "5px 12px", borderRadius: "var(--radius-sm)", background: "var(--warning-light)", border: "1px solid var(--warning-border)", color: "var(--warning)", fontSize: 12, fontWeight: 500, cursor: "pointer" }}>Override</button>
          ) : "—",
        ])}
      />
    </>
  );
}

/* ── Override Modal ────────────────────────────────────────────────── */
function OverrideModal({ modal, form, setForm, onSubmit, onClose, message }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 32, width: 420, boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 4 }}>Attendance Override</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)", marginBottom: 20 }}>{modal.studentName}</div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-primary)", marginBottom: 8 }}>Status</label>
          <div style={{ display: "flex", gap: 8 }}>
            {["present", "absent"].map(s => (
              <button key={s} onClick={() => setForm(f => ({ ...f, status: s }))} style={{
                flex: 1, padding: 10, borderRadius: "var(--radius-sm)", cursor: "pointer", fontSize: 13, fontWeight: form.status === s ? 600 : 400,
                border: form.status === s ? `1px solid ${s === "present" ? "var(--success)" : "var(--danger)"}` : "1px solid var(--border)",
                background: form.status === s ? (s === "present" ? "var(--success-light)" : "var(--danger-light)") : "transparent",
                color: form.status === s ? (s === "present" ? "var(--success)" : "var(--danger)") : "var(--text-secondary)",
              }}>{s === "present" ? "✓ Present" : "✗ Absent"}</button>
            ))}
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-primary)", marginBottom: 8 }}>Reason <span style={{ color: "var(--danger)" }}>*</span></label>
          <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="e.g. Student was present but app failed to connect…" rows={3}
            style={{ width: "100%", padding: "10px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--text-primary)", background: "var(--surface)", outline: "none", resize: "vertical", boxSizing: "border-box" }}
            onFocus={e => e.target.style.borderColor = "var(--accent)"} onBlur={e => e.target.style.borderColor = "var(--border)"} />
        </div>
        {message === "success"
          ? <div style={{ padding: "12px 16px", background: "var(--success-light)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--success)", fontWeight: 500 }}>✓ Override applied successfully</div>
          : message
          ? <div style={{ padding: "10px 14px", background: "var(--danger-light)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--danger)", marginBottom: 16 }}>{message}</div>
          : null}
        {message !== "success" && (
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button onClick={onClose} style={{ flex: 1, padding: 10, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", background: "transparent", color: "var(--text-secondary)", fontSize: 13, cursor: "pointer" }}>Cancel</button>
            <button onClick={onSubmit} style={{ flex: 1, padding: 10, borderRadius: "var(--radius-sm)", border: "none", background: "var(--accent)", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", boxShadow: "0 2px 8px rgba(37,99,235,0.25)" }}>Apply Override</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Shared ────────────────────────────────────────────────────────── */
function PageHeader({ title, subtitle }) {
  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4, fontWeight: 500 }}>{subtitle}</div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", letterSpacing: -0.5 }}>{title}</h1>
    </div>
  );
}
function Loader() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 80, gap: 12 }}>
      <div style={{ width: 32, height: 32, border: "3px solid var(--border)", borderTopColor: "var(--success)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading…</div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
function VDiv() { return <div style={{ width: 1, background: "var(--border)", margin: "0 8px" }} />; }
function Empty({ label, height = 120 }) { return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: 13 }}>{label}</div>; }
const grid    = cols => ({ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 16 });
const mainStyle = { flex: 1, padding: "36px 40px", overflowY: "auto", minHeight: "100vh" };
const classCard = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", padding: "16px 20px", cursor: "pointer", display: "flex", alignItems: "center", gap: 16, transition: "all 0.12s", boxShadow: "var(--shadow-sm)" };
const linkBtn   = { padding: "9px 18px", borderRadius: "var(--radius-sm)", background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: 13, fontWeight: 500, cursor: "pointer", boxShadow: "var(--shadow-sm)" };