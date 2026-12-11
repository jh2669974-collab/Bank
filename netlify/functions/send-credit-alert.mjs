import {requireAdmin} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const locales = {US:'en-US',EU:'en-IE',GB:'en-GB',KR:'ko-KR',JP:'ja-JP',TH:'th-TH',MX:'es-MX'};
const messages = {
  US:{subject:'BANK account update',heading:'Your BANK account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'An account credit was recorded for '+amount+' '+currency+'.',balance:(amount,currency)=>'Your updated account-record balance is '+amount+' '+currency+'.'},
  EU:{subject:'BANK account update',heading:'Your BANK account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'An account credit was recorded for '+amount+' '+currency+'.',balance:(amount,currency)=>'Your updated account-record balance is '+amount+' '+currency+'.'},
  GB:{subject:'BANK account update',heading:'Your BANK account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'An account credit was recorded for '+amount+' '+currency+'.',balance:(amount,currency)=>'Your updated account-record balance is '+amount+' '+currency+'.'},
  KR:{subject:'BANK 계정 업데이트',heading:'BANK 계정이 업데이트되었습니다',greeting:name=>name+'님, 안녕하세요.',credit:(amount,currency)=>amount+' '+currency+'의 계정 입금 기록이 등록되었습니다.',balance:(amount,currency)=>'업데이트된 계정 기록 잔액은 '+amount+' '+currency+'입니다.'},
  JP:{subject:'BANKアカウントのお知らせ',heading:'BANKアカウントが更新されました',greeting:name=>name+'様',credit:(amount,currency)=>amount+' '+currency+'の入金記録が登録されました。',balance:(amount,currency)=>'更新後の口座記録残高は'+amount+' '+currency+'です。'},
  TH:{subject:'อัปเดตบัญชี BANK',heading:'บัญชี BANK ของคุณได้รับการอัปเดตแล้ว',greeting:name=>'สวัสดีคุณ'+name,credit:(amount,currency)=>'มีการบันทึกรายการเครดิต '+amount+' '+currency+' ในบัญชีของคุณ',balance:(amount,currency)=>'ยอดคงเหลือในบันทึกบัญชีล่าสุดคือ '+amount+' '+currency},
  MX:{subject:'Actualización de tu cuenta BANK',heading:'Tu cuenta BANK ha sido actualizada',greeting:name=>'Hola '+name+',',credit:(amount,currency)=>'Se registró un abono de '+amount+' '+currency+' en tu cuenta.',balance:(amount,currency)=>'El saldo actualizado en el registro de tu cuenta es '+amount+' '+currency+'.'}
};

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const env=process.env;
    const {client}=await requireAdmin(request,env);
    const body=await request.json();
    const profileId=String(body.profile_id||'');
    const amount=Number(body.amount),balance=Number(body.balance);
    const currency=String(body.currency||'');
    if(!profileId||!Number.isFinite(amount)||amount<=0||!Number.isFinite(balance)||!currency) throw new Error('Credit alert details are invalid.');
    const {data:profile,error:profileError}=await client.from('bank_profiles').select('full_name,country').eq('id',profileId).maybeSingle();
    if(profileError||!profile) throw new Error('Customer profile was not found.');
    const {data,error}=await client.auth.admin.getUserById(profileId);
    if(error||!data?.user?.email) throw new Error('Customer email address was not found.');
    const country=String(profile.country||'US').toUpperCase();
    const locale=locales[country]||'en-US';
    const language=messages[country]||messages.US;
    const format=value=>new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(value);
    const paragraphs=[
      language.greeting(profile.full_name||'Customer'),
      language.credit(format(amount),currency),
      language.balance(format(balance),currency),
      body.reference?'Reference: '+String(body.reference).slice(0,160):''
    ].filter(Boolean);
    await sendBankEmail(env,{to:data.user.email,subject:language.subject,heading:language.heading,paragraphs,region:country});
    return Response.json({message:'Customer credit alert sent.'});
  } catch(error) {
    return Response.json({error:error.message||'Credit alert could not be sent.'},{status:400});
  }
};
