export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));

const palettes = {
  KR:{accent:'#FFBC00',deep:'#252B36',soft:'#FFF8E5'},
  JP:{accent:'#C6283D',deep:'#33343A',soft:'#FFF4F5'},
  TH:{accent:'#139B75',deep:'#075B49',soft:'#EFFAF6'},
  US:{accent:'#1769AA',deep:'#0B2D54',soft:'#F2F7FC'},
  EU:{accent:'#1326FD',deep:'#161618',soft:'#F1F3FF'},
  MX:{accent:'#0879C9',deep:'#0754A1',soft:'#EFF8FF'},
  GB:{accent:'#D51F35',deep:'#4A1820',soft:'#FFF5F6'}
};

export async function sendBankEmail(env, {to, subject, heading, paragraphs = [], actionUrl, actionLabel, region = 'US'}) {
  if (!env.EMAIL_USERNAME || !env.EMAIL_PASSWORD) throw new Error('BANK email delivery is not configured.');
  const imported = await import('nodemailer');
  const nodemailer = imported.default || imported;
  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: env.EMAIL_USERNAME, pass: env.EMAIL_PASSWORD }
  });
  const theme = palettes[String(region).toUpperCase()] || palettes.US;
  const body = paragraphs.map(p => '<p style="line-height:1.65;margin:14px 0">' + escapeHtml(p) + '</p>').join('');
  const action = actionUrl ? '<p style="margin:24px 0"><a href="' + escapeHtml(actionUrl) + '" style="display:inline-block;background:' + theme.accent + ';color:#fff;padding:13px 20px;border-radius:8px;text-decoration:none;font-weight:bold">' + escapeHtml(actionLabel || 'Continue') + '</a></p>' : '';
  const html = '<div style="font-family:Arial,sans-serif;background:' + theme.soft + ';padding:28px"><div style="max-width:580px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e5e9ef"><div style="background:' + theme.deep + ';color:#fff;padding:24px 28px;display:flex;align-items:center"><span style="font-size:25px;font-weight:900;letter-spacing:3px">BANK</span><span style="font-size:9px;line-height:1;margin-left:8px;letter-spacing:.5px;opacity:.72">FAST</span></div><div style="height:5px;background:' + theme.accent + '"></div><div style="padding:28px;color:#17243a"><h2 style="margin:0 0 18px;color:' + theme.deep + '">' + escapeHtml(heading) + '</h2>' + body + action + '<p style="font-size:12px;line-height:1.5;color:#718096;margin-top:28px">BANK is an independent practice account-record application. No real funds are held or transferred.</p></div></div></div>';
  return transport.sendMail({from:'BANK <' + env.EMAIL_USERNAME + '>',to,subject,html});
}
