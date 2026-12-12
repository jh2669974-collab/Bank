import {requireAdminMembership} from './lib/auth.mjs';
import {verifyAndApplyPaystackPayment} from './lib/paystack.mjs';

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const {client,user}=await requireAdminMembership(request,process.env);
    const body=await request.json();
    const reference=String(body.reference||'').trim();
    if(!/^ADM-[A-F0-9]{32}$/.test(reference)) throw new Error('Invalid payment reference.');
    const result=await verifyAndApplyPaystackPayment(client,process.env,reference,user.id);
    return Response.json(result);
  } catch(error) {
    return Response.json({error:error.message||'Payment verification failed.'},{status:400});
  }
};
