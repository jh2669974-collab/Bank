import {requireAdminCustomer} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const body = await request.json();
    const customerId = String(body.customer_id || '');
    const {client, user:adminUser} = await requireAdminCustomer(request, process.env, customerId);

    // Remove dependent rows before deleting the Auth identity. The live foreign
    // keys from bank_transactions to bank_accounts and auth.users do not cascade.
    const {data:accounts,error:accountLookupError} = await client
      .from('bank_accounts').select('id').or('user_id.eq.'+customerId+',customer_id.eq.'+customerId);
    if (accountLookupError) throw accountLookupError;
    const accountIds = (accounts || []).map(row => row.id);

    const deletions = [
      client.from('bank_transactions').delete().eq('customer_id', customerId),
      client.from('bank_transfer_requests').delete().eq('sender_user_id', customerId),
      client.from('bank_messages').delete().eq('customer_id', customerId),
    ];
    for (const operation of deletions) {
      const {error} = await operation;
      if (error) throw error;
    }

    if (accountIds.length) {
      const {error:transactionError} = await client.from('bank_transactions').delete().in('account_id', accountIds);
      if (transactionError) throw transactionError;
      const {error:activityError} = await client.from('bank_activity').delete().in('account_id', accountIds);
      if (activityError) throw activityError;
      const {error:requestError} = await client.from('bank_transfer_requests').delete().in('sender_account_id', accountIds);
      if (requestError) throw requestError;
    }

    const {error:accountsError} = await client.from('bank_accounts').delete().or('user_id.eq.'+customerId+',customer_id.eq.'+customerId);
    if (accountsError) throw accountsError;

    const {error:profileError} = await client.from('bank_profiles').delete().eq('id', customerId);
    if (profileError) throw profileError;

    // Keep the tenant mapping until identity deletion succeeds; its FK may
    // cascade the mapping as part of successful Auth deletion.
    const {error:authDeleteError} = await client.auth.admin.deleteUser(customerId);
    if (authDeleteError) throw authDeleteError;

    const {error:tenantError} = await client.from('bank_customer_tenants')
      .delete().eq('customer_id', customerId).eq('admin_id', adminUser.id);
    if (tenantError) throw tenantError;

    return Response.json({message:'Customer login revoked and customer records removed.'});
  } catch (error) {
    return Response.json({error:error.message || 'Customer account could not be deleted.'},{status:400});
  }
};
