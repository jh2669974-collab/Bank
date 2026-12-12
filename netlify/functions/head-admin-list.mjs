import {requireHeadAdmin} from './lib/auth.mjs';

export default async request => {
  if(request.method!=='GET') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const {client}=await requireHeadAdmin(request,process.env);
    const [{data:admins,error:adminError},{data:subs,error:subError},{data:controls,error:controlError},{data:tenants,error:tenantError}] = await Promise.all([
      client.from('bank_admins').select('user_id'),
      client.from('bank_admin_subscriptions').select('admin_id,expires_at'),
      client.from('bank_admin_access_controls').select('admin_id,access_locked,free_access'),
      client.from('bank_customer_tenants').select('admin_id')
    ]);
    if(adminError||subError||controlError||tenantError) throw adminError||subError||controlError||tenantError;
    const users=[];
    for(let page=1;page<=20;page++){
      const {data,error}=await client.auth.admin.listUsers({page,perPage:1000});
      if(error) throw error;
      users.push(...(data.users||[]));
      if((data.users||[]).length<1000) break;
    }
    const userById=new Map(users.map(u=>[u.id,u]));
    const subById=new Map((subs||[]).map(x=>[x.admin_id,x]));
    const controlById=new Map((controls||[]).map(x=>[x.admin_id,x]));
    const counts=new Map();
    for(const row of tenants||[]) counts.set(row.admin_id,(counts.get(row.admin_id)||0)+1);
    const {data:headAdmins,error:headError}=await client.from('bank_head_admins').select('user_id');
    if(headError) throw headError;
    const headIds=new Set((headAdmins||[]).map(x=>x.user_id));
    const rows=(admins||[]).filter(a=>!headIds.has(a.user_id)).map(a=>{
      const user=userById.get(a.user_id),sub=subById.get(a.user_id),control=controlById.get(a.user_id);
      const locked=!!control?.access_locked,free=!!control?.free_access;
      const expiry=sub?.expires_at||null;
      const paidActive=!!expiry&&new Date(expiry).getTime()>Date.now();
      return {admin_id:a.user_id,email:user?.email||'',created_at:user?.created_at||null,customer_count:counts.get(a.user_id)||0,access_locked:locked,free_access:free,expires_at:expiry,access_active:!locked&&(free||paidActive)};
    });
    return Response.json({administrators:rows});
  } catch(error) {
    return Response.json({error:error.message||'Could not load administrator accounts.'},{status:403});
  }
};
