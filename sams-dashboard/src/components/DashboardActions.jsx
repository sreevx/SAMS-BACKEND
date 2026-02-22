// ─────────────────────────────────────────────────────────────────────────────
// ADD THESE to your existing ProfessorDashboard.jsx
// These are the new components and functions to add — don't replace the whole file
// ─────────────────────────────────────────────────────────────────────────────

// 1. Add these imports at the top of ProfessorDashboard.jsx:
import { useState } from 'react';

// 2. Add this API base URL constant (if not already there):
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ── Close Session Button Component ────────────────────────────────────────────
export function CloseSessionButton({ sessionId, onClosed }) {
  const [loading, setLoading]   = useState(false);
  const [confirm, setConfirm]   = useState(false);

  const handleClose = async () => {
    if (!confirm) { setConfirm(true); return; }
    setLoading(true);
    try {
      const token = localStorage.getItem('sams_token');
      const res   = await fetch(`${API}/export/session/${sessionId}/close`, {
        method:  'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        onClosed?.();
        alert('Session closed ✅ Attendance alerts sent to at-risk students.');
      } else {
        alert(data.message || 'Failed to close session');
      }
    } catch (err) {
      alert('Network error');
    }
    setLoading(false);
    setConfirm(false);
  };

  return (
    <button
      onClick={handleClose}
      disabled={loading}
      style={{
        padding:       '8px 16px',
        borderRadius:  '8px',
        border:        'none',
        cursor:        loading ? 'not-allowed' : 'pointer',
        fontSize:      '13px',
        fontWeight:    '600',
        background:    confirm ? '#DC2626' : '#FEF3C7',
        color:         confirm ? '#ffffff' : '#92400E',
        transition:    'all 0.15s',
      }}
    >
      {loading ? 'Closing…' : confirm ? '⚠️ Confirm Close' : '🔴 Close Session'}
    </button>
  );
}

// ── CSV Export Button Component ───────────────────────────────────────────────
export function ExportCSVButton({ classId, label = 'Export CSV' }) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('sams_token');
      const res   = await fetch(`${API}/export/class/${classId}/csv`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!res.ok) { alert('Export failed'); setLoading(false); return; }

      // Trigger browser download
      const blob     = await res.blob();
      const url      = window.URL.createObjectURL(blob);
      const a        = document.createElement('a');
      a.href         = url;
      a.download     = `attendance_${classId}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed');
    }
    setLoading(false);
  };

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      style={{
        padding:      '8px 16px',
        borderRadius: '8px',
        border:       '1px solid #E4E7EC',
        cursor:       loading ? 'not-allowed' : 'pointer',
        fontSize:     '13px',
        fontWeight:   '600',
        background:   '#ffffff',
        color:        '#059669',
        display:      'flex',
        alignItems:   'center',
        gap:          '6px',
      }}
    >
      {loading ? '⏳ Exporting…' : `📥 ${label}`}
    </button>
  );
}

// ── Send Alerts Button Component (for HOD/Admin) ──────────────────────────────
export function SendAlertsButton({ classId }) {
  const [loading,  setLoading]  = useState(false);
  const [sent,     setSent]     = useState(false);

  const handleSend = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('sams_token');
      const res   = await fetch(`${API}/export/class/${classId}/send-alerts`, {
        method:  'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) { setSent(true); setTimeout(() => setSent(false), 3000); }
      else alert(data.message || 'Failed');
    } catch (_) { alert('Network error'); }
    setLoading(false);
  };

  return (
    <button
      onClick={handleSend}
      disabled={loading || sent}
      style={{
        padding:      '8px 16px',
        borderRadius: '8px',
        border:       'none',
        cursor:       loading ? 'not-allowed' : 'pointer',
        fontSize:     '13px',
        fontWeight:   '600',
        background:   sent ? '#ECFDF5' : '#FEF3C7',
        color:        sent ? '#059669' : '#92400E',
      }}
    >
      {loading ? '📧 Sending…' : sent ? '✅ Alerts Sent!' : '📧 Send Parent Alerts'}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HOW TO USE IN YOUR DASHBOARDS:
//
// In ProfessorDashboard — Class Detail Tab, next to active session:
//   <CloseSessionButton sessionId={activeSession._id} onClosed={refreshData} />
//   <ExportCSVButton classId={selectedClass._id} />
//
// In HodDashboard / AdminDashboard — Class cards:
//   <ExportCSVButton classId={cls._id} label="Download Report" />
//   <SendAlertsButton classId={cls._id} />
//
// ─────────────────────────────────────────────────────────────────────────────