import {requireAdminCustomer} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const locales = {US:'en-US',EU:'en-IE',GB:'en-GB',KR:'ko-KR',JP:'ja-JP',TH:'th-TH',MX:'es-MX'};
const messages = {
  US:{subject:'FAST Credit alert',heading:'Credit alert',senderLabel:'Sender name',accountLabel:'Account number',phoneLabel:'Phone number',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A credit of '+amount+' '+currency+' was created to your account.',balance:(amount,currency)=>'Your available account balance is '+amount+' '+currency+'.'},
  EU:{subject:'FAST Credit alert',heading:'Credit alert',senderLabel:'Sender name',accountLabel:'Account number',phoneLabel:'Phone number',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A credit of '+amount+' '+currency+' was created to your account.',balance:(amount,currency)=>'Your available account balance is '+amount+' '+currency+'.'},
  GB:{subject:'FAST Credit alert',heading:'Credit alert',senderLabel:'Sender name',accountLabel:'Account number',phoneLabel:'Phone number',greeting:name=>'Hello '+name+',',credit:(amount,currency)=>'A credit of '+amount+' '+currency+' was created to your account.',balance:(amount,currency)=>'Your available account balance is '+amount+' '+currency+'.'},
  KR:{subject:'FAST 입금 알림',heading:'입금 알림',senderLabel:'보낸 사람',accountLabel:'계좌번호',phoneLabel:'전화번호',greeting:name=>name+'님, 안녕하세요.',credit:(amount,currency)=>amount+' '+currency+'의 크레딧이 계정에 반영되었습니다.',balance:(amount,currency)=>'업데이트된 계정 잔액은 '+amount+' '+currency+'입니다.'},
  JP:{subject:'FAST 入金通知',heading:'入金通知',senderLabel:'送金人名',accountLabel:'口座番号',phoneLabel:'電話番号',greeting:name=>name+'様',credit:(amount,currency)=>amount+' '+currency+'のクレジットがアカウントに反映されました。',balance:(amount,currency)=>'更新後のアカウント残高は'+amount+' '+currency+'です。'},
  TH:{subject:'การแจ้งเตือนเครดิต FAST',heading:'การแจ้งเตือนเครดิต',senderLabel:'ชื่อผู้ส่ง',accountLabel:'หมายเลขบัญชี',phoneLabel:'หมายเลขโทรศัพท์',greeting:name=>'สวัสดีคุณ'+name,credit:(amount,currency)=>'มีการเพิ่มเครดิตในบัญชีจำนวน '+amount+' '+currency,balance:(amount,currency)=>'ยอดคงเหลือในบัญชีล่าสุดคือ '+amount+' '+currency},
  MX:{subject:'Alerta de crédito FAST',heading:'Alerta de crédito',senderLabel:'Nombre del remitente',accountLabel:'Número de cuenta',phoneLabel:'Número de teléfono',greeting:name=>'Hola '+name+',',credit:(amount,currency)=>'Se acreditó '+amount+' '+currency+' en tu cuenta.',balance:(amount,currency)=>'El saldo actualizado de tu cuenta es '+amount+' '+currency+'.'}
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
    const {data:profile,error:profileError}=await client.from('bank_profiles').select('full_name,country,phone').eq('id',profileId).maybeSingle();
    if(profileError||!profile) throw new Error('Customer profile was not found.');

    const {data:account,error:accountError}=await client.from('bank_accounts')
      .select('id,balance,currency,currency_code,account_number')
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
    const rawAccountNumber=String(account.account_number||'').replace(/\s+/g,'');
    const maskedAccountNumber=rawAccountNumber.length>10?rawAccountNumber.slice(0,4)+'xxxxx'+rawAccountNumber.slice(-6):(rawAccountNumber||'—');
    const customerPhone=String(profile.phone||'Not provided');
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
      language.senderLabel+': '+receipt.sender_name,
      language.accountLabel+': '+maskedAccountNumber,
      language.phoneLabel+': '+customerPhone,
      'Thanks for banking with us.',
      'Reference: '+reference.slice(0,160)
    ];
    const delivery=await sendBankEmail(env,{to:data.user.email,subject:language.subject,heading:language.heading,paragraphs,region:country});
    return Response.json({message:'FAST credit notification accepted by the mail server. Inbox delivery is not yet confirmed.',delivery});
  } catch(error) {
    return Response.json({error:error.message||'Credit alert could not be sent.'},{status:400});
  }
};
