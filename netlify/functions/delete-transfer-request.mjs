import {requireAdminCustomer} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const body = await request.json();
    const requestId = String(body.request_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) throw new Error('Invalid history item.');
    const {client} = await (async()=>{ const {data,error}=await (await import('./lib/auth.mjs')).getAuthenticatedUser(request,process.env); if(error)throw error; const {data:row,error:rowError}=await data.client.from('bank_transfer_requests').select('sender_user_id').eq('id',requestId).maybeSingle(); if(rowError||!row)throw new Error('History item was not found.'); return requireAdminCustomer(request,process.env,row.sender_user_id); })();
    const {data,error} = await client.from('bank_transfer_requests').delete().eq('id',requestId).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('History item was not found or was already deleted.');
    return Response.json({message:'History item deleted.'});
  } catch (error) {
    return Response.json({error:error.message || 'History item could not be deleted.'},{status:400});
  }
};
