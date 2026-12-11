export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));

const palettes = {
  KR:{accent:'#E5AD18',deep:'#252B36',soft:'#FFF8E5',mark:'circle'},
  JP:{accent:'#C6283D',deep:'#33343A',soft:'#FFF4F5',mark:'square'},
  TH:{accent:'#139B75',deep:'#075B49',soft:'#EFFAF6',mark:'round'},
  US:{accent:'#1769AA',deep:'#0B2D54',soft:'#F2F7FC',mark:'shield'},
  EU:{accent:'#2637C9',deep:'#161B2A',soft:'#F1F3FF',mark:'orbit'},
  MX:{accent:'#0879C9',deep:'#0754A1',soft:'#EFF8FF',mark:'diamond'},
  GB:{accent:'#D51F35',deep:'#4A1820',soft:'#FFF5F6',mark:'crest'}
};

const dashboard = 'https://bank-95d5.netlify.app/';
function regionalMark(theme) {
  const shape = theme.mark === 'circle'
    ? '<circle cx="24" cy="24" r="20" fill="'+theme.accent+'"/><path d="M14 25h20M24 14v20" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    : theme.mark === 'square'
    ? '<rect x="5" y="5" width="38" height="38" rx="7" fill="'+theme.accent+'"/><path d="M14 14l20 20m0-20L14 34" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    : theme.mark === 'round'
    ? '<circle cx="24" cy="24" r="20" fill="'+theme.accent+'"/><path d="M13 25h22" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="24" r="6" fill="#fff"/>'
    : theme.mark === 'orbit'
    ? '<circle cx="24" cy="24" r="7" fill="'+theme.accent+'"/><ellipse cx="24" cy="24" rx="21" ry="10" fill="none" stroke="'+theme.accent+'" stroke-width="4" transform="rotate(-35 24 24)"/>'
    : theme.mark === 'diamond'
    ? '<path d="M24 3L45 24 24 45 3 24Z" fill="'+theme.accent+'"/><path d="M15 24h18M24 15v18" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    : theme.mark === 'crest'
    ? '<path d="M24 3L43 10v14c0 11-8 17-19 21C13 41 5 35 5 24V10Z" fill="'+theme.accent+'"/><path d="M14 24h20M24 14v20" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    : '<path d="M24 3L45 24 24 45 3 24Z" fill="'+theme.accent+'"/>';
  return '<svg width="42" height="42" viewBox="0 0 48 48" role="img" aria-label="BANK regional mark">'+shape+'</svg>';
}

export async function sendBankEmail(env, {to, subject, heading, paragraphs = [], actionUrl, actionLabel, region = 'US'}) {
  if (!env.EMAIL_USERNAME || !env.EMAIL_PASSWORD) throw new Error('BANK email delivery is not configured: EMAIL_USERNAME or EMAIL_PASSWORD is missing in Netlify environment variables.');
  const imported = await import('nodemailer');
  const nodemailer = imported.default || imported;
  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: env.EMAIL_USERNAME, pass: env.EMAIL_PASSWORD }
  });
  const theme = palettes[String(region).toUpperCase()] || palettes.US;
  const body = paragraphs.map(p => '<p style="font-size:15px;line-height:1.7;margin:14px 0;color:#344256">' + escapeHtml(p) + '</p>').join('');
  const destination = actionUrl || dashboard;
  const buttonText = actionLabel || 'Go back to BANK dashboard';
  const action = '<p style="margin:28px 0 18px"><a href="' + escapeHtml(destination) + '" style="display:inline-block;background:' + theme.accent + ';color:#fff;padding:14px 22px;border-radius:9px;text-decoration:none;font-weight:700;font-size:14px">' + escapeHtml(buttonText) + '</a></p>';
  const html = '<!doctype html><html><body style="margin:0;padding:0;background:'+theme.soft+';font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:'+theme.soft+';padding:28px 12px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #e4e9f0;border-radius:16px;overflow:hidden"><tr><td style="background:'+theme.deep+';padding:22px 26px"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="vertical-align:middle;padding-right:12px">'+regionalMark(theme)+'</td><td style="vertical-align:middle"><div style="font-size:24px;font-weight:800;letter-spacing:2px;color:#fff">BANK</div><div style="font-size:11px;letter-spacing:1.4px;color:#d8e1ee;margin-top:4px">ACCOUNT SERVICES</div></td><td style="vertical-align:top;padding-left:12px"><span style="font-size:9px;letter-spacing:.8px;color:#fff;opacity:.8">FAST</span></td></tr></table></td></tr><tr><td style="height:5px;background:'+theme.accent+';font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:32px 30px 26px"><h1 style="font-size:23px;line-height:1.3;color:'+theme.deep+';margin:0 0 20px">'+escapeHtml(heading)+'</h1>'+body+action+'<div style="border-top:1px solid #e8edf3;margin-top:28px;padding-top:18px;color:#718096;font-size:12px;line-height:1.6">BANK is an independent account-record practice service. Account credits update the displayed account record; no real funds are held or transferred.</div></td></tr><tr><td style="background:#f7f9fc;padding:16px 26px;color:#7a8798;font-size:11px;line-height:1.5">This is an automated BANK account message. Please do not reply directly to this email.</td></tr></table></td></tr></table></body></html>';
  await transport.verify();
  return transport.sendMail({from:'BANK <' + env.EMAIL_USERNAME + '>',to,subject,html});
}
