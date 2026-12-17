import {randomUUID} from 'node:crypto';
import {requireAdminMembership} from './lib/auth.mjs';

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const env=process.env;
    const {client,user}=await requireAdminMembership(request,env);
    const {data:headAdmin,error:headError}=await client.from('bank_head_admins').select('user_id').eq('user_id',user.id).maybeSingle();
    if(headError) throw headError;
    if(headAdmin) throw new Error('The Head Administrator account does not require a subscription payment.');
    if(!env.PAYSTACK_SECRET_KEY) throw new Error('PAYSTACK_SECRET_KEY has not been added to Netlify yet.');
    const reference='ADM-'+randomUUID().replaceAll('-','').toUpperCase();
    const {error:insertError}=await client.from('bank_admin_subscription_payments').insert({
      admin_id:user.id,reference,amount_kobo:750000,currency:'NGN',status:'pending'
    });
    if(insertError) throw insertError;
    const base=(env.URL||'https://bank-m261.netlify.app').replace(/\/$/,'');
    const response=await fetch('https://api.paystack.co/transaction/initialize',{
      method:'POST',
      headers:{Authorization:'Bearer '+env.PAYSTACK_SECRET_KEY,'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({
        email:user.email,amount:750000,currency:'NGN',reference,channels:['bank_transfer'],
        callback_url:base+'/?admin_payment=return',
        metadata:{admin_id:user.id,plan:'7_day_administrator_access',amount_naira:7500}
      })
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok||!result.status||!result.data?.authorization_url) {
      await client.from('bank_admin_subscription_payments').update({status:'failed'}).eq('reference',reference);
      throw new Error(result.message||'Paystack could not create the payment page.');
    }
    const {error:updateError}=await client.from('bank_admin_subscription_payments')
      .update({authorization_url:result.data.authorization_url}).eq('reference',reference);
    if(updateError) throw updateError;
    return Response.json({authorization_url:result.data.authorization_url,reference,amount_kobo:750000,currency:'NGN'});
  } catch(error) {
    return Response.json({error:error.message||'Could not start administrator renewal.'},{status:400});
  }
};
