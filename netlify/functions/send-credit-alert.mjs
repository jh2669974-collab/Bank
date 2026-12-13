import {requireAdminCustomer} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const locales = {US:'en-US',EU:'en-IE',GB:'en-GB',KR:'ko-KR',JP:'ja-JP',TH:'th-TH',MX:'es-MX'};
const messages = {
  US:{subject:'Account update',heading:'Your account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A credit of '+amount+' '+currency+' was created to your account.',balance:(amount,currency)=>'Your available account balance is '+amount+' '+currency+'.'},
  EU:{subject:'Account update',heading:'Your account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A credit of '+amount+' '+currency+' was created to your account.',balance:(amount,currency)=>'Your available account balance is '+amount+' '+currency+'.'},
  GB:{subject:'Account update',heading:'Your account was updated',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A credit of '+amount+' '+currency+' was created to your account.',balance:(amount,currency)=>'Your available account balance is '+amount+' '+currency+'.'},
  KR:{subject:'계정 업데이트',heading:'계정이 업데이트되었습니다',greeting:name=>name+'님, 안녕하세요.',credit:(amount,currency)=>amount+' '+currency+'의 크레딧이 계정에 반영되었습니다.',balance:(amount,currency)=>'업데이트된 계정 잔액은 '+amount+' '+currency+'입니다.'},
  JP:{subject:'アカウントのお知らせ',heading:'アカウントが更新されました',greeting:name=>name+'様',credit:(amount,currency)=>amount+' '+currency+'のクレジットがアカウントに反映されました。',balance:(amount,currency)=>'更新後のアカウント残高は'+amount+' '+currency+'です。'},
  TH:{subject:'อัปเดตบัญชี',heading:'บัญชีของคุณได้รับการอัปเดตแล้ว',greeting:name=>'สวัสดีคุณ'+name,credit:(amount,currency)=>'มีการเพิ่มเครดิตในบัญชีจำนวน '+amount+' '+currency,balance:(amount,currency)=>'ยอดคงเหลือในบัญชีล่าสุดคือ '+amount+' '+currency},
  MX:{subject:'Actualización de tu cuenta',heading:'Tu cuenta ha sido actualizada',greeting:name=>'Hola '+name+',',credit:(amount,currency)=>'Se acreditó '+amount+' '+currency+' en tu cuenta.',balance:(amount,currency)=>'El saldo actualizado de tu cuenta es '+amount+' '+currency+'.'}
};

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const env=process.env;
    const body=await request.json();
    const profileId=String(body.profile_id||'');
    const reference=String(body.reference||'').trim();
    if(!reference) throw new Error('A verified account-credit reference is required.');
    const {client}=await requireAdminCustomer(request,env,profileId);
    const {data:profile,error:profileError}=await client.from('bank_profiles').select('full_name,country').eq('id',profileId).maybeSingle();
    if(profileError||!profile) throw new Error('Customer profile was not found.');

    const {data:account,error:accountError}=await client.from('bank_accounts')
      .select('id,balance,currency,currency_code')
      .or('user_id.eq.'+profileId+',customer_id.eq.'+profileId)
      .limit(1).maybeSingle();
    if(accountError||!account) throw new Error('Customer account was not found.');

    const {data:credit,error:creditError}=await client.from('bank_activity')
      .select('amount,reference')
      .eq('account_id',account.id)
      .eq('activity_type','admin_credit')
      .eq('reference',reference)
      .order('created_at',{ascending:false})
      .limit(1).maybeSingle();
    if(creditError||!credit) throw new Error('The referenced account credit could not be verified.');
    const {data:receipt,error:receiptError}=await client.from('bank_transactions')
      .select('sender_name')
      .eq('account_id',account.id)
      .eq('reference',reference)
      .eq('transaction_type','credit_received')
      .maybeSingle();
    if(receiptError||!receipt?.sender_name) throw new Error('The credited sender name could not be verified.');
    const amount=Number(credit.amount),balance=Number(account.balance);
    const currency=String(account.currency||account.currency_code||'').toUpperCase();
    if(!Number.isFinite(amount)||amount<=0||!Number.isFinite(balance)||!currency) throw new Error('Verified account-credit details are incomplete.');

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
      'Sent by: '+receipt.sender_name,\n      'Thanks for banking with us.',
      'Reference: '+reference.slice(0,160)
    ];
    const delivery=await sendBankEmail(env,{to:data.user.email,subject:language.subject,heading:language.heading,paragraphs,region:country});
    return Response.json({message:'DEMO credit notification accepted by the mail server. Inbox delivery is not yet confirmed.',delivery});
  } catch(error) {
    return Response.json({error:error.message||'Credit alert could not be sent.'},{status:400});
  }
};
