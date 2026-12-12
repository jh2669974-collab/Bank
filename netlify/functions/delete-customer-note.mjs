import {requireAdminCustomer} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const body = await request.json();
    const noteId = String(body.note_id || '');
    const customerId = String(body.customer_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(noteId)) throw new Error('Invalid note.');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(customerId)) throw new Error('Invalid account.');
    const {client} = await requireAdminCustomer(request, process.env, customerId);
    const {data,error} = await client.from('bank_messages').delete()
      .eq('id',noteId).eq('customer_id',customerId).eq('admin_published',true).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('The published note was not found or was already deleted.');
    return Response.json({message:'Published note deleted.'});
  } catch (error) {
    return Response.json({error:error.message || 'The note could not be deleted.'},{status:400});
  }
};
