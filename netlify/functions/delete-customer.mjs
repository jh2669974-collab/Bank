import {requireAdminCustomer} from './lib/auth.mjs';

export default async request => {
  if (request.method !== 'POST') return Response.json({error:'Method not allowed.'},{status:405});
  let client=null;
  let customerId='';
  let wasBanned=false;
  try {
    const body=await request.json();
    customerId=String(body.customer_id||'');
    const authorized=await requireAdminCustomer(request,process.env,customerId);
    client=authorized.client;
    const adminUser=authorized.user;

    // Block sign-in before removing data. The database cleanup itself is one
    // transaction inside the service-only RPC below.
    const {error:banError}=await client.auth.admin.updateUserById(customerId,{ban_duration:'876000h'});
    if(banError) throw banError;
    wasBanned=true;

    const {error:cleanupError}=await client.rpc('bank_admin_delete_customer',{
      p_admin_id:adminUser.id,
      p_customer_id:customerId
    });
    if(cleanupError) {
      // Restore access only when the database transaction did not complete.
      const {error:unbanError}=await client.auth.admin.updateUserById(customerId,{ban_duration:'none'});
      if(unbanError) throw new Error('Customer data was not removed, but sign-in remains blocked because access could not be restored. '+cleanupError.message);
      wasBanned=false;
      throw cleanupError;
    }

    // Avatar paths are deterministic: <customer UUID>/profile.<extension>.
    // Remove through the Storage API, never by deleting storage.objects rows.
    const {error:avatarError}=await client.storage.from('bank-avatars').remove([
      customerId+'/profile.jpg',
      customerId+'/profile.png',
      customerId+'/profile.webp'
    ]);
    if(avatarError) {
      throw new Error('Customer records were removed and sign-in remains blocked, but the profile photo could not be removed. '+avatarError.message);
    }

    const {error:authDeleteError}=await client.auth.admin.deleteUser(customerId);
    if(authDeleteError) {
      throw new Error('Customer records and profile photo were removed and sign-in remains blocked, but the login identity could not be deleted. '+authDeleteError.message);
    }
    wasBanned=false;
    return Response.json({message:'Customer login, profile photo and assigned customer records have been removed.'});
  } catch(error) {
    return Response.json({error:error.message||'Customer account could not be deleted.',sign_in_blocked:wasBanned},{status:400});
  }
};
