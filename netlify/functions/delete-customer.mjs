import {requireAdminCustomer} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const body = await request.json();
    const customerId = String(body.customer_id || '');
    const {client, user:adminUser} = await requireAdminCustomer(request, process.env, customerId);

    // Remove the Auth identity first so the customer cannot start a new login.
    // The tenant link is retained until cleanup finishes, allowing a safe retry
    // if any dependent-record deletion fails.
    const {error:authDeleteError} = await client.auth.admin.deleteUser(customerId);
    if (authDeleteError) throw authDeleteError;

    const {data:accounts,error:accountLookupError} = await client
      .from('bank_accounts').select('id').eq('user_id', customerId);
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
      const {error:activityError} = await client.from('bank_activity').delete().in('account_id', accountIds);
      if (activityError) throw activityError;
      const {error:accountTransactionsError} = await client.from('bank_transactions').delete().in('account_id', accountIds);
      if (accountTransactionsError) throw accountTransactionsError;
    }

    const {error:accountsError} = await client.from('bank_accounts').delete().eq('user_id', customerId);
    if (accountsError) throw accountsError;

    const {error:tenantError} = await client.from('bank_customer_tenants')
      .delete().eq('customer_id', customerId).eq('admin_id', adminUser.id);
    if (tenantError) throw tenantError;

    const {error:profileError} = await client.from('bank_profiles').delete().eq('id', customerId);
    if (profileError) throw profileError;

    return Response.json({message:'Customer login revoked and customer records removed.'});
  } catch (error) {
    return Response.json({error:error.message || 'Customer account could not be deleted.'},{status:400});
  }
};
