export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));

export async function sendBankEmail(env, {to, subject, heading, paragraphs = [], actionUrl, actionLabel}) {
  if (!env.EMAIL_USERNAME || !env.EMAIL_PASSWORD) throw new Error('BANK email delivery is not configured.');
  const imported = await import('nodemailer');
  const nodemailer = imported.default || imported;
  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: env.EMAIL_USERNAME, pass: env.EMAIL_PASSWORD }
  });
  const body = paragraphs.map(p => '<p style="line-height:1.6;margin:14px 0">' + escapeHtml(p) + '</p>').join('');
  const action = actionUrl ? '<p style="margin:24px 0"><a href="' + escapeHtml(actionUrl) + '" style="display:inline-block;background:#145da0;color:#fff;padding:13px 20px;border-radius:8px;text-decoration:none;font-weight:bold">' + escapeHtml(actionLabel || 'Continue') + '</a></p>' : '';
  const html = '<div style="font-family:Arial,sans-serif;background:#f3f6fb;padding:28px"><div style="max-width:580px;margin:auto;background:#fff;border-radius:16px;overflow:hidden"><div style="background:#102b55;color:#fff;padding:24px;font-size:25px;font-weight:900;letter-spacing:3px">BANK</div><div style="padding:28px;color:#17243a"><h2 style="margin:0 0 18px">' + escapeHtml(heading) + '</h2>' + body + action + '<p style="font-size:12px;color:#718096;margin-top:28px">BANK is an independent account-record application. No real funds are held or transferred.</p></div></div></div>';
  return transport.sendMail({from:'BANK <' + env.EMAIL_USERNAME + '>',to,subject,html});
}
