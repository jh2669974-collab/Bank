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
  US:{preheader:'A FAST account update is ready.',label:'FAST ACCOUNT UPDATE',button:'Open FAST account',disclosure:'This email reports an update within the FAST internal account network. It does not confirm settlement through an external bank.',footer:'FAST'},
  EU:{preheader:'A FAST account update is ready.',label:'FAST ACCOUNT UPDATE',button:'Open FAST account',disclosure:'This email reports an update within the FAST internal account network. It does not confirm settlement through an external bank.',footer:'FAST'},
  GB:{preheader:'A FAST account update is ready.',label:'FAST ACCOUNT UPDATE',button:'Open FAST account',disclosure:'This email reports an update within the FAST internal account network. It does not confirm settlement through an external bank.',footer:'FAST'},
  KR:{preheader:'FAST 계정 업데이트가 도착했습니다.',label:'FAST 계정 업데이트',button:'FAST 계정 열기',disclosure:'이 이메일은 FAST 내부 계정 네트워크의 업데이트를 알립니다. 외부 은행을 통한 결제를 확인하는 내용은 아닙니다.',footer:'FAST'},
  JP:{preheader:'FASTアカウントの更新があります。',label:'FASTアカウント更新',button:'FASTアカウントを開く',disclosure:'このメールはFAST内部アカウントネットワーク内の更新をお知らせするものです。外部銀行での決済を確認するものではありません。',footer:'FAST'},
  TH:{preheader:'มีการอัปเดตบัญชี FAST',label:'อัปเดตบัญชี FAST',button:'เปิดบัญชี FAST',disclosure:'อีเมลนี้แจ้งการอัปเดตภายในเครือข่ายบัญชี FAST เท่านั้น ไม่ใช่การยืนยันการชำระเงินผ่านธนาคารภายนอก',footer:'FAST'},
  MX:{preheader:'Hay una actualización de tu cuenta FAST.',label:'ACTUALIZACIÓN DE CUENTA FAST',button:'Abrir cuenta FAST',disclosure:'Este correo informa de una actualización dentro de la red interna de cuentas FAST. No confirma una liquidación a través de un banco externo.',footer:'FAST'}
};
const regionalBrand={US:{name:'Chase',region:'UNITED STATES',logo:'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg'},KR:{name:'KB Kookmin Bank',region:'SOUTH KOREA',logo:'https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif'},JP:{name:'MUFG Bank',region:'JAPAN',logo:'https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif'},TH:{name:'Kasikornbank',region:'THAILAND',logo:'https://www.kasikornbank.com/SiteCollectionDocuments/about/img/logo/master-brand.png'},EU:{name:'Revolut',region:'EUROPEAN UNION',logo:'https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg'},MX:{name:'BBVA',region:'MEXICO',logo:'https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg'},GB:{name:'HSBC',region:'UNITED KINGDOM',logo:'https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg'}};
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
  const code=String(region).toUpperCase(),theme=palettes[code]||palettes.US,words=copy[code]||copy.US,brand=regionalBrand[code]||regionalBrand.US;
  const safeParagraphs=paragraphs.map(p=>'<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:#344256">'+escapeHtml(p)+'</p>').join('');
  const destination=actionUrl||dashboard,button=actionLabel||words.button;
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:'+theme.soft+';font-family:Arial,Helvetica,sans-serif;color:#26364a"><div style="display:none;max-height:0;overflow:hidden;opacity:0">'+escapeHtml(words.preheader)+'</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f7;background-image:linear-gradient(135deg,#eef2f7 0%,#e7edf5 100%);padding:38px 12px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fff;border:1px solid #dce4ee;border-radius:20px;overflow:hidden;box-shadow:0 18px 48px rgba(20,38,62,.12)"><tr><td style="background:'+theme.deep+';padding:28px 30px"><div style="font-size:26px;font-weight:900;letter-spacing:4px;color:#fff">FAST</div><div style="font-size:11px;font-weight:700;letter-spacing:.4px;color:#dce8f7;margin-top:5px">ACCOUNT SERVICES</div><table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:16px"><tr><td style="background:#fff;border-radius:8px;padding:8px 12px"><img src="'+brand.logo+'" alt="'+brand.name+'" style="display:block;max-width:150px;max-height:36px;width:auto;height:auto;border:0"></td><td style="padding-left:10px;color:#fff;font-size:10px;font-weight:700;letter-spacing:.7px">'+brand.region+'<br>'+brand.name+'</td></tr></table></td></tr><tr><td style="height:5px;background:'+theme.accent+';font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:36px 34px 32px;background:#fff"><div style="display:inline-block;padding:7px 11px;border-radius:30px;background:'+theme.glow+';color:'+theme.deep+';font-size:10px;font-weight:700;letter-spacing:1px;margin-bottom:18px">'+escapeHtml(words.label)+'</div><h1 style="font-size:24px;line-height:1.3;color:'+theme.deep+';margin:0 0 22px">'+escapeHtml(heading)+'</h1>'+safeParagraphs+'<p style="margin:28px 0 20px"><a href="'+escapeHtml(destination)+'" style="display:inline-block;background:'+theme.accent+';color:#fff;padding:14px 23px;border-radius:9px;text-decoration:none;font-weight:700;font-size:14px">'+escapeHtml(button)+'</a></p><div style="border-top:1px solid #e8edf3;margin-top:28px;padding-top:18px;color:#718096;font-size:12px;line-height:1.65">'+escapeHtml(words.disclosure)+'</div></td></tr><tr><td style="background:#f4f6f9;border-top:1px solid #e7ebf0;padding:20px 28px;color:#697789;font-size:11px;line-height:1.7">'+escapeHtml(words.footer)+'</td></tr></table><div style="max-width:620px;padding:14px 10px;color:#8995a5;font-size:10px;text-align:center">FAST account services</div></td></tr></table></body></html>';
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
