import {requireAdmin} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const regions = {
  US:{subject:'FAST account setup',heading:'Your FAST account is ready',body:'Use the secure button below to choose your account password.'},
  KR:{subject:'FAST 계정 설정',heading:'FAST 계정이 준비되었습니다',body:'아래의 안전한 버튼을 눌러 계정 비밀번호를 설정하세요.'},
  JP:{subject:'FASTアカウント設定',heading:'FASTアカウントの準備ができました',body:'下の安全なボタンからアカウントのパスワードを設定してください。'},
  TH:{subject:'ตั้งค่าบัญชี FAST',heading:'บัญชี FAST ของคุณพร้อมแล้ว',body:'ใช้ปุ่มที่ปลอดภัยด้านล่างเพื่อตั้งรหัสผ่านบัญชีของคุณ'},
  EU:{subject:'FAST account setup',heading:'Your FAST account is ready',body:'Use the secure button below to choose your account password.'},
  MX:{subject:'Configuración de cuenta FAST',heading:'Tu cuenta FAST está lista',body:'Usa el botón seguro para elegir la contraseña de tu cuenta.'},
  GB:{subject:'FAST account setup',heading:'Your FAST account is ready',body:'Use the secure button below to choose your account password.'}
};

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  const env=process.env;
  let createdUserId=null,admin=null,provisioned=false;
  try {
    const authorized=await requireAdmin(request,env);
    admin=authorized.client;
    const adminUser=authorized.user;
    const body=await request.json();
    const full_name=String(body.full_name||'').trim().slice(0,160);
    const email=String(body.email||'').trim().toLowerCase();
    const country=String(body.country||'US').toUpperCase();
    const region=regions[country];
    if(!full_name||!email||!/^[-.\\w]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||!region) throw new Error('Enter a valid customer name, email and region.');

    const {data:created,error:createError}=await admin.auth.admin.createUser({
      email,email_confirm:true,
      user_metadata:{full_name,phone:body.phone||'',dob:body.dob||null,address:body.address||'',country}
    });
    if(createError) throw createError;
    createdUserId=created.user.id;

    const {error:profileError}=await admin.from('bank_profiles').upsert({
      id:createdUserId,full_name,phone:body.phone||null,dob:body.dob||null,address:body.address||null,country
    });
    if(profileError) throw profileError;

    const {error:tenantError}=await admin.from('bank_customer_tenants').insert({
      customer_id:createdUserId,admin_id:adminUser.id
    });
    if(tenantError) throw tenantError;

    const {error:accountError}=await admin.rpc('bank_admin_create_account',{p_user_id:createdUserId});
    if(accountError) throw new Error('Customer account setup failed: '+accountError.message);
    provisioned=true;

    let emailSent=false,emailError=null;
    try {
      const redirectTo=(env.URL||'https://bank-m261.netlify.app')+'/';
      const {data:linkData,error:linkError}=await admin.auth.admin.generateLink({type:'recovery',email,options:{redirectTo}});
      if(linkError) throw new Error('Password setup link could not be generated: '+linkError.message);
      const actionLink=linkData?.properties?.action_link;
      if(!actionLink) throw new Error('Supabase did not return a password setup link.');
      const delivery=await sendBankEmail(env,{
        to:email,subject:region.subject,heading:region.heading,
        paragraphs:[full_name+',',region.body],region:country,actionUrl:actionLink,
        actionLabel:country==='MX'?'Configurar contraseña':country==='KR'?'비밀번호 설정':country==='JP'?'パスワードを設定':country==='TH'?'ตั้งรหัสผ่าน':'Set password'
      });
      emailSent=true;
      return Response.json({message:'Customer account created. Email accepted by the mail server.',emailSent,delivery});
    } catch(mailError) {
      emailError=mailError.message||'Email could not be sent.';
    }
    return Response.json({message:'Customer account created, but the account setup email was not sent.',emailSent,emailError,customer_id:createdUserId});
  } catch(error) {
    if(createdUserId&&!provisioned) {
      if(admin) await admin.from('bank_profiles').delete().eq('id',createdUserId);
      if(admin) await admin.auth.admin.deleteUser(createdUserId);
    }
    return Response.json({error:error.message||'Customer account could not be created.'},{status:400});
  }
};
