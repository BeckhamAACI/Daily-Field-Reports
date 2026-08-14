// Sends a plain-text notification email to every address in ADMIN_EMAILS,
// using Resend's HTTP API (https://resend.com). If RESEND_API_KEY isn't set,
// this quietly does nothing — the approval system still works via the
// in-app /admin page, there just won't be an email nudge.

export async function notifyAdminsOfSignup(email, appUrl) {
  const apiKey = process.env.RESEND_API_KEY;
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  if (!apiKey || adminEmails.length === 0) {
    console.log('[notify] Skipping admin email — RESEND_API_KEY or ADMIN_EMAILS not set.');
    return { sent: false, reason: 'not configured' };
  }

  const from = process.env.ADMIN_NOTIFY_FROM || 'onboarding@resend.dev';
  const adminLink = appUrl ? `${appUrl.replace(/\/$/, '')}/admin` : '/admin';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: adminEmails,
        subject: 'New Daily Field Report sign-up needs approval',
        text: `${email} just requested an account on the Daily Field Report app.\n\nSign in and go to ${adminLink} to approve or deny.`,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error('[notify] Resend request failed:', res.status, body);
      return { sent: false, reason: 'resend error' };
    }
    return { sent: true };
  } catch (err) {
    console.error('[notify] Failed to send admin notification email:', err);
    return { sent: false, reason: 'exception' };
  }
}
