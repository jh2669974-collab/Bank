const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
export default async (req)=>{
 if(req.method==='OPTIONS')return new Response('',{headers});
 if(req.method!=='POST')return Response.json({error:'Method not allowed'},{status:405,headers});
 const {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,BANK_SUPABASE_SERVICE_ROLE_KEY,EMAIL_USERNAME,EMAIL_PASSWORD}=process.env;
 if(!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY||!BANK_SUPABASE_SERVICE_ROLE_KEY)return Response.json({error:'Server Supabase settings are incomplete.'},{status:500,headers});
 try{
  const {createClient}=await import('@supabase/supabase-js');
  const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
  if(!token)throw new Error('Sign-in required.');
  const admin=createClient(SUPABASE_URL,BANK_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
  const {data:{user},error:authError}=await admin.auth.getUser(token);
  if(authError||!user)throw new Error('Your administrator session is invalid.');
  const {data:isAdmin,error:adminError}=await admin.rpc('bank_is_admin',{});
  // Confirm admin membership from the database table as well; never trust a browser-supplied role.
  const {data:membership,error:memberError}=await admin.from('bank_admins').select('user_id').eq('user_id',user.id).maybeSingle();
  if(memberError||!membership)throw new Error('Administrator access required.');
  const body=await req.json();
  const full_name=String(body.full_name||'').trim(),email=String(body.email||'').trim().toLowerCase(),country=String(body.country||'US');
  if(!full_name||!email||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!['US','KR','JP','TH','EU','MX','GB'].includes(country))throw new Error('Enter a valid name, email and region.');
  const {data:created,error:createError}=await admin.auth.admin.createUser({email,email_confirm:true,user_metadata:{full_name,phone:body.phone||'',dob:body.dob||null,address:body.address||'',country}});
  if(createError)throw createError;
  const {error:profileError}=await admin.from('bank_profiles').upsert({id:created.user.id,full_name,phone:body.phone||null,dob:body.dob||null,address:body.address||null,country});
  if(profileError)throw profileError;
  const {error:accountError}=await admin.rpc('bank_admin_create_account',{p_user_id:created.user.id});
  if(accountError){
   const {error:retryError}=await admin.from('bank_accounts').insert({user_id:created.user.id,currency:({US:'USD',KR:'KRW',JP:'JPY',TH:'THB',EU:'EUR',MX:'MXN',GB:'GBP'})[country],balance:0});
   if(retryError)throw new Error('Profile saved but account creation failed: '+retryError.message);
  }
  let emailSent=false;
  if(EMAIL_USERNAME&&EMAIL_PASSWORD){
   const nodemailer=(await import('nodemailer')).default,transport=nodemailer.createTransport({service:'gmail',auth:{user:EMAIL_USERNAME,pass:EMAIL_PASSWORD}});
   const link=SUPABASE_URL+'/auth/v1/verify?type=magiclink&redirect_to='+encodeURIComponent(process.env.URL||'https://example.com')+'&email='+encodeURIComponent(email);
   await transport.sendMail({from:'BANK <'+EMAIL_USERNAME+'>',to:email,subject:'Welcome to BANK',html:'<div style="font-family:Arial;background:#f3f6fb;padding:28px"><div style="max-width:560px;margin:auto;background:white;border-radius:16px;overflow:hidden"><div style="background:#102b55;color:white;padding:24px;font-size:25px;font-weight:bold;letter-spacing:3px">BANK</div><div style="padding:28px;color:#17243a"><h2>Welcome, '+full_name.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</h2><p>Your BANK practice account has been created. You can use the secure password setup link below to choose your BANK sign-in password.</p><p><a href="'+link+'" style="display:inline-block;background:#145da0;color:white;padding:13px 20px;border-radius:8px;text-decoration:none">Set BANK password</a></p><p style="font-size:12px;color:#718096">BANK is an independent practice environment. No real money is held or transferred.</p></div></div></div>'});
   emailSent=true;
  }
  return Response.json({message:'Customer practice account created.'+(emailSent?' Welcome email sent.':' Email delivery is not configured yet.')},{headers});
 }catch(e){return Response.json({error:e.message||'Customer creation failed.'},{status:400,headers})}
};