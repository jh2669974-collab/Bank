import {requireAdmin} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const {client} = await requireAdmin(request, process.env);
    const body = await request.json();
    const requestId = String(body.request_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) throw new Error('Invalid history item.');
    const {data,error} = await client.from('bank_transfer_requests').delete().eq('id',requestId).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('History item was not found or was already deleted.');
    return Response.json({message:'History item deleted.'});
  } catch (error) {
    return Response.json({error:error.message || 'History item could not be deleted.'},{status:400});
  }
};
