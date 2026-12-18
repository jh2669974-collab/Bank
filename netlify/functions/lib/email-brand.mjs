import { bankLogos } from './bank-logos.mjs';

const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const palettes={
  KR:{accent:'#FFBC00',deep:'#252B36',soft:'#F5F7FA',glow:'#FFF0C2'},
  JP:{accent:'#E60000',deep:'#292D35',soft:'#F6F7F9',glow:'#FBE7EB'},
  TH:{accent:'#00A950',deep:'#075B49',soft:'#F2F8F5',glow:'#DDF3E8'},
  US:{accent:'#005EB8',deep:'#0B2D54',soft:'#F2F5F9',glow:'#DCEBFA'},
  EU:{accent:'#161618',deep:'#202A52',soft:'#F3F4FA',glow:'#E5E8FA'},
  MX:{accent:'#001391',deep:'#123D32',soft:'#F3F7F4',glow:'#E0F0E7'},
  GB:{accent:'#DB0011',deep:'#4A1820',soft:'#F8F3F4',glow:'#FADDE1'}
};
Object.assign(palettes,{
  NG:{accent:'#F58220',deep:'#17324D',soft:'#F5F7FA',glow:'#FFE8D2'},
  AU:{accent:'#FFCC00',deep:'#202020',soft:'#FAF8EF',glow:'#FFF3BF'},
  IN:{accent:'#00A9E0',deep:'#003A70',soft:'#F1F7FC',glow:'#D8F1FB'},
  HK:{accent:'#DB0011',deep:'#3B1A1D',soft:'#FAF4F4',glow:'#F9DDE0'},
  CN:{accent:'#C8102E',deep:'#4A1018',soft:'#FAF3F4',glow:'#F8DDE2'},
  FR:{accent:'#00965E',deep:'#00523B',soft:'#F1F8F4',glow:'#D8F0E3'},
  DE:{accent:'#0018A8',deep:'#101B45',soft:'#F3F4FA',glow:'#DFE4FA'},
  BR:{accent:'#EC7000',deep:'#003B71',soft:'#F5F7FA',glow:'#FFE6D1'},
  CA:{accent:'#0051A5',deep:'#003168',soft:'#F1F5FA',glow:'#DCE9F8'},
  SA:{accent:'#006C35',deep:'#0B3B26',soft:'#F1F7F3',glow:'#D9EDE1'},
  QA:{accent:'#6A1B9A',deep:'#2E154A',soft:'#F6F2F9',glow:'#EADCF4'},
  ZA:{accent:'#003A70',deep:'#072746',soft:'#F1F5F9',glow:'#DCE8F4'},
  ES:{accent:'#EC0000',deep:'#4A0000',soft:'#FAF2F2',glow:'#F8DADA'},
  IT:{accent:'#E2001A',deep:'#4A0B14',soft:'#FAF2F4',glow:'#F8DDE2'},
  NL:{accent:'#FF6200',deep:'#3B2600',soft:'#FAF5EF',glow:'#FFE6D1'},
  CH:{accent:'#E60000',deep:'#151515',soft:'#F6F6F6',glow:'#F8DEDE'},
  SG:{accent:'#D71920',deep:'#4A1114',soft:'#FAF3F3',glow:'#F8DDE0'},
  MY:{accent:'#F7C600',deep:'#242424',soft:'#FAF8ED',glow:'#FFF2B8'},
  ID:{accent:'#003D79',deep:'#00264B',soft:'#F1F5F9',glow:'#DCE9F7'},
  PH:{accent:'#007A3D',deep:'#003C2A',soft:'#F1F8F4',glow:'#D8F0E2'}
});
const regionNames={US:'United States',KR:'South Korea',JP:'Japan',TH:'Thailand',EU:'European Union',MX:'Mexico',GB:'United Kingdom',NG:'Nigeria',AU:'Australia',IN:'India',HK:'Hong Kong',CN:'China',FR:'France',DE:'Germany',BR:'Brazil',CA:'Canada',SA:'Saudi Arabia',QA:'Qatar',ZA:'South Africa',ES:'Spain',IT:'Italy',NL:'Netherlands',CH:'Switzerland',SG:'Singapore',MY:'Malaysia',ID:'Indonesia',PH:'Philippines'};
const bankNames={
  US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC',
  NG:'Access Bank',HK:'HSBC',DE:'Deutsche Bank',FR:'BNP Paribas',BR:'Itaú Unibanco',CA:'RBC',AU:'Commonwealth Bank',
  IN:'State Bank of India',SG:'DBS Bank',MY:'Maybank',ID:'Bank Mandiri',PH:'BDO Unibank',CN:'ICBC',SA:'Al Rajhi Bank',
  QA:'QNB',ZA:'Capitec Bank',ES:'Banco Santander',IT:'UniCredit',NL:'ING',CH:'UBS',GL:'GrønlandsBANKEN',
  LS:'Central Bank of Lesotho',CM:'Bank of Central African States (BEAC)',VU:'Reserve Bank of Vanuatu',
  TV:'National Bank of Tuvalu',MH:'Bank of the Marshall Islands',NR:'Bank of Nauru',PW:'National Development Bank of Palau',
  MT:'Central Bank of Malta',TM:'Central Bank of Turkmenistan',AW:'Centrale Bank van Aruba',CU:'Banco Metropolitano'
};
const copy={
  US:{preheader:'Your TRUST account has an update.',label:'ACCOUNT NOTIFICATION',button:'View account'},
  EU:{preheader:'Your TRUST account has an update.',label:'ACCOUNT NOTIFICATION',button:'View account'},
  GB:{preheader:'Your TRUST account has an update.',label:'ACCOUNT NOTIFICATION',button:'View account'},
  KR:{preheader:'TRUST 계정에 새로운 업데이트가 있습니다.',label:'계정 알림',button:'계정 보기'},
  JP:{preheader:'TRUSTアカウントに新しいお知らせがあります。',label:'アカウントのお知らせ',button:'アカウントを見る'},
  TH:{preheader:'บัญชี TRUST ของคุณมีการอัปเดต',label:'การแจ้งเตือนบัญชี',button:'ดูบัญชี'},
  MX:{preheader:'Tu cuenta TRUST tiene una actualización.',label:'AVISO DE CUENTA',button:'Ver cuenta'}
};
const dashboard='https://bank-1id8.netlify.app/';

async function inlineBankLogo(code,url){
  if(!url)return null;
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(9000),headers:{'User-Agent':'TRUST-Mailer/1.0'}});
    if(!response.ok)return null;
    const type=(response.headers.get('content-type')||'').split(';')[0].toLowerCase();
    if(!type.startsWith('image/'))return null;
    const bytes=Buffer.from(await response.arrayBuffer());
    if(!bytes.length||bytes.length>2_500_000)return null;
    const extension=type==='image/svg+xml'?'svg':type==='image/png'?'png':type==='image/gif'?'gif':type==='image/webp'?'webp':'jpg';
    return {filename:'bank-logo-'+code.toLowerCase()+'.'+extension,content:bytes,cid:'trust-bank-logo-'+code.toLowerCase()+'@trust',contentType:type,contentDisposition:'inline'};
  }catch{return null;}
}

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
  const code=String(region).toUpperCase(),theme=palettes[code]||palettes.US,words=copy[code]||copy.US;
  const regionName=regionNames[code]||'International',bankName=bankNames[code]||'TRUST';
  const bankLogo=bankLogos[code]||'',inlineLogo=await inlineBankLogo(code,bankLogo);
  const cid=inlineLogo?.cid;
  const emailLogo=bankLogo
    ?'<img src="'+(cid?'cid:'+cid:escapeHtml(bankLogo))+'" alt="'+escapeHtml(bankName)+' logo" width="150" style="display:block;width:auto;max-width:150px;max-height:58px;height:auto;object-fit:contain;background:#fff;border-radius:10px;padding:8px">'
    :'<div style="display:inline-block;background:#fff;border-radius:10px;padding:12px 16px;color:'+theme.deep+';font-weight:700;font-size:16px">'+escapeHtml(bankName)+'</div>';
  const safeParagraphs=paragraphs.map(p=>'<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:#344256">'+escapeHtml(p)+'</p>').join('');
  const destination=actionUrl||dashboard,button=actionLabel||words.button;
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#26364a"><div style="display:none;max-height:0;overflow:hidden;opacity:0">'+escapeHtml(words.preheader)+'</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f5f8;padding:34px 12px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fff;border:1px solid #e1e6ed;border-radius:16px;overflow:hidden"><tr><td style="background:'+theme.deep+';padding:25px 30px">'+emailLogo+'<div style="font-size:11px;font-weight:700;letter-spacing:1.2px;color:#dce8f7;margin-top:15px">TRUST · '+escapeHtml(regionName.toUpperCase())+'</div></td></tr><tr><td style="height:4px;background:'+theme.accent+';font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:34px 34px 30px;background:#fff"><div style="display:inline-block;padding:7px 11px;border-radius:20px;background:'+theme.glow+';color:'+theme.deep+';font-size:10px;font-weight:700;letter-spacing:1px;margin-bottom:17px">'+escapeHtml(words.label)+'</div><h1 style="font-size:24px;line-height:1.35;color:'+theme.deep+';margin:0 0 20px">'+escapeHtml(heading)+'</h1>'+safeParagraphs+'<p style="margin:27px 0 18px"><a href="'+escapeHtml(destination)+'" style="display:inline-block;background:'+theme.accent+';color:#fff;padding:13px 22px;border-radius:7px;text-decoration:none;font-weight:700;font-size:14px">'+escapeHtml(button)+'</a></p><p style="font-size:12px;line-height:1.6;color:#7b8795;margin:20px 0 0">If the button does not work, copy and paste this address into your browser:<br><a href="'+escapeHtml(destination)+'" style="color:'+theme.deep+';word-break:break-all">'+escapeHtml(destination)+'</a></p></td></tr><tr><td style="background:#f7f8fa;border-top:1px solid #e9edf2;padding:19px 28px;color:#758194;font-size:11px;line-height:1.7"><strong style="color:#344256">TRUST Account Services</strong><br>Thank you for choosing TRUST.<br>This message was sent to '+escapeHtml(recipient)+'.</td></tr></table><div style="max-width:620px;padding:14px 10px;color:#98a2af;font-size:10px;text-align:center">© TRUST · Account Services</div></td></tr></table></body></html>';
  const textBody=[heading,...paragraphs,button+': '+destination,'TRUST Account Services'].join('\n\n');
  try{
    await transport.verify();
    const result=await transport.sendMail({from:'TRUST Account Services <'+env.EMAIL_USERNAME+'>',to:recipient,subject,html,text:textBody,attachments:inlineLogo?[inlineLogo]:[]});
    if(!result.accepted?.length)throw new Error('The email provider did not accept the recipient address.');
    return {messageId:result.messageId,accepted:result.accepted.length,rejected:result.rejected?.length||0};
  }catch(error){
    const code=error?.code?' ['+error.code+']':'';
    throw new Error((error?.message||'SMTP delivery failed.')+code);
  }finally{
    transport.close();
  }
}
