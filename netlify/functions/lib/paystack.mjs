import {createClient} from '@supabase/supabase-js';

export function serviceClient(env) {
  if (!env.SUPABASE_URL || !env.BANK_SUPABASE_SERVICE_ROLE_KEY) throw new Error('Server database settings are incomplete.');
  return createClient(env.SUPABASE_URL, env.BANK_SUPABASE_SERVICE_ROLE_KEY, {auth:{persistSession:false,autoRefreshToken:false}});
}

export async function verifyAndApplyPaystackPayment(client, env, reference, expectedAdminId=null) {
  if (!env.PAYSTACK_SECRET_KEY) throw new Error('Paystack server key is not configured in Netlify.');
  const {data:payment,error:lookupError}=await client.from('bank_admin_subscription_payments')
    .select('admin_id,amount_kobo,currency,status').eq('reference',reference).maybeSingle();
  if (lookupError || !payment) throw new Error('Payment reference was not found.');
  if (expectedAdminId && payment.admin_id !== expectedAdminId) throw new Error('This payment belongs to another administrator.');
  if (payment.status === 'success') {
    const {data:sub,error:subError}=await client.from('bank_admin_subscriptions').select('expires_at').eq('admin_id',payment.admin_id).maybeSingle();
    if(subError) throw subError;
    return {paid:true,expires_at:sub?.expires_at||null,already_applied:true};
  }
  const response=await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(reference),{
    headers:{Authorization:'Bearer '+env.PAYSTACK_SECRET_KEY,Accept:'application/json'}
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok || !result.status) throw new Error(result.message||'Paystack could not verify this payment.');
  const tx=result.data;
  if(tx?.status!=='success') return {paid:false,payment_status:tx?.status||'pending'};
  if(Number(tx.amount)!==750000 || String(tx.currency).toUpperCase()!=='NGN') throw new Error('The verified payment does not match ₦7,500 NGN.');
  if(String(tx.reference)!==reference) throw new Error('The verified payment reference does not match.');
  const paidAt=tx.paid_at||tx.paidAt;
  if(!paidAt||!Number.isFinite(Date.parse(paidAt))) throw new Error('Paystack did not return a valid successful payment timestamp. Access cannot be activated without it.');
  const {data:expiresAt,error:applyError}=await client.rpc('bank_apply_verified_admin_payment',{
    p_reference:reference,p_provider_transaction_id:String(tx.id),p_paid_at:paidAt
  });
  if(applyError) throw applyError;
  return {paid:true,expires_at:expiresAt,already_applied:false};
}
