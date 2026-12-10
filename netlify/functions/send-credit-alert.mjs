import {requireAdmin} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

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
    const subject='BANK account update';
    const paragraphs=[
      'Hello '+(profile.full_name||'Customer')+',',
      'An account credit was recorded for '+amount.toLocaleString('en-US')+' '+currency+'.',
      'Your updated account-record balance is '+balance.toLocaleString('en-US')+' '+currency+'.',
      body.reference?'Reference: '+String(body.reference).slice(0,160):''
    ].filter(Boolean);
    await sendBankEmail(env,{to:data.user.email,subject,heading:'Your BANK account was updated',paragraphs});
    return Response.json({message:'Customer credit alert sent.'});
  } catch(error) {
    return Response.json({error:error.message||'Credit alert could not be sent.'},{status:400});
  }
};
