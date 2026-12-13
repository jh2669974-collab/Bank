import {requireAdminCustomer} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const messages={
 US:{subject:'FAST account setup',heading:'Choose your FAST account password',body:'Use the secure button below to set or reset your account password.'},
 KR:{subject:'FAST 계정 설정',heading:'FAST 계정 비밀번호 설정',body:'아래의 안전한 버튼을 눌러 계정 비밀번호를 설정하거나 재설정하세요.'},
 JP:{subject:'FASTアカウント設定',heading:'FASTアカウントのパスワードを設定',body:'下の安全なボタンからアカウントのパスワードを設定または再設定してください。'},
 TH:{subject:'ตั้งค่าบัญชี FAST',heading:'ตั้งรหัสผ่านบัญชี FAST',body:'ใช้ปุ่มที่ปลอดภัยด้านล่างเพื่อตั้งหรือรีเซ็ตรหัสผ่านบัญชีของคุณ'},
 EU:{subject:'FAST account setup',heading:'Choose your FAST account password',body:'Use the secure button below to set or reset your account password.'},
 MX:{subject:'Configuración de cuenta FAST',heading:'Elige la contraseña de tu cuenta FAST',body:'Usa el botón seguro para establecer o restablecer la contraseña de tu cuenta.'},
 GB:{subject:'FAST account setup',heading:'Choose your FAST account password',body:'Use the secure button below to set or reset your account password.'}
};

export default async request=>{
 if(request.method!=='POST')return Response.json({error:'Method not allowed.'},{status:405});
 try{
  const body=await request.json(),customerId=String(body.customer_id||'');
  const {client}=await requireAdminCustomer(request,process.env,customerId);
  const {data,error}=await client.auth.admin.getUserById(customerId);
  if(error||!data?.user?.email)throw new Error('Customer email address was not found.');
  const {data:profile,error:profileError}=await client.from('bank_profiles').select('full_name,country').eq('id',customerId).maybeSingle();
  if(profileError||!profile)throw new Error('Customer profile was not found.');
  const country=String(profile.country||'US').toUpperCase(),message=messages[country]||messages.US;
  const redirectTo=(process.env.URL||'https://bank-m261.netlify.app')+'/';
  const {data:linkData,error:linkError}=await client.auth.admin.generateLink({type:'recovery',email:data.user.email,options:{redirectTo}});
  if(linkError)throw new Error('Password setup link could not be generated: '+linkError.message);
  const actionLink=linkData?.properties?.action_link;
  if(!actionLink)throw new Error('Supabase did not return a password setup link.');
  const delivery=await sendBankEmail(process.env,{to:data.user.email,subject:message.subject,heading:message.heading,paragraphs:[(profile.full_name||'Customer')+',',message.body],region:country,actionUrl:actionLink,actionLabel:country==='MX'?'Configurar contraseña':country==='KR'?'비밀번호 설정':country==='JP'?'パスワードを設定':country==='TH'?'ตั้งรหัสผ่าน':'Set password'});
  return Response.json({message:'Account setup email accepted by the mail server. Inbox delivery is not yet confirmed.',delivery});
 }catch(error){return Response.json({error:error.message||'Account setup email could not be sent.'},{status:400})}
};
