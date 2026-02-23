import { useEffect, useState } from "react";
import API from "../api/axios";
import Sidebar from "../components/Sidebar";
import { StatCard, SectionTitle, Badge, Table, Card, MiniStat } from "../components/UI";
import { ExportCSVButton, SendAlertsButton } from "../components/DashboardActions";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

const TABS = ["Overview", "Users", "Classes", "Devices", "Sessions", "At-Risk"];

/* ────────────────────────────────────────────────────────────────────
   Shared Form Atoms
──────────────────────────────────────────────────────────────────── */
function FInput({ label, type = "text", value, onChange, placeholder, required, disabled }) {
  const [f, setF] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && (
        <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
          {label}{required && <span style={{ color: "var(--danger)", marginLeft: 2 }}>*</span>}
        </label>
      )}
      <input
        type={type} value={value} onChange={onChange}
        placeholder={placeholder} required={required} disabled={disabled}
        onFocus={() => setF(true)} onBlur={() => setF(false)}
        style={{
          padding: "9px 12px",
          border: `1.5px solid ${f ? "var(--accent)" : "var(--border)"}`,
          borderRadius: "var(--radius-sm)", fontSize: 13,
          color: "var(--text-primary)",
          background: disabled ? "#F8FAFC" : "#fff",
          outline: "none", transition: "border-color 0.15s",
          boxSizing: "border-box", width: "100%",
        }}
      />
    </div>
  );
}

function FSelect({ label, value, onChange, options, required }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && (
        <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
          {label}{required && <span style={{ color: "var(--danger)", marginLeft: 2 }}>*</span>}
        </label>
      )}
      <select value={value} onChange={onChange} required={required}
        style={{
          padding: "9px 12px", border: "1.5px solid var(--border)",
          borderRadius: "var(--radius-sm)", fontSize: 13,
          color: "var(--text-primary)", background: "#fff",
          outline: "none", width: "100%", cursor: "pointer",
        }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function FRow({ cols = 2, children }) {
  const arr = Array.isArray(children) ? children : [children];
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 14 }}>
      {arr}
    </div>
  );
}

function SaveBtn({ loading, label = "Save", loadingLabel = "Saving…" }) {
  return (
    <button type="submit" disabled={loading} style={{
      padding: "10px 24px",
      background: loading ? "#93B4F7" : "var(--accent)",
      color: "#fff", border: "none", borderRadius: "var(--radius-sm)",
      fontSize: 13, fontWeight: 600,
      cursor: loading ? "not-allowed" : "pointer",
      boxShadow: "0 2px 8px rgba(37,99,235,0.2)",
    }}>{loading ? loadingLabel : label}</button>
  );
}

function Toast({ text, type }) {
  if (!text) return null;
  const ok = type === "success";
  return (
    <div style={{
      padding: "10px 14px", borderRadius: "var(--radius-sm)",
      fontSize: 13,
      background: ok ? "var(--success-light)" : "var(--danger-light)",
      border: `1px solid ${ok ? "var(--success-border)" : "var(--danger-border)"}`,
      color: ok ? "var(--success)" : "var(--danger)",
      display: "flex", alignItems: "center", gap: 6,
    }}>
      {ok ? "✓" : "⚠"} {text}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Main Dashboard
──────────────────────────────────────────────────────────────────── */
export default function AdminDashboard() {
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState("");
  const [activeTab, setActiveTab] = useState("Overview");

  useEffect(() => {
    fetchDashboard();
    const iv = setInterval(fetchDashboard, 30000);
    return () => clearInterval(iv);
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await API.get("/analytics/dashboard");
      setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load");
    } finally { setLoading(false); }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <main style={{ flex: 1, padding: "36px 40px", overflowY: "auto", minHeight: "100vh" }}>
        {/* Page header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 32 }}>
          <div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4, fontWeight: 500 }}>SAMS Admin</div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", letterSpacing: -0.5 }}>
              {activeTab === "Overview" ? "Dashboard" : activeTab}
            </h1>
          </div>
          <div style={{
            display: "flex", alignItems: "center", gap: 8, fontSize: 12,
            color: "var(--text-muted)", background: "#fff",
            border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
            padding: "7px 12px", boxShadow: "var(--shadow-sm)",
          }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10B981", display: "inline-block" }} />
            Live · refreshes every 30s
          </div>
        </div>

        {loading && <Loader />}
        {error   && <ErrorBox msg={error} />}
        {!loading && (
          <>
            {activeTab === "Overview" && data && <OverviewTab data={data} />}
            {activeTab === "Users"    && <UsersTab />}
            {activeTab === "Classes"  && <ClassesTab />}
            {activeTab === "Devices"  && data && <DevicesTab data={data.devices} onRefresh={fetchDashboard} />}
            {activeTab === "Sessions" && data && <SessionsTab data={data.today} onRefresh={fetchDashboard} />}
            {activeTab === "At-Risk"  && data && <AtRiskTab students={data.atRiskStudents} />}
          </>
        )}
      </main>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Overview Tab
──────────────────────────────────────────────────────────────────── */
function OverviewTab({ data }) {
  const { devices, today, overall, atRiskStudents } = data;

  const attendanceBar = [
    { name: "Present", value: today.presentCount,                      fill: "#2563EB" },
    { name: "Absent",  value: today.totalRecords - today.presentCount, fill: "#F87171" },
  ];

  const devicePie = [
    { name: "Online",  value: devices.online,  color: "#059669" },
    { name: "Offline", value: devices.offline, color: "#DC2626" },
  ].filter(d => d.value > 0);

  const riskPie = [
    { name: "Critical (<60%)", value: (atRiskStudents || []).filter(s => parseFloat(s.percentage) < 60).length,  color: "#DC2626" },
    { name: "At Risk (<75%)",  value: (atRiskStudents || []).filter(s => parseFloat(s.percentage) >= 60).length, color: "#F59E0B" },
    { name: "Safe",            value: Math.max(0, overall.totalStudents - overall.atRiskCount),                  color: "#059669" },
  ].filter(d => d.value > 0);

  return (
    <>
      <div style={grid(4)}>
        <StatCard title="Total Students"     value={overall.totalStudents}             icon="👤" accent="blue" />
        <StatCard title="Total Classes"      value={overall.totalClasses}              icon="📚" accent="green" />
        <StatCard title="At-Risk Students"   value={overall.atRiskCount}               icon="⚠️" accent="red"    sub="Below 75%" />
        <StatCard title="Today's Attendance" value={`${today.attendancePercentage}%`}  icon="📊" accent="yellow"
          sub={`${today.presentCount} of ${today.totalRecords} present`} />
      </div>

      {/* Charts */}
      <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
        <Card>
          <SectionTitle>Today's Attendance</SectionTitle>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={attendanceBar} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #E4E7EC" }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {attendanceBar.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle>Device Status</SectionTitle>
          {devicePie.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={devicePie} dataKey="value" innerRadius={50} outerRadius={75} paddingAngle={3}>
                  {devicePie.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: "#5C6B7A" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Empty label="No devices registered" height={180} />
          )}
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
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: "#5C6B7A" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Empty label="No student data" height={180} />
          )}
        </Card>
      </div>

      {/* Mini-stat cards */}
      <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <SectionTitle>Device Health</SectionTitle>
          <div style={{ display: "flex", gap: 8 }}>
            <MiniStat label="Online"        value={devices.online}       accent="green" />
            <VDiv />
            <MiniStat label="Offline"       value={devices.offline}      accent="red" />
            <VDiv />
            <MiniStat label="Tamper Alerts" value={devices.tamperAlerts} accent="yellow" />
          </div>
        </Card>
        <Card>
          <SectionTitle>Today — {today.date}</SectionTitle>
          <div style={{ display: "flex", gap: 8 }}>
            <MiniStat label="Sessions" value={today.totalSessions}  accent="blue" />
            <VDiv />
            <MiniStat label="Active"   value={today.activeSessions} accent="green" />
            <VDiv />
            <MiniStat label="Records"  value={today.totalRecords}   accent="gray" />
          </div>
        </Card>
      </div>
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Users Tab
──────────────────────────────────────────────────────────────────── */
function UsersTab() {
  const blank = { name: "", email: "", password: "", role: "student", studentId: "", department: "", phone: "", parentEmail: "" };
  const [form,     setForm]     = useState(blank);
  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(true);
  const [msg,      setMsg]      = useState({ text: "", type: "" });

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      const res = await API.get("/users");
      setUsers(res.data.data || []);
    } catch { setUsers([]); }
    finally { setFetching(false); }
  };

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setMsg({ text: "", type: "" });
    try {
      const payload = { ...form };
      if (form.role !== "student") { delete payload.studentId; delete payload.parentEmail; }
      if (!payload.phone) delete payload.phone;
      await API.post("/auth/register", payload);
      setMsg({ text: `${form.role} account for "${form.name}" created.`, type: "success" });
      setForm(blank); fetchUsers();
    } catch (err) {
      setMsg({ text: err.response?.data?.message || "Failed", type: "error" });
    } finally { setLoading(false); }
  };

  const roleCounts = ["admin", "hod", "professor", "student"].map(r => ({
    role: r.charAt(0).toUpperCase() + r.slice(1),
    count: users.filter(u => u.role === r).length,
  }));

  return (
    <>
      {users.length > 0 && (
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>Users by Role</SectionTitle>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={roleCounts} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="role" tick={{ fontSize: 12, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Card style={{ marginBottom: 24 }}>
        <SectionTitle>Create New Account</SectionTitle>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <FRow>
            <FInput label="Full Name" value={form.name} onChange={set("name")} placeholder="Dr. Jane Smith" required />
            <FInput label="Email" type="email" value={form.email} onChange={set("email")} placeholder="jane@college.edu" required />
          </FRow>
          <FRow>
            <FInput label="Password" type="password" value={form.password} onChange={set("password")} placeholder="Min 6 characters" required />
            <FSelect label="Role" value={form.role} onChange={set("role")} required options={[
              { value: "student",   label: "Student" },
              { value: "professor", label: "Professor" },
              { value: "hod",       label: "Head of Department" },
              { value: "admin",     label: "Admin" },
            ]} />
          </FRow>
          <FRow>
            <FInput label="Department" value={form.department} onChange={set("department")} placeholder="Computer Science" />
            <FInput label="Phone" value={form.phone} onChange={set("phone")} placeholder="+91 9876543210" />
          </FRow>
          {form.role === "student" && (
            <FRow>
              <FInput label="Student ID" value={form.studentId} onChange={set("studentId")} placeholder="CS2024001" required />
              <FInput label="Parent Email" type="email" value={form.parentEmail} onChange={set("parentEmail")} placeholder="parent@email.com" />
            </FRow>
          )}
          <Toast text={msg.text} type={msg.type} />
          <div><SaveBtn loading={loading} label="Create Account" loadingLabel="Creating…" /></div>
        </form>
      </Card>

      <SectionTitle>All Users ({users.length})</SectionTitle>
      {fetching ? <Loader /> : (
        <Table
          headers={["Name", "Email", "Role", "Student ID", "Department", "Status"]}
          rows={users.map(u => [
            <span style={{ fontWeight: 600 }}>{u.name}</span>,
            <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>{u.email}</span>,
            <Badge label={u.role?.toUpperCase()} variant={
              u.role === "admin" ? "red" : u.role === "professor" ? "blue" :
              u.role === "hod" ? "yellow" : "green"} />,
            u.studentId
              ? <code style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text-secondary)" }}>{u.studentId}</code>
              : "—",
            u.department || "—",
            <Badge label={u.isActive !== false ? "Active" : "Inactive"} variant={u.isActive !== false ? "green" : "default"} />,
          ])}
        />
      )}
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Classes Tab
──────────────────────────────────────────────────────────────────── */
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const BLANK_SLOT = { day: "Monday", startTime: "09:00", endTime: "10:00", periodNumber: 1, deviceId: "" };

function ClassesTab() {
  const blankForm = { subject: "", subjectCode: "", department: "", semester: "1", professorId: "" };
  const [form,         setForm]         = useState(blankForm);
  const [slots,        setSlots]        = useState([{ ...BLANK_SLOT }]);
  const [classes,      setClasses]      = useState([]);
  const [profs,        setProfs]        = useState([]);
  const [students,     setStudents]     = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [fetching,     setFetching]     = useState(true);
  const [msg,          setMsg]          = useState({ text: "", type: "" });
  const [enrollTarget, setEnrollTarget] = useState(null);
  const [selectedStuds,setSelectedStuds]= useState([]);
  const [enrollLoading,setEnrollLoading]= useState(false);
  const [enrollMsg,    setEnrollMsg]    = useState({ text: "", type: "" });

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [clsRes, usersRes] = await Promise.all([API.get("/classes"), API.get("/users")]);
      setClasses(clsRes.data.data || []);
      const all = usersRes.data.data || [];
      setProfs(all.filter(u => u.role === "professor" || u.role === "hod"));
      setStudents(all.filter(u => u.role === "student"));
    } catch { }
    finally { setFetching(false); }
  };

  const set        = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const addSlot    = () => setSlots(s => [...s, { ...BLANK_SLOT }]);
  const removeSlot = i  => setSlots(s => s.filter((_, idx) => idx !== i));
  const setSlot    = (i, k, v) => setSlots(s => s.map((sl, idx) => idx === i ? { ...sl, [k]: v } : sl));

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setMsg({ text: "", type: "" });
    try {
      await API.post("/classes", { ...form, semester: parseInt(form.semester), schedule: slots.map(s => ({ ...s, periodNumber: parseInt(s.periodNumber) })) });
      setMsg({ text: `Class "${form.subject}" created.`, type: "success" });
      setForm(blankForm); setSlots([{ ...BLANK_SLOT }]); fetchAll();
    } catch (err) {
      setMsg({ text: err.response?.data?.message || "Failed", type: "error" });
    } finally { setLoading(false); }
  };

  const handleEnroll = async () => {
    if (!selectedStuds.length) { setEnrollMsg({ text: "Select at least one student.", type: "error" }); return; }
    setEnrollLoading(true);
    try {
      await API.post(`/classes/${enrollTarget}/enroll`, { studentIds: selectedStuds });
      setEnrollMsg({ text: "Students enrolled.", type: "success" });
      setSelectedStuds([]); fetchAll();
    } catch (err) {
      setEnrollMsg({ text: err.response?.data?.message || "Failed", type: "error" });
    } finally { setEnrollLoading(false); }
  };

  const toggleStud = id => setSelectedStuds(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const classChart = classes.map(c => ({ name: c.subjectCode || c.subject?.slice(0,8), students: c.students?.length || 0 }));

  return (
    <>
      {classes.length > 0 && (
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>Students per Class</SectionTitle>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={classChart} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="students" fill="#059669" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Card style={{ marginBottom: 24 }}>
        <SectionTitle>Create New Class</SectionTitle>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <FRow>
            <FInput label="Subject Name" value={form.subject} onChange={set("subject")} placeholder="Data Structures" required />
            <FInput label="Subject Code" value={form.subjectCode} onChange={set("subjectCode")} placeholder="CS301" required />
          </FRow>
          <FRow>
            <FInput label="Department" value={form.department} onChange={set("department")} placeholder="Computer Science" required />
            <FSelect label="Semester" value={form.semester} onChange={set("semester")} required
              options={Array.from({ length: 8 }, (_, i) => ({ value: String(i+1), label: `Semester ${i+1}` }))} />
          </FRow>
          <FSelect label="Assign Professor" value={form.professorId} onChange={set("professorId")} required
            options={[{ value: "", label: "— Select Professor —" }, ...profs.map(p => ({ value: p._id, label: `${p.name} (${p.role})` }))]} />

          {/* Schedule builder */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Schedule Slots</label>
              <button type="button" onClick={addSlot} style={{
                padding: "5px 12px", fontSize: 12, borderRadius: "var(--radius-sm)",
                background: "var(--accent-light)", border: "1px solid var(--accent-border)",
                color: "var(--accent)", cursor: "pointer", fontWeight: 600,
              }}>+ Add Slot</button>
            </div>
            {slots.map((slot, i) => (
              <div key={i} style={{
                display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr 0.6fr 1.5fr auto",
                gap: 10, marginBottom: 10, alignItems: "end",
                padding: "12px", background: "#F8FAFC",
                border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
              }}>
                <FSelect label={i === 0 ? "Day" : ""} value={slot.day}
                  onChange={e => setSlot(i, "day", e.target.value)}
                  options={DAYS.map(d => ({ value: d, label: d }))} />
                <FInput label={i === 0 ? "Start" : ""} type="time" value={slot.startTime} onChange={e => setSlot(i, "startTime", e.target.value)} />
                <FInput label={i === 0 ? "End" : ""} type="time" value={slot.endTime} onChange={e => setSlot(i, "endTime", e.target.value)} />
                <FInput label={i === 0 ? "Period" : ""} type="number" value={slot.periodNumber} onChange={e => setSlot(i, "periodNumber", e.target.value)} placeholder="1" />
                <FInput label={i === 0 ? "Device ID" : ""} value={slot.deviceId} onChange={e => setSlot(i, "deviceId", e.target.value)} placeholder="ESP32_ROOM_101" />
                {slots.length > 1 && (
                  <button type="button" onClick={() => removeSlot(i)} style={{
                    padding: "8px 10px", fontSize: 16, borderRadius: "var(--radius-sm)",
                    background: "var(--danger-light)", border: "1px solid var(--danger-border)",
                    color: "var(--danger)", cursor: "pointer",
                    alignSelf: i === 0 ? "flex-end" : "center",
                  }}>×</button>
                )}
              </div>
            ))}
          </div>
          <Toast text={msg.text} type={msg.type} />
          <div><SaveBtn loading={loading} label="Create Class" loadingLabel="Creating…" /></div>
        </form>
      </Card>

      <SectionTitle>{classes.length} Classes</SectionTitle>
      {fetching ? <Loader /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {classes.map(cls => (
            <Card key={cls._id}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>
                    {cls.subject}
                    <code style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text-muted)", marginLeft: 10, fontWeight: 400 }}>{cls.subjectCode}</code>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                    {cls.department} · Semester {cls.semester} · Prof. {cls.professorId?.name || "—"}
                  </div>
                  <div style={{ marginTop: 6 }}>
                    {(cls.schedule || []).map((s, i) => (
                      <span key={i} style={{ display: "inline-block", marginRight: 6, marginTop: 4, padding: "2px 9px", borderRadius: 20, background: "var(--accent-light)", color: "var(--accent)", fontSize: 11, fontWeight: 500 }}>
                        {s.day} {s.startTime}–{s.endTime} P{s.periodNumber}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 20, alignItems: "center", flexShrink: 0 }}>
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "var(--accent)" }}>{cls.students?.length || 0}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>enrolled</div>
                  </div>
                  <ExportCSVButton classId={cls._id} />
                  <SendAlertsButton classId={cls._id} />
                  <button onClick={() => { setEnrollTarget(enrollTarget === cls._id ? null : cls._id); setSelectedStuds([]); setEnrollMsg({ text: "", type: "" }); }}
                    style={{
                      padding: "7px 14px", fontSize: 12, fontWeight: 600, borderRadius: "var(--radius-sm)", cursor: "pointer",
                      background: enrollTarget === cls._id ? "var(--accent)" : "var(--accent-light)",
                      border: "1px solid var(--accent-border)", color: enrollTarget === cls._id ? "#fff" : "var(--accent)",
                    }}>
                    {enrollTarget === cls._id ? "Cancel" : "Enroll Students"}
                  </button>
                </div>
              </div>

              {enrollTarget === cls._id && (
                <div style={{ marginTop: 16, padding: 16, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)" }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 10 }}>Select students to enroll in {cls.subject}:</div>
                  {students.length === 0
                    ? <div style={{ fontSize: 12, color: "var(--text-muted)", padding: "10px 0" }}>No students yet. Create student accounts first.</div>
                    : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8, marginBottom: 12 }}>
                        {students.map(s => {
                          const enrolled = (cls.students || []).some(e => (e._id || e) === s._id);
                          const checked  = selectedStuds.includes(s._id);
                          return (
                            <label key={s._id} style={{
                              display: "flex", alignItems: "center", gap: 8, padding: "8px 10px",
                              borderRadius: "var(--radius-sm)",
                              border: `1px solid ${checked ? "var(--accent)" : "var(--border)"}`,
                              background: enrolled ? "#F1F5F9" : checked ? "var(--accent-light)" : "#fff",
                              cursor: enrolled ? "default" : "pointer", opacity: enrolled ? 0.55 : 1,
                            }}>
                              <input type="checkbox" checked={checked || enrolled} disabled={enrolled} onChange={() => !enrolled && toggleStud(s._id)} style={{ accentColor: "var(--accent)" }} />
                              <div>
                                <div style={{ fontSize: 12, fontWeight: 500 }}>{s.name}</div>
                                <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{s.studentId || s.email}</div>
                                {enrolled && <div style={{ fontSize: 10, color: "var(--success)" }}>already enrolled</div>}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  <Toast text={enrollMsg.text} type={enrollMsg.type} />
                  <div style={{ marginTop: 10 }}>
                    <button onClick={handleEnroll} disabled={enrollLoading || !selectedStuds.length} style={{
                      padding: "8px 20px", fontSize: 13, fontWeight: 600, borderRadius: "var(--radius-sm)",
                      cursor: "pointer", background: "var(--accent)", color: "#fff", border: "none",
                      opacity: (enrollLoading || !selectedStuds.length) ? 0.4 : 1,
                    }}>
                      {enrollLoading ? "Enrolling…" : `Enroll ${selectedStuds.length} Student${selectedStuds.length !== 1 ? "s" : ""}`}
                    </button>
                  </div>
                </div>
              )}
            </Card>
          ))}
          {classes.length === 0 && <Empty label="No classes yet. Create your first class above." height={80} />}
        </div>
      )}
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Devices Tab
──────────────────────────────────────────────────────────────────── */
function DevicesTab({ data, onRefresh }) {
  const blank = { deviceId: "", secretKey: "", classroomName: "", building: "", floor: "" };
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setMsg({ text: "", type: "" });
    try {
      await API.post("/devices/register", form);
      setMsg({ text: `Device "${form.deviceId}" registered.`, type: "success" });
      setForm(blank); onRefresh();
    } catch (err) {
      setMsg({ text: err.response?.data?.message || "Failed", type: "error" });
    } finally { setLoading(false); }
  };

  return (
    <>
      <div style={grid(3)}>
        <StatCard title="Total Devices"  value={data.total}        icon="📡" accent="blue" />
        <StatCard title="Online"          value={data.online}       icon="🟢" accent="green" />
        <StatCard title="Tamper Alerts"  value={data.tamperAlerts} icon="⚠️" accent="yellow" />
      </div>
      <div style={{ marginTop: 24 }}>
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>Register New Device</SectionTitle>
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <FRow>
              <FInput label="Device ID"   value={form.deviceId}   onChange={set("deviceId")}   placeholder="ESP32_ROOM_101"    required />
              <FInput label="Secret Key"  type="password" value={form.secretKey} onChange={set("secretKey")} placeholder="strong-secret-key" required />
            </FRow>
            <FRow cols={3}>
              <FInput label="Classroom"   value={form.classroomName} onChange={set("classroomName")} placeholder="Lab 101"       required />
              <FInput label="Building"    value={form.building}      onChange={set("building")}       placeholder="Block A" />
              <FInput label="Floor"       value={form.floor}         onChange={set("floor")}          placeholder="Ground Floor" />
            </FRow>
            <Toast text={msg.text} type={msg.type} />
            <div><SaveBtn loading={loading} label="Register Device" loadingLabel="Registering…" /></div>
          </form>
        </Card>
        <SectionTitle>All Devices</SectionTitle>
        <Table
          headers={["Device ID", "Classroom", "Building", "Status", "Last Seen", "Tampers"]}
          rows={(data.list || []).map(d => [
            <code style={{ fontSize: 12, color: "var(--accent)", fontFamily: "monospace" }}>{d.deviceId}</code>,
            d.classroomName, d.building || "—",
            <Badge label={d.isOnline ? "Online" : "Offline"} variant={d.isOnline ? "green" : "red"} />,
            d.lastSeen ? new Date(d.lastSeen).toLocaleString() : "Never",
            <Badge label={`${d.tamperAlerts.filter(a => !a.resolved).length} unresolved`} variant={d.tamperAlerts.some(a => !a.resolved) ? "yellow" : "default"} />,
          ])}
        />
      </div>
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Sessions Tab
──────────────────────────────────────────────────────────────────── */
function SessionsTab({ data, onRefresh }) {
  const [classes,         setClasses]         = useState([]);
  const [startingSession, setStartingSession] = useState(null);
  const [sessionMsg,      setSessionMsg]      = useState({ id: null, msg: "", type: "" });

  useEffect(() => {
    API.get("/classes").then(r => setClasses(r.data.data || [])).catch(() => {});
  }, []);

  const startSession = async (cls) => {
    setStartingSession(cls._id);
    setSessionMsg({ id: cls._id, msg: "", type: "" });
    try {
      await API.post("/sessions/start", { classId: cls._id, periodNumber: 1 });
      setSessionMsg({ id: cls._id, msg: "✅ Session started!", type: "success" });
      setTimeout(() => { setSessionMsg({ id: null, msg: "", type: "" }); onRefresh?.(); }, 2000);
    } catch (err) {
      setSessionMsg({ id: cls._id, msg: err.response?.data?.message || "Failed", type: "error" });
    }
    setStartingSession(null);
  };

  const activeSessions = (data.sessions || []).filter(s => s.status === "active");
  const activeClassIds = activeSessions.map(s => s.classId?._id);

  return (
    <>
      <div style={grid(3)}>
        <StatCard title="Total Sessions"  value={data.totalSessions}             icon="📋" accent="blue" />
        <StatCard title="Active Now"       value={data.activeSessions}            icon="🔴" accent="green" />
        <StatCard title="Attendance Rate" value={`${data.attendancePercentage}%`} icon="📊" accent="yellow" />
      </div>

      <div style={{ marginTop: 20, marginBottom: 20 }}>
        <SectionTitle>Start a Session</SectionTitle>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {classes.map(cls => {
            const isActive  = activeClassIds.includes(cls._id);
            const isLoading = startingSession === cls._id;
            const msg       = sessionMsg.id === cls._id ? sessionMsg : null;
            return (
              <div key={cls._id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "var(--surface)", border: `1px solid ${isActive ? "var(--success-border)" : "var(--border)"}`, borderRadius: "var(--radius-md)" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{cls.subject}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{cls.subjectCode} · {cls.department}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {msg?.msg && <span style={{ fontSize: 12, color: msg.type === "success" ? "var(--success)" : "var(--danger)" }}>{msg.msg}</span>}
                  {isActive
                    ? <Badge label="Active" variant="green" />
                    : <button onClick={() => startSession(cls)} disabled={isLoading}
                        style={{ padding: "7px 16px", fontSize: 12, fontWeight: 600, borderRadius: "var(--radius-sm)", background: isLoading ? "var(--border)" : "var(--accent)", color: isLoading ? "var(--text-muted)" : "#fff", border: "none", cursor: isLoading ? "not-allowed" : "pointer" }}>
                        {isLoading ? "Starting…" : "▶ Start"}
                      </button>
                  }
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <SectionTitle>Today's Sessions</SectionTitle>
        <Table
          headers={["Subject", "Code", "Period", "Status", "Started"]}
          rows={(data.sessions || []).map(s => [
            s.classId?.subject || "—",
            <code style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text-secondary)" }}>{s.classId?.subjectCode || "—"}</code>,
            `Period ${s.periodNumber}`,
            <Badge label={s.status === "active" ? "Active" : "Closed"} variant={s.status === "active" ? "green" : "default"} />,
            s.startedAt ? new Date(s.startedAt).toLocaleTimeString() : "—",
          ])}
        />
      </div>
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────
   At-Risk Tab
──────────────────────────────────────────────────────────────────── */
function AtRiskTab({ students }) {
  const chartData = (students || []).map(s => ({
    name: s.name?.split(" ")[0] || "?",
    attendance: parseFloat(s.percentage),
  }));

  return (
    <>
      <div style={{ padding: "13px 16px", marginBottom: 20, background: "var(--danger-light)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-md)", fontSize: 13, color: "var(--danger)", display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ fontSize: 16 }}>⚠️</span>
        <span><strong>{students?.length || 0} students</strong> are below the 75% attendance threshold.</span>
      </div>

      {chartData.length > 0 && (
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>At-Risk Attendance Overview</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#9AAAB8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={v => [`${v}%`, "Attendance"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="attendance" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => <Cell key={i} fill={d.attendance < 60 ? "#DC2626" : "#F59E0B"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Table
        headers={["Student", "Student ID", "Department", "Attendance", "Risk Level"]}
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
          <Badge label={parseFloat(s.percentage) < 60 ? "Critical" : "At Risk"} variant={parseFloat(s.percentage) < 60 ? "red" : "yellow"} />,
        ])}
      />
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Shared helpers
──────────────────────────────────────────────────────────────────── */
function Loader() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 80, gap: 12 }}>
      <div style={{ width: 32, height: 32, border: "3px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading…</div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
function ErrorBox({ msg }) {
  return <div style={{ padding: "16px 20px", background: "var(--danger-light)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-md)", color: "var(--danger)", fontSize: 13 }}>⚠️ {msg}</div>;
}
function VDiv() {
  return <div style={{ width: 1, background: "var(--border)", margin: "0 8px" }} />;
}
function Empty({ label, height = 120 }) {
  return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: 13 }}>{label}</div>;
}
const grid = cols => ({ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 16 });