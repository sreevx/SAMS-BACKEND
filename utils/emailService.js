const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // Gmail App Password
  },
});

/**
 * Send low attendance alert to parent and student
 */
const sendAttendanceAlert = async ({ studentName, parentEmail, studentEmail, subject, percentage, present, total }) => {
  const isLow      = percentage < 60;
  const statusText = isLow ? 'CRITICAL' : 'LOW';
  const color      = isLow ? '#DC2626' : '#F59E0B';

  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #E4E7EC;">
      
      <div style="background: ${color}; padding: 24px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 22px;">⚠️ Attendance Alert</h1>
        <p style="color: rgba(255,255,255,0.85); margin: 6px 0 0; font-size: 14px;">SAMS — Smart Attendance Management System</p>
      </div>

      <div style="padding: 28px;">
        <p style="color: #0D1117; font-size: 16px; margin: 0 0 20px;">Dear Parent/Guardian,</p>
        
        <p style="color: #5C6B7A; font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
          This is an automated alert regarding <strong>${studentName}</strong>'s attendance in <strong>${subject}</strong>. 
          Their current attendance has dropped to a <strong style="color: ${color};">${statusText}</strong> level.
        </p>

        <div style="background: #F7F8FA; border-radius: 10px; padding: 20px; margin: 0 0 20px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="color: #5C6B7A; font-size: 13px; padding: 6px 0;">Student</td>
              <td style="color: #0D1117; font-size: 13px; font-weight: 600; text-align: right;">${studentName}</td>
            </tr>
            <tr>
              <td style="color: #5C6B7A; font-size: 13px; padding: 6px 0;">Subject</td>
              <td style="color: #0D1117; font-size: 13px; font-weight: 600; text-align: right;">${subject}</td>
            </tr>
            <tr>
              <td style="color: #5C6B7A; font-size: 13px; padding: 6px 0;">Classes Attended</td>
              <td style="color: #0D1117; font-size: 13px; font-weight: 600; text-align: right;">${present} / ${total}</td>
            </tr>
            <tr>
              <td style="color: #5C6B7A; font-size: 13px; padding: 6px 0;">Attendance %</td>
              <td style="color: ${color}; font-size: 18px; font-weight: 800; text-align: right;">${percentage.toFixed(1)}%</td>
            </tr>
          </table>
        </div>

        <div style="background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 14px; border-radius: 0 8px 8px 0; margin: 0 0 20px;">
          <p style="margin: 0; font-size: 13px; color: #92400E;">
            <strong>Note:</strong> A minimum of 75% attendance is required. Please ensure your ward attends classes regularly to avoid academic consequences.
          </p>
        </div>

        <p style="color: #9AAAB8; font-size: 12px; margin: 0;">
          This is an automated message from SAMS. Please contact the college administration if you have any concerns.
        </p>
      </div>
    </div>
  `;

  const recipients = [parentEmail, studentEmail].filter(Boolean).join(', ');

  await transporter.sendMail({
    from:    `"SAMS Attendance" <${process.env.EMAIL_USER}>`,
    to:      recipients,
    subject: `[SAMS] ${statusText} Attendance Alert — ${studentName} (${subject})`,
    html,
  });
};

/**
 * Check all students in a class and send alerts if below threshold
 */
const checkAndSendAlerts = async (classId) => {
  try {
    const Attendance = require('../models/Attendance');
    const Class      = require('../models/Class');
    const User       = require('../models/User');

    const cls = await Class.findById(classId);
    if (!cls) return;

    for (const studentId of cls.students) {
      const student = await User.findById(studentId);
      if (!student || !student.parentEmail) continue;

      const records   = await Attendance.find({ classId, studentId });
      const total     = records.length;
      const present   = records.filter(r => r.status === 'present').length;
      const percentage = total > 0 ? (present / total * 100) : 0;

      // Send alert if below 75%
      if (total >= 5 && percentage < 75) {
        await sendAttendanceAlert({
          studentName:  student.name,
          parentEmail:  student.parentEmail,
          studentEmail: student.email,
          subject:      cls.subject,
          percentage,
          present,
          total,
        }).catch(err => console.error(`Email failed for ${student.email}:`, err.message));
      }
    }
  } catch (err) {
    console.error('Alert check failed:', err.message);
  }
};

module.exports = { sendAttendanceAlert, checkAndSendAlerts };