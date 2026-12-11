const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

const palettes = {
  KR:{accent:'#E5AD18',deep:'#252B36',soft:'#FFF8E5',glow:'#FFF0C2'},
  JP:{accent:'#C6283D',deep:'#33343A',soft:'#FFF4F5',glow:'#FCE1E5'},
  TH:{accent:'#139B75',deep:'#075B49',soft:'#EFFAF6',glow:'#D7F4E9'},
  US:{accent:'#1769AA',deep:'#0B2D54',soft:'#F2F7FC',glow:'#DCEBFA'},
  EU:{accent:'#2637C9',deep:'#161B2A',soft:'#F1F3FF',glow:'#E1E5FF'},
  MX:{accent:'#0879C9',deep:'#0754A1',soft:'#EFF8FF',glow:'#D9EEFF'},
  GB:{accent:'#D51F35',deep:'#4A1820',soft:'#FFF5F6',glow:'#FADDE1'}
};
const dashboard='https://bank-95d5.netlify.app/';
const regionNames={KR:'SOUTH KOREA',JP:'JAPAN',TH:'THAILAND',US:'UNITED STATES',EU:'EUROPE',MX:'MEXICO',GB:'UNITED KINGDOM'};
const logo='<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#ffffff" fill-opacity=".14"/><path d="M8 10h12v28H8zM20 10h20v10H20zM20 28h20v10H20z" fill="#fff"/><path d="M14 16h20M14 32h20" stroke="#17365f" stroke-width="3" stroke-linecap="round"/></svg>';

export async function sendBankEmail(env,{to,subject,heading,paragraphs=[],actionUrl,actionLabel,region='US'}){
  if(!env.EMAIL_USERNAME||!env.EMAIL_PASSWORD)throw new Error('Email is not configured. Add EMAIL_USERNAME and EMAIL_PASSWORD to the Netlify environment settings.');
  const imported=await import('nodemailer');
  const nodemailer=imported.default||imported;
  const transport=nodemailer.createTransport({service:'gmail',auth:{user:env.EMAIL_USERNAME,pass:env.EMAIL_PASSWORD}});
  const code=String(region).toUpperCase();
  const theme=palettes[code]||palettes.US;
  const regionalName=regionNames[code]||'ACCOUNT SERVICES';
  const safeParagraphs=paragraphs.map(p=>'<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:#344256">'+escapeHtml(p)+'</p>').join('');
  const destination=actionUrl||dashboard;
  const button=actionLabel||'Open my BANK dashboard';
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:'+theme.soft+';font-family:Arial,Helvetica,sans-serif;color:#26364a"><div style="display:none;max-height:0;overflow:hidden;opacity:0">A personal BANK account message is ready for you.</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:'+theme.soft+';padding:34px 12px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fff;border:1px solid #e4e9f0;border-radius:18px;overflow:hidden"><tr><td style="background:'+theme.deep+';padding:24px 28px"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="vertical-align:middle;padding-right:14px">'+logo+'</td><td style="vertical-align:middle"><div style="font-size:25px;font-weight:800;letter-spacing:2px;color:#fff">BANK</div><div style="font-size:10px;letter-spacing:1.8px;color:#d8e1ee;margin-top:5px">'+regionalName+'</div></td><td style="vertical-align:top;padding-left:22px"><span style="font-size:9px;letter-spacing:1px;color:#fff;opacity:.8">FAST</span></td></tr></table></td></tr><tr><td style="height:5px;background:'+theme.accent+';font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:34px 32px 30px"><div style="display:inline-block;padding:7px 11px;border-radius:30px;background:'+theme.glow+';color:'+theme.deep+';font-size:10px;font-weight:700;letter-spacing:1px;margin-bottom:18px">ACCOUNT NOTIFICATION</div><h1 style="font-size:24px;line-height:1.3;color:'+theme.deep+';margin:0 0 22px">'+escapeHtml(heading)+'</h1>'+safeParagraphs+'<p style="margin:28px 0 20px"><a href="'+escapeHtml(destination)+'" style="display:inline-block;background:'+theme.accent+';color:#fff;padding:14px 23px;border-radius:9px;text-decoration:none;font-weight:700;font-size:14px">'+escapeHtml(button)+'</a></p><div style="border-top:1px solid #e8edf3;margin-top:28px;padding-top:18px;color:#718096;font-size:12px;line-height:1.65">FAST · BANK ACCOUNT RECORD SERVICE. This email confirms an update to your BANK account record. BANK does not hold or transfer real funds.</div></td></tr><tr><td style="background:#f7f9fc;padding:17px 28px;color:#7a8798;font-size:11px;line-height:1.6">You are receiving this email because an update or service message was generated for your BANK account record. This mailbox is not monitored. For assistance, please use the contact options in your BANK account portal.</td></tr></table><div style="max-width:620px;padding:14px 10px;color:#8995a5;font-size:10px;text-align:center">© BANK · Account record notifications</div></td></tr></table></body></html>';
  const textBody=[heading,...paragraphs,'Open your BANK dashboard: '+destination,'FAST · BANK ACCOUNT RECORD SERVICE. This email confirms an update to your BANK account record. BANK does not hold or transfer real funds.'].join('\n\n');
  await transport.verify();
  return transport.sendMail({from:'BANK Account Services <'+env.EMAIL_USERNAME+'>',to,subject,html,text:textBody});
}
