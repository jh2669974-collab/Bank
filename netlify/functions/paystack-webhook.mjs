import {createHmac,timingSafeEqual} from 'node:crypto';
import {serviceClient,verifyAndApplyPaystackPayment} from './lib/paystack.mjs';

function safeEqualHex(left,right) {
  if(!/^[a-f0-9]{128}$/i.test(left)||!/^[a-f0-9]{128}$/i.test(right)) return false;
  const a=Buffer.from(left,'hex'),b=Buffer.from(right,'hex');
  return a.length===b.length&&timingSafeEqual(a,b);
}

function verifyNewSignature(raw,header,secret) {
  if(!secret||!header) return false;
  const parts=Object.fromEntries(header.split(',').map(part=>part.trim().split('=',2)));
  const timestamp=Number(parts.t);
  if(!Number.isFinite(timestamp)||Math.abs(Date.now()/1000-timestamp)>300) return false;
  const signatures=header.split(',').map(part=>part.trim()).filter(part=>part.startsWith('v1=')).map(part=>part.slice(3).split(':').at(-1));
  const expected=createHmac('sha512',secret).update(String(timestamp)+'.'+raw).digest('hex');
  return signatures.some(signature=>safeEqualHex(signature,expected));
}

export default async request => {
  if(request.method!=='POST') return new Response('Method not allowed.',{status:405});
  const secret=process.env.PAYSTACK_SECRET_KEY;
  if(!secret) return new Response('Webhook is not configured.',{status:500});
  const raw=await request.text();
  const newSignature=request.headers.get('paystack-signature')||'';
  const legacySignature=request.headers.get('x-paystack-signature')||'';
  const webhookSecret=process.env.PAYSTACK_WEBHOOK_SECRET||'';
  const validNew=webhookSecret?verifyNewSignature(raw,newSignature,webhookSecret):false;
  const validLegacy=legacySignature?safeEqualHex(
    createHmac('sha512',secret).update(raw).digest('hex'),legacySignature
  ):false;
  if(!validNew&&!validLegacy) return new Response('Invalid signature.',{status:401});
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
