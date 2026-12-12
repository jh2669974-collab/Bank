import {createClient} from '@supabase/supabase-js';

export function bearerToken(request) {
  return (request.headers.get('authorization') || '').replace(/^Bearer\\s+/i, '').trim();
}

export async function getAuthenticatedUser(request, env) {
  const token = bearerToken(request);
  if (!token) throw new Error('Sign-in required.');
  const client = createClient(env.SUPABASE_URL, env.BANK_SUPABASE_SERVICE_ROLE_KEY, {
    auth: {persistSession:false, autoRefreshToken:false}
  });
  const {data:{user},error} = await client.auth.getUser(token);
  if (error || !user) throw new Error('Your session is invalid. Please sign in again.');
  return {client,user,token};
}

export async function requireAdminMembership(request, env) {
  const result = await getAuthenticatedUser(request, env);
  const {data:membership,error} = await result.client.from('bank_admins')
    .select('user_id').eq('user_id',result.user.id).maybeSingle();
  if (error || !membership) throw new Error('Administrator account required.');
  return result;
}

export async function requireAdmin(request, env) {
  const result = await requireAdminMembership(request, env);
  const {data:subscription,error} = await result.client.from('bank_admin_subscriptions')
    .select('expires_at').eq('admin_id',result.user.id).maybeSingle();
  if (error || !subscription || new Date(subscription.expires_at).getTime() <= Date.now()) {
    throw new Error('Administrator access has expired. Renew for ₦10,000 to continue.');
  }
  return result;
}

export async function requireAdminCustomer(request, env, customerId) {
  const result = await requireAdmin(request, env);
  if (!customerId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(customerId)) {
    throw new Error('Invalid customer account.');
  }
  const {data:membership,error} = await result.client.from('bank_customer_tenants')
    .select('customer_id').eq('customer_id',customerId).eq('admin_id',result.user.id).maybeSingle();
  if (error || !membership) throw new Error('This customer is not in your administrator workspace.');
  return result;
}
