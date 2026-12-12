import {requireAdminCustomer} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const env=process.env;
    const body=await request.json();
    const userId=String(body.user_id||'');
    const {client}=await requireAdminCustomer(request,env,userId);
    const subject=String(body.subject||'').trim().slice(0,160);
    const message=String(body.message||'').trim().slice(0,5000);
    if(!userId||!subject||!message) throw new Error('Choose a customer and enter a subject and message.');
    const {data,error}=await client.auth.admin.getUserById(userId);
    if(error||!data?.user?.email) throw new Error('Customer email address was not found.');
    const {data:profile}=await client.from('bank_profiles').select('full_name,country').eq('id',userId).maybeSingle();
    await sendBankEmail(env,{to:data.user.email,subject,heading:subject,paragraphs:[(profile?.full_name?profile.full_name+', ':'')+message],region:profile?.country||'US'});
    return Response.json({message:'BANK email sent.'});
  } catch(error) {
    return Response.json({error:error.message||'Customer email could not be sent.'},{status:400});
  }
};
