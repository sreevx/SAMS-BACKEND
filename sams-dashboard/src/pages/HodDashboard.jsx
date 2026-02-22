import { useEffect, useState } from "react";
import API from "../api/axios";
import Sidebar from "../components/Sidebar";
import { StatCard, SectionTitle, Badge, Table, Card, MiniStat } from "../components/UI";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { ExportCSVButton, SendAlertsButton } from "../components/DashboardActions";

export default function HodDashboard() {
  const [dashboard,     setDashboard]     = useState(null);
  const [classes,       setClasses]       = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [classSummary,  setClassSummary]  = useState(null);
  const [activeTab,     setActiveTab]     = useState("Overview");
  const [loading,       setLoading]       = useState(true);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [dashRes, classRes] = await Promise.all([API.get("/analytics/dashboard"), API.get("/classes")]);
      setDashboard(dashRes.data.data);
      setClasses(classRes.data.data || []);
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

  const handleClassSelect = (cls) => {
    setSelectedClass(cls);
    fetchClassSummary(cls._id);
    setActiveTab("Class Detail");
  };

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
        <PageHeader title={activeTab === "Overview" ? "Department Overview" : activeTab} subtitle="Head of Department" />
        {activeTab === "Overview"     && dashboard && <OverviewTab data={dashboard} onViewClasses={() => setActiveTab("Classes")} />}
        {activeTab === "Classes"      && <ClassesTab classes={classes} onSelect={handleClassSelect} />}
        {activeTab === "At-Risk"      && dashboard && <AtRiskTab students={dashboard.atRiskStudents} />}
        {activeTab === "Analytics"    && dashboard && <AnalyticsTab classes={classes} />}
        {activeTab === "Class Detail" && selectedClass && <ClassDetailTab cls={selectedClass} summary={classSummary} />}
      </main>
    </div>
  );
}

/* ── Overview ──────────────────────────────────────────────────────── */
function OverviewTab({ data, onViewClasses }) {
  const { overall, today, devices, atRiskStudents } = data;

  const riskPie = [
    { name: "Critical (<60%)", value: (atRiskStudents || []).filter(s => parseFloat(s.percentage) < 60).length,  color: "#DC2626" },
    { name: "At Risk (<75%)",  value: (atRiskStudents || []).filter(s => parseFloat(s.percentage) >= 60).length, color: "#F59E0B" },
    { name: "Safe",            value: Math.max(0, overall.totalStudents - overall.atRiskCount),                  color: "#059669" },
  ].filter(d => d.value > 0);

  const attendBar = [
    { name: "Present", value: today.presentCount,                      fill: "#7C3AED" },
    { name: "Absent",  value: today.totalRecords - today.presentCount, fill: "#F87171" },
  ];

  return (
    <>
      <div style={grid(4)}>
        <StatCard title="Total Students"     value={overall.totalStudents}             icon="👤" accent="blue" />
        <StatCard title="Total Classes"      value={overall.totalClasses}              icon="📚" accent="green" />
        <StatCard title="At-Risk Students"   value={overall.atRiskCount}               icon="⚠️" accent="red"    sub="Below 75%" />
        <StatCard title="Today's Attendance" value={`${today.attendancePercentage}%`}  icon="📊" accent="yellow" />
      </div>

      <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <SectionTitle>Today's Attendance</SectionTitle>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={attendBar} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {attendBar.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle>Student Risk Distribution</SectionTitle>
          {riskPie.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={riskPie} dataKey="value" innerRadius={50} outerRadius={75} paddingAngle={3}>
                  {riskPie.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty label="No data yet" height={180} />}
        </Card>
      </div>

      <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <SectionTitle>Today — {today.date}</SectionTitle>
          <div style={{ display: "flex" }}>
            <MiniStat label="Sessions" value={today.totalSessions}  accent="blue" />
            <VDiv />
            <MiniStat label="Active"   value={today.activeSessions} accent="green" />
            <VDiv />
            <MiniStat label="Present"  value={today.presentCount}   accent="gray" />
          </div>
        </Card>
        <Card>
          <SectionTitle>Device Health</SectionTitle>
          <div style={{ display: "flex" }}>
            <MiniStat label="Online"  value={devices.online}       accent="green" />
            <VDiv />
            <MiniStat label="Offline" value={devices.offline}      accent="red" />
            <VDiv />
            <MiniStat label="Tamper"  value={devices.tamperAlerts} accent="yellow" />
          </div>
        </Card>
      </div>

      <div style={{ marginTop: 20 }}>
        <button onClick={onViewClasses} style={linkBtn}>View all classes →</button>
      </div>
    </>
  );
}

/* ── Classes ───────────────────────────────────────────────────────── */
function ClassesTab({ classes, onSelect }) {
  const chartData = classes.map(c => ({ name: c.subjectCode || c.subject?.slice(0,8), students: c.students?.length || 0 }));
  return (
    <>
      {classes.length > 0 && (
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>Enrollment by Class</SectionTitle>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="students" fill="#7C3AED" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
      <SectionTitle>{classes.length} Classes</SectionTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {classes.map(cls => (
          <div key={cls._id} onClick={() => onSelect(cls)} style={classCard}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--accent-light)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "var(--shadow-sm)"; }}>
            <div style={{
              width: 40, height: 40, borderRadius: "var(--radius-sm)",
              background: "var(--accent-light)", border: "1px solid var(--accent-border)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
            }}>📚</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{cls.subject}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{cls.subjectCode} · {cls.department} · Sem {cls.semester}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{cls.students?.length || 0}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>students</div>
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", minWidth: 80, textAlign: "right" }}>{cls.professorId?.name?.split(" ")[0] || "—"}</div>
            <span style={{ color: "var(--text-muted)", fontSize: 16 }}>›</span>
          </div>
        ))}
        {classes.length === 0 && <Empty label="No classes found" height={80} />}
      </div>
    </>
  );
}

/* ── At-Risk ───────────────────────────────────────────────────────── */
function AtRiskTab({ students }) {
  const chartData = (students || []).map(s => ({ name: s.name?.split(" ")[0], attendance: parseFloat(s.percentage) }));
  return (
    <>
      <div style={{ padding: "13px 16px", marginBottom: 20, background: "var(--danger-light)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-md)", fontSize: 13, color: "var(--danger)", display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ fontSize: 16 }}>⚠️</span>
        <span><strong>{students?.length || 0} students</strong> are below the 75% threshold. Consider notifying guardians.</span>
      </div>
      {chartData.length > 0 && (
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>At-Risk Student Attendance</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0,100]} tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={v => [`${v}%`, "Attendance"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="attendance" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => <Cell key={i} fill={d.attendance < 60 ? "#DC2626" : "#F59E0B"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
      <Table
        headers={["Student", "Student ID", "Department", "Attendance"]}
        rows={(students || []).map(s => [
          <span style={{ fontWeight: 600 }}>{s.name}</span>,
          <code style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text-secondary)" }}>{s.studentId}</code>,
          s.department,
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 70, height: 6, borderRadius: 3, background: "var(--border)", overflow: "hidden" }}>
              <div style={{ height: "100%", borderRadius: 3, width: `${s.percentage}%`, background: parseFloat(s.percentage) < 60 ? "var(--danger)" : "var(--warning)" }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: parseFloat(s.percentage) < 60 ? "var(--danger)" : "var(--warning)" }}>{s.percentage}%</span>
          </div>,
        ])}
      />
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
        API.get(`/analytics/class/${c._id}/summary`).then(r => r.data.data).catch(() => null)
      ));
      setSummaries(results.filter(Boolean));
      setLoading(false);
    };
    if (classes.length) fetch();
    else setLoading(false);
  }, [classes]);

  if (loading) return <Loader />;

  const classAvg = summaries.map(s => ({
    name: s.class?.subjectCode || s.class?.subject?.slice(0,8),
    avg: s.studentStats?.length
      ? Math.round(s.studentStats.reduce((acc, st) => acc + st.percentage, 0) / s.studentStats.length)
      : 0,
    atRisk: s.atRiskStudents?.length || 0,
  }));

  return (
    <>
      <Card style={{ marginBottom: 24 }}>
        <SectionTitle>Average Attendance by Class</SectionTitle>
        {classAvg.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={classAvg} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0,100]} tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={v => [`${v}%`, "Avg Attendance"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="avg" radius={[6, 6, 0, 0]}>
                {classAvg.map((d, i) => <Cell key={i} fill={d.avg < 75 ? "#F59E0B" : "#059669"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : <Empty label="No data yet" height={180} />}
      </Card>

      <Card>
        <SectionTitle>At-Risk Count by Class</SectionTitle>
        {classAvg.length > 0 ? (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={classAvg} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="atRisk" fill="#DC2626" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <Empty label="No data yet" height={140} />}
      </Card>
    </>
  );
}

/* ── Class Detail ──────────────────────────────────────────────────── */
function ClassDetailTab({ cls, summary }) {
  if (!summary) return <Loader />;
  const { class: classInfo, studentStats, atRiskStudents } = summary;
  const chartData = studentStats.map(s => ({ name: s.name?.split(" ")[0], attendance: s.percentage }));

  return (
    <>
      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <div style={{ width: 48, height: 48, borderRadius: "var(--radius-md)", background: "var(--accent-light)", border: "1px solid var(--accent-border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>📚</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>{classInfo.subject}</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 3 }}>{classInfo.subjectCode} · {classInfo.department} · Prof. {classInfo.professor?.name || "—"}</div>
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            <MiniStat label="Sessions" value={classInfo.totalSessions} accent="blue" />
            <MiniStat label="Students" value={classInfo.totalStudents} accent="green" />
            <MiniStat label="At Risk"  value={atRiskStudents.length}   accent="red" />
            <ExportCSVButton classId={cls._id} />
            <SendAlertsButton classId={cls._id} />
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
          ⚠️ {atRiskStudents.length} student(s) below 75% threshold
        </div>
      )}

      <SectionTitle>Student Attendance</SectionTitle>
      <Table
        headers={["Student", "Student ID", "Present", "Absent", "Attendance", "Status"]}
        rows={studentStats.map(s => [
          <span style={{ fontWeight: 600 }}>{s.name}</span>,
          <code style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text-secondary)" }}>{s.studentId}</code>,
          <span style={{ color: "var(--success)", fontWeight: 600 }}>{s.present}</span>,
          <span style={{ color: "var(--danger)", fontWeight: 600 }}>{s.absent}</span>,
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 60, height: 5, borderRadius: 3, background: "var(--border)", overflow: "hidden" }}>
              <div style={{ height: "100%", borderRadius: 3, width: `${s.percentage}%`, background: s.percentage < 75 ? "var(--danger)" : "var(--success)" }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: s.percentage < 75 ? "var(--danger)" : s.percentage < 80 ? "var(--warning)" : "var(--success)" }}>{s.percentage}%</span>
          </div>,
          <Badge label={s.atRisk ? "At Risk" : "Good"} variant={s.atRisk ? "red" : "green"} />,
        ])}
      />
    </>
  );
}

/* ── Shared ────────────────────────────────────────────────────────── */
function PageHeader({ title, subtitle }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 32 }}>
      <div>
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4, fontWeight: 500 }}>{subtitle}</div>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", letterSpacing: -0.5 }}>{title}</h1>
      </div>
    </div>
  );
}
function Loader() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 80, gap: 12 }}>
      <div style={{ width: 32, height: 32, border: "3px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading…</div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
function VDiv() { return <div style={{ width: 1, background: "var(--border)", margin: "0 16px" }} />; }
function Empty({ label, height = 120 }) { return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: 13 }}>{label}</div>; }
const grid    = cols => ({ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 16 });
const mainStyle = { flex: 1, padding: "36px 40px", overflowY: "auto", minHeight: "100vh" };
const classCard = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", padding: "16px 20px", cursor: "pointer", display: "flex", alignItems: "center", gap: 16, transition: "all 0.12s", boxShadow: "var(--shadow-sm)" };
const linkBtn   = { padding: "9px 18px", borderRadius: "var(--radius-sm)", background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: 13, fontWeight: 500, cursor: "pointer", boxShadow: "var(--shadow-sm)" };