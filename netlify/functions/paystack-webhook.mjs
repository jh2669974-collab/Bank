import {createHmac,timingSafeEqual} from 'node:crypto';
import {serviceClient} from './lib/paystack.mjs';
import {verifyAndApplyPaystackPayment} from './lib/paystack.mjs';

export default async request => {
  if(request.method!=='POST') return new Response('Method not allowed.',{status:405});
  const secret=process.env.PAYSTACK_SECRET_KEY;
  if(!secret) return new Response('Webhook is not configured.',{status:500});
  const raw=await request.text();
  const supplied=request.headers.get('x-paystack-signature')||'';
  const expected=createHmac('sha512',secret).update(raw).digest('hex');
  const a=Buffer.from(supplied,'hex'),b=Buffer.from(expected,'hex');
  if(a.length!==b.length||!timingSafeEqual(a,b)) return new Response('Invalid signature.',{status:401});
  let event;
  try{event=JSON.parse(raw)}catch{return new Response('Invalid payload.',{status:400})}
  if(event.event!=='charge.success') return new Response('Event ignored.',{status:200});
  const reference=String(event.data?.reference||'');
  if(!/^ADM-[A-F0-9]{32}$/.test(reference)) return new Response('Reference ignored.',{status:200});
  try{
    const client=serviceClient(process.env);
    await verifyAndApplyPaystackPayment(client,process.env,reference);
    return new Response('Payment verified.',{status:200});
  }catch(error){
    return new Response(error.message||'Payment verification failed.',{status:400});
  }
};
