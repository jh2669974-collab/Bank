import {createClient} from '@supabase/supabase-js';
import {sendBankEmail} from './lib/email-brand.mjs';

const regions = {
  US:{currency:'USD',subject:'Welcome',heading:'Welcome',body:'Your account has been created. Use the secure button below to choose your password.'},
  KR:{currency:'KRW',subject:'계정 생성 안내',heading:'계정이 생성되었습니다',body:'아래의 안전한 버튼을 눌러 비밀번호를 설정하세요.'},
  JP:{currency:'JPY',subject:'アカウント作成のお知らせ',heading:'アカウントが作成されました',body:'下の安全なボタンからパスワードを設定してください。'},
  TH:{currency:'THB',subject:'สร้างบัญชีเรียบร้อยแล้ว',heading:'สร้างบัญชีเรียบร้อยแล้ว',body:'โปรดใช้ปุ่มด้านล่างเพื่อตั้งรหัสผ่าน'},
  EU:{currency:'EUR',subject:'Welcome',heading:'Welcome',body:'Your account has been created. Use the secure button below to choose your password.'},
  MX:{currency:'MXN',subject:'Tu cuenta ha sido creada',heading:'Tu cuenta ha sido creada',body:'Usa el botón seguro para elegir tu contraseña.'},
  GB:{currency:'GBP',subject:'Welcome',heading:'Welcome',body:'Your account has been created. Use the secure button below to choose your password.'}
};

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  const env=process.env;
  const {SUPABASE_URL,BANK_SUPABASE_SERVICE_ROLE_KEY}=env;
  if(!SUPABASE_URL||!BANK_SUPABASE_SERVICE_ROLE_KEY) return Response.json({error:'Server Supabase settings are incomplete.'},{status:500});
  let createdUserId=null;
  const admin=createClient(SUPABASE_URL,BANK_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  try {
    const token=(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').trim();
    if(!token) throw new Error('Sign-in required.');
    const {data:{user:adminUser},error:authError}=await admin.auth.getUser(token);
    if(authError||!adminUser) throw new Error('Your administrator session is invalid.');
    const {data:membership,error:memberError}=await admin.from('bank_admins').select('user_id').eq('user_id',adminUser.id).maybeSingle();
    if(memberError||!membership) throw new Error('Administrator access required.');
    const {data:subscription,error:subscriptionError}=await admin.from('bank_admin_subscriptions').select('expires_at').eq('admin_id',adminUser.id).maybeSingle();
    if(subscriptionError||!subscription||new Date(subscription.expires_at).getTime()<=Date.now()) throw new Error('Administrator access has expired. Renew for ₦10,000 to continue.');

    const body=await request.json();
    const full_name=String(body.full_name||'').trim().slice(0,160);
    const email=String(body.email||'').trim().toLowerCase();
    const country=String(body.country||'US');
    const region=regions[country];
    if(!full_name||!email||!/^[-.\w]+@[^\s@]+\.[^\s@]+$/.test(email)||!region) throw new Error('Enter a valid customer name, email and region.');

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
    if(accountError) throw new Error('Account setup failed. Apply migration 003_bank_admin_create_account.sql in Supabase first. '+accountError.message);

    let emailSent=false;
    let emailNote=' Email delivery is not configured.';
    if(env.EMAIL_USERNAME&&env.EMAIL_PASSWORD) {
      const redirectTo=(env.URL||'https://bank-95d5.netlify.app')+'/';
      const {data:linkData,error:linkError}=await admin.auth.admin.generateLink({
        type:'recovery',email,options:{redirectTo}
      });
      if(linkError) throw new Error('Account created, but secure password link could not be generated: '+linkError.message);
      const actionLink=linkData?.properties?.action_link;
      if(!actionLink) throw new Error('Account created, but Supabase did not return a password setup link.');
      await sendBankEmail(env,{
        to:email,subject:region.subject,heading:region.heading,
        paragraphs:[full_name+',',region.body],region:country,
        actionUrl:actionLink,actionLabel:country==='MX'?'Configurar contraseña':country==='KR'?'비밀번호 설정':country==='JP'?'パスワードを設定':country==='TH'?'ตั้งรหัสผ่าน':'Set password'
      });
      emailSent=true;emailNote='';
    }
    return Response.json({message:'Customer account created.'+(emailSent?' Welcome email sent.':emailNote),emailSent});
  } catch(error) {
    if(createdUserId) {
      await admin.from('bank_profiles').delete().eq('id',createdUserId);
      await admin.auth.admin.deleteUser(createdUserId);
    }
    return Response.json({error:error.message||'Customer account could not be created.'},{status:400});
  }
};
