import {requireAdminCustomer} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const body = await request.json();
    const customerId = String(body.customer_id || '');
    const {client} = await requireAdminCustomer(request, process.env, customerId);
    const subject = String(body.subject || '').trim().slice(0,140);
    const message = String(body.message || '').trim().slice(0,5000);
    if (!customerId || !subject || !message) throw new Error('Select a customer and enter a note title and message.');
    const {data:profile,error:profileError} = await client.from('bank_profiles').select('id,country').eq('id',customerId).maybeSingle();
    if (profileError || !profile) throw new Error('Customer profile was not found.');
    const {error} = await client.from('bank_messages').insert({
      customer_id:customerId, subject, message, country:profile.country||null, is_read:false, admin_published:true
    });
    if (error) throw error;
    return Response.json({message:'Private note published to the selected customer.'});
  } catch (error) {
    return Response.json({error:error.message || 'The customer note could not be published.'},{status:400});
  }
};
