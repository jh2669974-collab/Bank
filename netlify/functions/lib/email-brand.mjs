const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

const palettes = {
  KR:{accent:'#F5A800',deep:'#252B36',soft:'#FFF8E5',glow:'#FFF0C2'},
  JP:{accent:'#D71920',deep:'#33343A',soft:'#FFF4F5',glow:'#FCE1E5'},
  TH:{accent:'#00A94F',deep:'#075B49',soft:'#EFFAF6',glow:'#D7F4E9'},
  US:{accent:'#117ACA',deep:'#0B2D54',soft:'#F2F7FC',glow:'#DCEBFA'},
  EU:{accent:'#111820',deep:'#111820',soft:'#F1F3FF',glow:'#E1E5FF'},
  MX:{accent:'#001391',deep:'#07105C',soft:'#F0F3FF',glow:'#DDE4FF'},
  GB:{accent:'#DB0011',deep:'#4A1820',soft:'#FFF5F6',glow:'#FADDE1'}
};
const dashboard='https://bank-95d5.netlify.app/';
const regionNames={KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',US:'Chase',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
const regionLogos={US:'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg',KR:'https://upload.wikimedia.org/wikipedia/commons/d/d4/KB_logo.svg',JP:'https://upload.wikimedia.org/wikipedia/commons/b/b2/Mitsubishi_UFJ_Financial_Group.svg',TH:'https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg',EU:'https://upload.wikimedia.org/wikipedia/commons/7/73/Revolut_logo.svg',MX:'https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg',GB:'https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg'};
const emailCopy={
  US:{preheader:'A FAST banking notification is ready.',label:'FAST BANKING NOTIFICATION',button:'Open FAST',disclosure:'This message was sent by FAST to confirm the activity described above. For assistance, contact FAST support.',footer:'This is an automated FAST notification. This inbox is not monitored. Please use FAST support for assistance.'},
  EU:{preheader:'A FAST banking notification is ready.',label:'FAST BANKING NOTIFICATION',button:'Open FAST',disclosure:'This message was sent by FAST to confirm the activity described above. For assistance, contact FAST support.',footer:'This is an automated FAST notification. This inbox is not monitored. Please use FAST support for assistance.'},
  GB:{preheader:'A FAST banking notification is ready.',label:'FAST BANKING NOTIFICATION',button:'Open FAST',disclosure:'This message was sent by FAST to confirm the activity described above. For assistance, contact FAST support.',footer:'This is an automated FAST notification. This inbox is not monitored. Please use FAST support for assistance.'},
  KR:{preheader:'FAST 뱅킹 알림이 도착했습니다.',label:'FAST 뱅킹 알림',button:'FAST 열기',disclosure:'이 메시지는 위에 설명된 활동을 확인하기 위해 FAST에서 발송했습니다. 도움이 필요하면 FAST 고객 지원에 문의하세요.',footer:'자동 발송된 FAST 알림입니다. 이 메일함은 모니터링되지 않습니다. 도움이 필요하면 FAST 고객 지원을 이용하세요.'},
  JP:{preheader:'FASTからのお知らせが届いています。',label:'FASTバンキング通知',button:'FASTを開く',disclosure:'このメッセージは、上記の取引内容を確認するためにFASTから送信されました。サポートが必要な場合はFASTサポートにお問い合わせください。',footer:'これはFASTからの自動通知です。このメールボックスは監視されていません。サポートについてはFASTサポートをご利用ください。'},
  TH:{preheader:'คุณมีการแจ้งเตือนจาก FAST',label:'การแจ้งเตือน FAST',button:'เปิด FAST',disclosure:'FAST ส่งข้อความนี้เพื่อยืนยันกิจกรรมที่อธิบายไว้ข้างต้น หากต้องการความช่วยเหลือ โปรดติดต่อฝ่ายสนับสนุน FAST',footer:'นี่คือการแจ้งเตือนอัตโนมัติจาก FAST กล่องจดหมายนี้ไม่มีผู้ดูแล โปรดติดต่อฝ่ายสนับสนุน FAST หากต้องการความช่วยเหลือ'},
  MX:{preheader:'Tienes una notificación bancaria de FAST.',label:'NOTIFICACIÓN BANCARIA FAST',button:'Abrir FAST',disclosure:'FAST envió este mensaje para confirmar la actividad descrita anteriormente. Si necesitas ayuda, comunícate con el soporte de FAST.',footer:'Esta es una notificación automática de FAST. Este buzón no está supervisado. Para obtener ayuda, utiliza el soporte de FAST.'}
};
const logo='<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#ffffff" fill-opacity=".14"/><path d="M8 10h12v28H8zM20 10h20v10H20zM20 28h20v10H20z" fill="#fff"/><path d="M14 16h20M14 32h20" stroke="#17365f" stroke-width="3" stroke-linecap="round"/></svg>';

export async function sendBankEmail(env,{to,subject,heading,paragraphs=[],actionUrl,actionLabel,region='US'}){
  if(!env.EMAIL_USERNAME||!env.EMAIL_PASSWORD)throw new Error('Email is not configured. Add EMAIL_USERNAME and EMAIL_PASSWORD to the Netlify environment settings.');
  const imported=await import('nodemailer');
  const nodemailer=imported.default||imported;
  const transport=nodemailer.createTransport({service:'gmail',auth:{user:env.EMAIL_USERNAME,pass:env.EMAIL_PASSWORD}});
  const code=String(region).toUpperCase();
  const theme=palettes[code]||palettes.US;
  const regionalName=regionNames[code]||'BANK ACCOUNT SERVICES';
  const regionalLogo=regionLogos[code]||'';
  const copy=emailCopy[code]||emailCopy.US;
  const safeParagraphs=paragraphs.map(p=>'<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:#344256">'+escapeHtml(p)+'</p>').join('');
  const destination=actionUrl||dashboard;
  const button=actionLabel||copy.button;
  const disclosure=copy.disclosure.replaceAll('{bank}',regionalName);
  const footer=copy.footer;
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:'+theme.soft+';font-family:Arial,Helvetica,sans-serif;color:#26364a"><div style="display:none;max-height:0;overflow:hidden;opacity:0">'+escapeHtml(copy.preheader)+'</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:'+theme.soft+';padding:34px 12px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fff;border:1px solid #e4e9f0;border-radius:18px;overflow:hidden"><tr><td style="background:'+theme.deep+';padding:24px 28px"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="vertical-align:middle;padding-right:14px"><img src="'+regionalLogo+'" width="52" height="52" alt="'+regionalName+' logo" style="display:block;width:52px;height:52px;object-fit:contain;background:#fff;border-radius:10px;padding:5px"></td><td style="vertical-align:middle"><div style="font-size:25px;font-weight:800;letter-spacing:2px;color:#fff">FAST</div><div style="font-size:11px;font-weight:700;letter-spacing:.35px;color:#fff;margin-top:5px">Regional bank option: '+regionalName+'</div></td><td style="vertical-align:top;padding-left:22px"><span style="font-size:9px;letter-spacing:1px;color:#fff;opacity:.8">FAST</span></td></tr></table></td></tr><tr><td style="height:5px;background:'+theme.accent+';font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:34px 32px 30px"><div style="display:inline-block;padding:7px 11px;border-radius:30px;background:'+theme.glow+';color:'+theme.deep+';font-size:10px;font-weight:700;letter-spacing:1px;margin-bottom:18px">'+escapeHtml(copy.label)+'</div><h1 style="font-size:24px;line-height:1.3;color:'+theme.deep+';margin:0 0 22px">'+escapeHtml(heading)+'</h1>'+safeParagraphs+'<p style="margin:28px 0 20px"><a href="'+escapeHtml(destination)+'" style="display:inline-block;background:'+theme.accent+';color:#fff;padding:14px 23px;border-radius:9px;text-decoration:none;font-weight:700;font-size:14px">'+escapeHtml(button)+'</a></p><div style="border-top:1px solid #e8edf3;margin-top:28px;padding-top:18px;color:#718096;font-size:12px;line-height:1.65">'+escapeHtml(disclosure)+'</div></td></tr><tr><td style="background:#f7f9fc;padding:17px 28px;color:#7a8798;font-size:11px;line-height:1.6">'+escapeHtml(footer)+'</td></tr></table><div style="max-width:620px;padding:14px 10px;color:#8995a5;font-size:10px;text-align:center">© FAST · Banking notifications</div></td></tr></table></body></html>';
  const textBody=[heading,...paragraphs,copy.button+': '+destination,disclosure,footer].join('\n\n');
  await transport.verify();
  return transport.sendMail({from:'FAST Account Records <'+env.EMAIL_USERNAME+'>',to,subject,html,text:textBody});
}
