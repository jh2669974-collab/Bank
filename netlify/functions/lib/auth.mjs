import {createClient} from '@supabase/supabase-js';

export function bearerToken(request) {
  return (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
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

export async function requireAdmin(request, env) {
  const result = await getAuthenticatedUser(request, env);
  const {data:membership,error} = await result.client.from('bank_admins')
    .select('user_id').eq('user_id',result.user.id).maybeSingle();
  if (error || !membership) throw new Error('Administrator access required.');
  return result;
}
