import {requireAdminCustomer} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const locales = {US:'en-US',EU:'en-IE',GB:'en-GB',KR:'ko-KR',JP:'ja-JP',TH:'th-TH',MX:'es-MX'};
const messages = {
  US:{subject:'FAST account update',heading:'Your FAST account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A FAST practice account-record credit was recorded for '+amount+' '+currency+'. No money was deposited.',balance:(amount,currency)=>'Your updated account-record balance is '+amount+' '+currency+'.'},
  EU:{subject:'FAST account update',heading:'Your FAST account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A FAST practice account-record credit was recorded for '+amount+' '+currency+'. No money was deposited.',balance:(amount,currency)=>'Your updated account-record balance is '+amount+' '+currency+'.'},
  GB:{subject:'FAST account update',heading:'Your FAST account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A FAST practice account-record credit was recorded for '+amount+' '+currency+'. No money was deposited.',balance:(amount,currency)=>'Your updated account-record balance is '+amount+' '+currency+'.'},
  KR:{subject:'FAST 계정 업데이트',heading:'FAST 계정이 업데이트되었습니다',greeting:name=>name+'님, 안녕하세요.',credit:(amount,currency)=>amount+' '+currency+'의 FAST 연습 계정 기록 크레딧이 등록되었습니다. 실제 입금은 없습니다.',balance:(amount,currency)=>'업데이트된 계정 기록 잔액은 '+amount+' '+currency+'입니다.'},
  JP:{subject:'FASTアカウントのお知らせ',heading:'FASTアカウントが更新されました',greeting:name=>name+'様',credit:(amount,currency)=>amount+' '+currency+'のFAST練習用口座記録にクレジットが記録されました。実際の入金はありません。',balance:(amount,currency)=>'更新後の口座記録残高は'+amount+' '+currency+'です。'},
  TH:{subject:'อัปเดตบัญชี FAST',heading:'บัญชี FAST ของคุณได้รับการอัปเดตแล้ว',greeting:name=>'สวัสดีคุณ'+name,credit:(amount,currency)=>'มีการบันทึกเครดิตในบัญชีฝึก FAST จำนวน '+amount+' '+currency+' ไม่มีการฝากเงินจริง',balance:(amount,currency)=>'ยอดคงเหลือในบันทึกบัญชีล่าสุดคือ '+amount+' '+currency},
  MX:{subject:'Actualización de tu cuenta FAST',heading:'Tu cuenta FAST ha sido actualizada',greeting:name=>'Hola '+name+',',credit:(amount,currency)=>'Se registró un crédito de práctica en tu registro FAST por '+amount+' '+currency+'. No se depositó dinero real.',balance:(amount,currency)=>'El saldo actualizado en el registro de tu cuenta es '+amount+' '+currency+'.'}
};

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const env=process.env;
    const body=await request.json();
    const profileId=String(body.profile_id||'');
    const {client}=await requireAdminCustomer(request,env,profileId);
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
