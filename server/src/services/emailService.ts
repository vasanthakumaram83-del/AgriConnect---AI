import { env } from '../config/env';

export interface EmailPayload {
  to?: string;
  subject: string;
  template:
    | 'welcome'
    | 'registration'
    | 'listing_created'
    | 'new_bid'
    | 'outbid'
    | 'bid_accepted'
    | 'bid_rejected'
    | 'transaction_confirmed'
    | 'payment_success'
    | 'payment_failed'
    | 'refund_update'
    | 'reward_credited'
    | 'order_confirmed';
  data: Record<string, string | number>;
}

function buildHtmlTemplate(payload: EmailPayload): string {
  const rows = Object.entries(payload.data)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px;color:#4b5563;font-weight:600;text-transform:capitalize;">${k}</td><td style="padding:6px 12px;color:#111827;">${v}</td></tr>`
    )
    .join('');

  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d1fae5;border-radius:12px;overflow:hidden;">
      <div style="background:#1B4332;color:#ffffff;padding:20px 24px;">
        <h2 style="margin:0;font-size:20px;">AgriConnect AI</h2>
        <p style="margin:4px 0 0;font-size:13px;color:#b7e4c7;">Empowering Farmers. Connecting Markets. Creating Better Prices.</p>
      </div>
      <div style="padding:24px;background:#ffffff;">
        <h3 style="margin-top:0;color:#1B4332;">${payload.subject}</h3>
        <table style="width:100%;border-collapse:collapse;background:#f9fafb;border-radius:8px;">
          ${rows}
        </table>
      </div>
      <div style="background:#f3f4f6;padding:14px 24px;font-size:12px;color:#6b7280;">
        This is an automated notification from AgriConnect AI.
      </div>
    </div>
  `;
}

export async function sendEmail(payload: EmailPayload): Promise<'sent' | 'not_configured' | 'failed'> {
  if (!payload.to || !env.emailWebhookUrl) {
    return 'not_configured';
  }

  try {
    const html = buildHtmlTemplate(payload);
    const response = await fetch(env.emailWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: payload.to,
        subject: payload.subject,
        html,
        from: env.emailFrom,
      }),
    });

    return response.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}
