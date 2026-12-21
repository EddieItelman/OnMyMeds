// SMS sending behind one small interface, so the provider can change (Twilio today, an Israeli gateway later).
// Set SMS_PROVIDER=twilio with TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (number or alphanumeric sender ID).
// Any other value (or none) is a dry run: nothing is sent, the message is only logged.

export type SmsResult = { status: 'sent' | 'failed' | 'dry-run'; providerId?: string; error?: string };
export type SmsSender = (to: string, body: string) => Promise<SmsResult>;

export function makeSender(env: (k: string) => string | undefined): SmsSender {
  if (env('SMS_PROVIDER') === 'twilio') {
    const sid = env('TWILIO_ACCOUNT_SID');
    const token = env('TWILIO_AUTH_TOKEN');
    const from = env('TWILIO_FROM');
    if (!sid || !token || !from) throw new Error('Twilio is selected but TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM are missing');
    return async (to, body) => {
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: 'Basic ' + btoa(`${sid}:${token}`), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ To: to, From: from, Body: body }),
      });
      const json = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
      return res.ok ? { status: 'sent', providerId: json.sid } : { status: 'failed', error: json.message || String(res.status) };
    };
  }
  return async (to, body) => {
    console.log(`[dry-run SMS] to ${to.slice(0, 6)}…: ${body}`);
    return { status: 'dry-run' };
  };
}
