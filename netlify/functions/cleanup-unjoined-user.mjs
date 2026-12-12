import {createClient} from '@supabase/supabase-js';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const token=(request.headers.get('authorization')||'').replace(/^Bearer\\s+/i,'').trim();
    if(!token) throw new Error('Sign-in required.');
    const env=process.env;
    if(!env.SUPABASE_URL||!env.BANK_SUPABASE_SERVICE_ROLE_KEY) throw new Error('Server Supabase settings are incomplete.');
    const client=createClient(env.SUPABASE_URL,env.BANK_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error:authError}=await client.auth.getUser(token);
    if(authError||!user) throw new Error('Your session is invalid.');
    const {data:membership,error:membershipError}=await client.from('bank_customer_tenants').select('customer_id').eq('customer_id',user.id).maybeSingle();
    if(membershipError) throw membershipError;
    if(membership) throw new Error('This account has already joined an administrator workspace and cannot be auto-removed.');
    const {data:accounts,error:accountError}=await client.from('bank_accounts').select('id').eq('user_id',user.id).limit(1);
    if(accountError) throw accountError;
    if(accounts?.length) throw new Error('This account already has account records and cannot be auto-removed.');
    const {error:profileError}=await client.from('bank_profiles').delete().eq('id',user.id);
    if(profileError) throw profileError;
    const {error:deleteError}=await client.auth.admin.deleteUser(user.id);
    if(deleteError) throw deleteError;
    return Response.json({message:'Unlinked signup removed so you can retry with a valid invitation code.'});
  } catch(error) {
    return Response.json({error:error.message||'The incomplete signup could not be removed.'},{status:400});
  }
};
