import {requireAdmin} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const {client,user} = await requireAdmin(request, process.env);
    const {data:memberships,error:membershipError}=await client.from('bank_customer_tenants').select('customer_id').eq('admin_id',user.id);
    if(membershipError) throw membershipError;
    const ids=(memberships||[]).map(row=>row.customer_id);
    if(!ids.length) return Response.json({created_count:0,created:[]});
    const [{data:profiles,error:profileError},{data:accounts,error:accountError}]=await Promise.all([
      client.from('bank_profiles').select('id,country').in('id',ids),
      client.from('bank_accounts').select('user_id').in('user_id',ids)
    ]);
    if(profileError) throw profileError;
    if(accountError) throw accountError;
    const existing=new Set((accounts||[]).map(row=>row.user_id).filter(Boolean));
    const missing=(profiles||[]).filter(profile=>!existing.has(profile.id));
    const created=[];
    for(const profile of missing){
      const {data,error}=await client.rpc('bank_admin_create_account',{p_user_id:profile.id});
      if(error) throw new Error('Could not initialize a customer account: '+error.message);
      created.push({user_id:profile.id,account_id:data,country:profile.country});
    }
    return Response.json({created_count:created.length,created});
  }catch(error){return Response.json({error:error.message||'Customer account check failed.'},{status:400})}
};