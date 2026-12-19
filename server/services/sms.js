import {
  FAST2SMS_API_KEY,
  FAST2SMS_ROUTE,
  SMS_WEBHOOK_URL,
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_FROM_NUMBER,
} from '../config.js';

export function getSmsGatewayInfo() {
  if (FAST2SMS_API_KEY) {
    return { configured: true, provider: 'Fast2SMS' };
  }
  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM_NUMBER) {
    return { configured: true, provider: 'Twilio' };
  }
  if (SMS_WEBHOOK_URL) {
    return { configured: true, provider: 'Custom SMS Webhook' };
  }
  return { configured: false, provider: 'Demo Mode (No SMS Gateway Configured)' };
}

/**
 * Dispatches an SMS OTP through whichever gateway is configured in .env:
 *  1. Fast2SMS (FAST2SMS_API_KEY) — popular in India
 *  2. Twilio (TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM_NUMBER)
 *  3. Custom HTTP Webhook (SMS_WEBHOOK_URL)
 * Falls back to local console demo OTP ONLY when no gateway is configured.
 */
export async function sendOtpSms(phone10, otp) {
  const message = `Your ScanFix login OTP is ${otp}. Valid for 5 minutes. Do not share it with anyone.`;

  // 1. Fast2SMS
  if (FAST2SMS_API_KEY) {
    const payload =
      FAST2SMS_ROUTE === 'q'
        ? { route: 'q', message, numbers: phone10 }
        : { route: 'otp', variables_values: otp, numbers: phone10 };

    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: FAST2SMS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.return === false) {
      const detail =
        (Array.isArray(data.message) ? data.message.join(', ') : data.message) ||
        `HTTP ${res.status}`;
      const err = new Error(`Fast2SMS delivery failed: ${detail}`);
      err.status = 502;
      throw err;
    }

    return { deliveryMode: 'sms', provider: 'Fast2SMS' };
  }

  // 2. Twilio
  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM_NUMBER) {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
      TWILIO_ACCOUNT_SID
    )}/Messages.json`;
    const authHeader = Buffer.from(
      `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`
    ).toString('base64');

    const body = new URLSearchParams({
      From: TWILIO_FROM_NUMBER,
      To: `+91${phone10}`,
      Body: message,
    });

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(
        `Twilio delivery failed: ${data.message || `HTTP ${res.status}`}`
      );
      err.status = 502;
      throw err;
    }

    return { deliveryMode: 'sms', provider: 'Twilio' };
  }

  // 3. Custom SMS Webhook
  if (SMS_WEBHOOK_URL) {
    const res = await fetch(SMS_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: `+91${phone10}`,
        phone10,
        otp,
        message,
      }),
    });

    if (!res.ok) {
      const err = new Error(`SMS webhook delivery failed (HTTP ${res.status}).`);
      err.status = 502;
      throw err;
    }

    return { deliveryMode: 'sms', provider: 'Custom SMS Webhook' };
  }

  // 4. Local demo fallback (only when NO SMS provider credentials exist in .env)
  console.log(`[ScanFix OTP - Demo Mode] Mobile: +91-${phone10} | OTP: ${otp} (valid 5 min)`);
  return { deliveryMode: 'demo', provider: 'Local Demo Mode' };
}
