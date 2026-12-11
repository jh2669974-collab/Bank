import {requireAdminCustomer} from './lib/auth.mjs';

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const body=await request.json();
    const customerId=String(body.customer_id||'');
    const {client}=await requireAdminCustomer(request,process.env,customerId);
    const {data:accounts,error:accountError}=await client.from('bank_accounts').select('id').eq('user_id',customerId);
    if(accountError) throw accountError;
    const accountIds=(accounts||[]).map(row=>row.id);
    if(accountIds.length){
      const {error:txCustomerError}=await client.from('bank_transactions').delete().eq('customer_id',customerId);
      if(txCustomerError) throw txCustomerError;
      const {error:txAccountError}=await client.from('bank_transactions').delete().in('account_id',accountIds);
      if(txAccountError) throw txAccountError;
      const {error:activityError}=await client.from('bank_activity').delete().in('account_id',accountIds);
      if(activityError) throw activityError;
    }
    const {error:deleteError}=await client.auth.admin.deleteUser(customerId);
    if(deleteError) throw deleteError;
    return Response.json({message:'Customer account and related records deleted.'});
  } catch(error) {
    return Response.json({error:error.message||'Customer account could not be deleted.'},{status:400});
  }
};