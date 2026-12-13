const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const palettes={
  KR:{accent:'#FFBC00',deep:'#252B36',soft:'#FFF8E5',glow:'#FFF0C2'},
  JP:{accent:'#E60000',deep:'#33343A',soft:'#FFF4F5',glow:'#FCE1E5'},
  TH:{accent:'#00A950',deep:'#075B49',soft:'#EFFAF6',glow:'#D7F4E9'},
  US:{accent:'#005EB8',deep:'#0B2D54',soft:'#F2F7FC',glow:'#DCEBFA'},
  EU:{accent:'#161618',deep:'#161618',soft:'#F1F3FF',glow:'#E1E5FF'},
  MX:{accent:'#001391',deep:'#07105C',soft:'#F0F3FF',glow:'#DDE4FF'},
  GB:{accent:'#DB0011',deep:'#4A1820',soft:'#FFF5F6',glow:'#FADDE1'}
};
const copy={
  US:{preheader:'A FAST account update is ready.',label:'FAST ACCOUNT UPDATE',button:'Open FAST account',disclosure,footer:'FAST'},
  EU:{preheader:'A FAST account update is ready.',label:'FAST ACCOUNT UPDATE',button:'Open FAST account',disclosure,footer:'FAST'},
  GB:{preheader:'A FAST account update is ready.',label:'FAST ACCOUNT UPDATE',button:'Open FAST account',disclosure,footer:'FAST'},
  KR:{preheader:'FAST 계정 업데이트가 도착했습니다.',label:'FAST 계정 업데이트',button:'FAST 계정 열기',disclosure,footer:'FAST'},
  JP:{preheader:'FASTアカウントの更新があります。',label:'FASTアカウント更新',button:'FASTアカウントを開く',disclosure,footer:'FAST'},
  TH:{preheader:'มีการอัปเดตบัญชี FAST',label:'อัปเดตบัญชี FAST',button:'เปิดบัญชี FAST',disclosure,footer:'FAST'},
  MX:{preheader:'Hay una actualización de tu cuenta FAST.',label:'ACTUALIZACIÓN DE CUENTA FAST',button:'Abrir cuenta FAST',disclosure,footer:'FAST'}
};
const regionNames={US:'UNITED STATES',KR:'SOUTH KOREA',JP:'JAPAN',TH:'THAILAND',EU:'EUROPEAN UNION',MX:'MEXICO',GB:'UNITED KINGDOM'};
const disclosure='FAST is an independent internal account service, not a bank and not affiliated with or endorsed by any external bank. Transfers are recorded within FAST only and are not settled through external bank networks. Never enter external bank passwords, PINs, one-time codes, or card security codes.';
const dashboard='https://bank-m261.netlify.app/';
export async function sendBankEmail(env,{to,subject,heading,paragraphs=[],actionUrl,actionLabel,region='US'}){
  const recipient=String(to??'').trim();
  if(!recipient)throw new Error('A recipient email address is required.');
  if(!env.EMAIL_USERNAME||!env.EMAIL_PASSWORD)throw new Error('Email is not configured in Netlify. Add EMAIL_USERNAME and EMAIL_PASSWORD to the site environment variables.');
  const imported=await import('nodemailer');
  const nodemailer=imported.default||imported;
  const auth={user:env.EMAIL_USERNAME,pass:env.EMAIL_PASSWORD};
  const smtp=env.EMAIL_HOST
    ?{host:env.EMAIL_HOST,port:Number(env.EMAIL_PORT||587),secure:String(env.EMAIL_SECURE||'false').toLowerCase()==='true',auth}
    :{service:env.EMAIL_SERVICE||'gmail',auth};
  const transport=nodemailer.createTransport({...smtp,connectionTimeout:15000,greetingTimeout:15000,socketTimeout:20000});
  const code=String(region).toUpperCase(),theme=palettes[code]||palettes.US,words=copy[code]||copy.US,regionName=regionNames[code]||'INTERNATIONAL';
  const safeParagraphs=paragraphs.map(p=>'<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:#344256">'+escapeHtml(p)+'</p>').join('');
  const destination=actionUrl||dashboard,button=actionLabel||words.button;
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:'+theme.soft+';font-family:Arial,Helvetica,sans-serif;color:#26364a"><div style="display:none;max-height:0;overflow:hidden;opacity:0">'+escapeHtml(words.preheader)+'</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f7;background-image:linear-gradient(135deg,#eef2f7 0%,#e7edf5 100%);padding:38px 12px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fff;border:1px solid #dce4ee;border-radius:20px;overflow:hidden;box-shadow:0 18px 48px rgba(20,38,62,.12)"><tr><td style="background:'+theme.deep+';padding:28px 30px"><div style="font-size:26px;font-weight:900;letter-spacing:4px;color:#fff">FAST</div><div style="font-size:11px;font-weight:700;letter-spacing:.4px;color:#dce8f7;margin-top:5px">ACCOUNT SERVICES</div><div style="font-size:11px;font-weight:700;letter-spacing:.8px;color:#fff;margin-top:16px">'+regionName+' · INTERNAL FAST ACCOUNT SERVICE</div></td></tr><tr><td style="height:5px;background:'+theme.accent+';font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:36px 34px 32px;background-color:#fff;background-image:none"><div style="display:inline-block;padding:7px 11px;border-radius:30px;background:'+theme.glow+';color:'+theme.deep+';font-size:10px;font-weight:700;letter-spacing:1px;margin-bottom:18px">'+escapeHtml(words.label)+'</div><h1 style="font-size:24px;line-height:1.3;color:'+theme.deep+';margin:0 0 22px">'+escapeHtml(heading)+'</h1>'+safeParagraphs+'<p style="margin:28px 0 20px"><a href="'+escapeHtml(destination)+'" style="display:inline-block;background:'+theme.accent+';color:#fff;padding:14px 23px;border-radius:9px;text-decoration:none;font-weight:700;font-size:14px">'+escapeHtml(button)+'</a></p><div style="border-top:1px solid #e8edf3;margin-top:28px;padding-top:18px;color:#718096;font-size:12px;line-height:1.65">'+escapeHtml(words.disclosure)+'</div></td></tr><tr><td style="background:#f4f6f9;border-top:1px solid #e7ebf0;padding:20px 28px;color:#697789;font-size:11px;line-height:1.7">'+escapeHtml(words.footer)+'</td></tr></table><div style="max-width:620px;padding:14px 10px;color:#8995a5;font-size:10px;text-align:center">FAST account services</div></td></tr></table></body></html>';
  const textBody=[heading,...paragraphs,button+': '+destination,words.disclosure,words.footer].join('\n\n');
  try{
    await transport.verify();
    const result=await transport.sendMail({from:'FAST Account Services <'+env.EMAIL_USERNAME+'>',to:recipient,subject,html,text:textBody});
    if(!result.accepted?.length)throw new Error('The email provider did not accept the recipient address.');
    return {messageId:result.messageId,accepted:result.accepted.length,rejected:result.rejected?.length||0};
  }catch(error){
    const code=error?.code?' ['+error.code+']':'';
    throw new Error((error?.message||'SMTP delivery failed.')+code);
  }finally{
    transport.close();
  }
}
