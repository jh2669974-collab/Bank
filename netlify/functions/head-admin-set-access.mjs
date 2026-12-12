import {requireHeadAdmin} from './lib/auth.mjs';

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const {client}=await requireHeadAdmin(request,process.env);
    const body=await request.json();
    const adminId=String(body.admin_id||'');
    const action=String(body.action||'');
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(adminId)) throw new Error('Invalid administrator account.');
    if(!['lock','unlock'].includes(action)) throw new Error('Choose lock or unlock.');
    const {data:head,error:headError}=await client.from('bank_head_admins').select('user_id').eq('user_id',adminId).maybeSingle();
    if(headError) throw headError;
    if(head) throw new Error('The Head Administrator account cannot be locked.');
    const {data:member,error:memberError}=await client.from('bank_admins').select('user_id').eq('user_id',adminId).maybeSingle();
    if(memberError||!member) throw new Error('Administrator account not found.');
    const locked=action==='lock';
    const {error}=await client.from('bank_admin_access_controls').upsert({
      admin_id:adminId,access_locked:locked,free_access:action==='unlock',updated_at:new Date().toISOString()
    },{onConflict:'admin_id'});
    if(error) throw error;
    return Response.json({success:true,access_locked:locked,free_access:action==='unlock',message:locked?'Administrator locked. Payment is required to regain access.':'Administrator unlocked with free access.'});
  } catch(error) {
    return Response.json({error:error.message||'Administrator access could not be changed.'},{status:403});
  }
};
