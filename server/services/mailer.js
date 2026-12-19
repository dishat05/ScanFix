import nodemailer from 'nodemailer';
import {
  SMTP_FROM,
  SMTP_HOST,
  SMTP_PASS,
  SMTP_PORT,
  SMTP_USER,
} from '../config.js';

export function getEmailOtpInfo() {
  if (SMTP_USER && SMTP_PASS) {
    const isGmail = !SMTP_HOST || SMTP_HOST.includes('gmail') || SMTP_USER.endsWith('@gmail.com');
    return {
      configured: true,
      provider: isGmail ? 'Gmail SMTP' : `SMTP (${SMTP_HOST})`,
    };
  }
  return {
    configured: false,
    provider: 'Demo Mode (Set SMTP_USER & SMTP_PASS in .env)',
  };
}

let cachedTransporter = null;
let cachedKey = '';

function getTransporter() {
  const key = `${SMTP_HOST}|${SMTP_PORT}|${SMTP_USER}|${SMTP_PASS}`;
  if (cachedTransporter && cachedKey === key) return cachedTransporter;

  const useGmail = !SMTP_HOST && SMTP_USER.endsWith('@gmail.com');
  cachedTransporter = nodemailer.createTransport(
    useGmail
      ? {
          service: 'gmail',
          auth: {
            user: SMTP_USER,
            pass: SMTP_PASS.replace(/\s+/g, ''), // Strip spaces from 16-char Gmail App Password
          },
        }
      : {
          host: SMTP_HOST || 'smtp.gmail.com',
          port: SMTP_PORT,
          secure: SMTP_PORT === 465,
          auth: {
            user: SMTP_USER,
            pass: SMTP_PASS.replace(/\s+/g, ''),
          },
        }
  );
  cachedKey = key;
  return cachedTransporter;
}

/**
 * Sends a 6-digit OTP email via configured SMTP (Gmail App Password or custom SMTP).
 * Falls back to local console demo mode ONLY when SMTP_USER / SMTP_PASS are empty.
 */
export async function sendOtpEmail(toEmail, otp) {
  if (!SMTP_USER || !SMTP_PASS) {
    console.log(`[ScanFix Email OTP - Demo Mode] To: ${toEmail} | OTP: ${otp} (valid 5 min)`);
    return { deliveryMode: 'demo', provider: 'Local Demo Mode' };
  }

  const transporter = getTransporter();
  const fromAddress = SMTP_FROM || `ScanFix Campus <${SMTP_USER}>`;

  try {
    await transporter.sendMail({
      from: fromAddress,
      to: toEmail,
      subject: `${otp} is your ScanFix login OTP`,
      text: `Your ScanFix login OTP is ${otp}. It is valid for 5 minutes. Do not share this code with anyone.`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;background:#0b1c40;color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #1e3a6e;">
          <div style="padding:24px 28px;border-bottom:1px solid rgba(147,197,253,0.18);">
            <h2 style="margin:0;font-size:20px;color:#ffffff;">ScanFix</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#bfdbfe;">Dr. Bmn College Of Home Science</p>
          </div>
          <div style="padding:28px;">
            <p style="margin:0 0 14px;font-size:14px;color:#dbeafe;">Use this one-time password (OTP) to sign in and track your complaints live:</p>
            <div style="background:#07132c;border:1px solid #38bdf8;border-radius:12px;padding:18px;text-align:center;margin:18px 0;">
              <span style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#67e8f9;">${otp}</span>
            </div>
            <p style="margin:0;font-size:12px;color:#93c5fd;">This code expires in <strong>5 minutes</strong>. If you didn&rsquo;t request this, you can safely ignore this email.</p>
          </div>
        </div>
      `,
    });

    return {
      deliveryMode: 'email',
      provider: getEmailOtpInfo().provider,
    };
  } catch (err) {
    const mailErr = new Error(
      `Email OTP delivery failed (${err.message}). Check SMTP_USER and your Gmail App Password in .env.`
    );
    mailErr.status = 502;
    throw mailErr;
  }
}
