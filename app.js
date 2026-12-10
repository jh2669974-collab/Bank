(() => {
const $=id=>document.getElementById(id),cfg=window.BANK_CONFIG||{};
const regions={US:['United States','USD','$','en'],KR:['South Korea','KRW','₩','ko'],JP:['Japan','JPY','¥','ja'],TH:['Thailand','THB','฿','th'],EU:['European Union','EUR','€','en'],MX:['Mexico','MXN','$','es'],GB:['United Kingdom','GBP','£','en']};
let sb,current,profile,account,isAdmin=false,customers=[],channel=null,selectedRegion='US',selectedLanguage='en';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=s=>$('globalMessage').textContent=s||'';

let adminHoldTimer=null,adminHoldTriggered=false;
const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 const startAdminHold=e=>{e.preventDefault();adminHoldTriggered=false;clearTimeout(adminHoldTimer);adminHoldTimer=setTimeout(async()=>{
   adminHoldTriggered=true;
   if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
   view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');
   document.querySelectorAll('.tab').forEach((b,i)=>b.classList.toggle('active',i===0));
   $('authMessage').textContent='Administrator sign-in';
 },3000)};
 const stopAdminHold=()=>{clearTimeout(adminHoldTimer);adminHoldTimer=null};
 adminHoldButton.addEventListener('pointerdown',startAdminHold);
 ['pointerup','pointerleave','pointercancel'].forEach(ev=>adminHoldButton.addEventListener(ev,stopAdminHold));
 adminHoldButton.addEventListener('click',e=>{if(!adminHoldTriggered)e.preventDefault();adminHoldTriggered=false});
}


/* Block screen copying and browser text-selection menus. Copy is allowed only
   through an explicit .copy-button control. */
document.addEventListener('copy',e=>{if(!e.target.closest?.('.copy-button'))e.preventDefault()});
document.addEventListener('cut',e=>{if(!e.target.closest?.('.copy-button'))e.preventDefault()});
document.addEventListener('contextmenu',e=>{if(!e.target.closest?.('.copy-button'))e.preventDefault()});
document.addEventListener('selectstart',e=>{if(!e.target.closest?.('.copy-button'))e.preventDefault()});
document.addEventListener('click',async e=>{
 const b=e.target.closest?.('.copy-button'); if(!b)return;
 const target=$(b.dataset.copyTarget); if(!target)return;
 const value=target.textContent.trim(); if(!value)return;
 try{await navigator.clipboard.writeText(value);const old=b.textContent;b.textContent='Copied';setTimeout(()=>b.textContent=old,1400)}
 catch{say('Copy is unavailable in this browser.')}
});

const money=(v,c)=>{try{return new Intl.NumberFormat(selectedLanguage,{style:'currency',currency:c}).format(Number(v||0))}catch{return c+' '+Number(v||0).toFixed(2)}};
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','customerView','adminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerView','adminView'].includes(id))}
function showRegionPicker(){view('regionPicker')}
const regionBrandNames={US:'BANK · UNITED STATES',KR:'BANK · SOUTH KOREA',JP:'BANK · JAPAN',TH:'BANK · THAILAND',EU:'BANK · EUROPE',MX:'BANK · MEXICO',GB:'BANK · UNITED KINGDOM'};
function showBrandSplash(code){const splash=$('brandSplash');if(!splash)return Promise.resolve();const name=regionBrandNames[code]||'BANK';$('splashBrandName').textContent=name;$('splashBrandMark').textContent='BANK';$('splashBrandRegion').textContent=regions[code]?.[0]||'';document.body.dataset.region=code;splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');return new Promise(resolve=>setTimeout(()=>{splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');resolve()},5000))}
async function chooseRegion(code){selectedRegion=code;selectedLanguage=regions[code][3];document.body.dataset.region=code;document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('signupCountry').value=code;$('signupRegionLabel').textContent='Selected region: '+regions[code][0]+' · '+regions[code][1];$('regionPicker').classList.add('hidden');await showBrandSplash(code);view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');document.querySelectorAll('.tab').forEach((b,i)=>b.classList.toggle('active',i===0));$('authMessage').textContent='';setTimeout(()=>window.BANK_I18N?.apply(selectedLanguage),0)}

document.querySelectorAll('.region-choice').forEach(b=>b.addEventListener('click',()=>chooseRegion(b.dataset.region)));
const languageToggle=$('languageToggle'),languageMenu=$('languageMenu');
languageToggle?.addEventListener('click',()=>{
  const opening=languageMenu.classList.contains('hidden');
  languageMenu.classList.toggle('hidden',!opening);
  languageToggle.setAttribute('aria-expanded',String(opening));
});
document.querySelectorAll('[data-locale]').forEach(button=>button.addEventListener('click',()=>{
  const code=button.dataset.locale,region=regions[code]; if(!region)return;
  selectedLanguage=region[3];
  if(!current){selectedRegion=code;$('signupCountry').value=code;$('signupRegionLabel').textContent='Selected region: '+region[0]+' · '+region[1];}
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  languageMenu.classList.add('hidden');languageToggle.setAttribute('aria-expanded','false');
}));
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';showRegionPicker();return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('loginForm').classList.toggle('hidden',b.dataset.tab!=='login');$('signupForm').classList.toggle('hidden',b.dataset.tab!=='signup')});
$('logoutBtn').onclick=async()=>{current=null;await sb.auth.signOut({scope:'local'});showRegionPicker()};
async function uploadAvatar(id,file){if(!file)return null;if(file.size>5*1024*1024)throw Error('Photo must be 5 MB or smaller.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use a JPG, PNG or WebP photo.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=id+'/profile.'+ext;const {error}=await sb.storage.from('bank-avatars').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;return path}
async function photoUrl(path){if(!path)return '';const {data,error}=await sb.storage.from('bank-avatars').createSignedUrl(path,3600);return error?'':data.signedUrl}
async function ensureAccount(){const {data:{user}}=await sb.auth.getUser();if(!user)throw Error('Please sign in again.');const {data:p,error}=await sb.from('bank_profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw error;if(!p)throw Error('Your profile is not ready. Please contact the administrator.');const {error:ae}=await sb.rpc('bank_create_account');if(ae)throw ae;return {user,p}}
$('signupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Your BANK passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating your BANK account…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password'),options:{data:{full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob'),address:f.get('address'),country:selectedRegion}}});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(data.user.id,f.get('avatar'));const {error:pe}=await sb.from('bank_profiles').upsert({id:data.user.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;let welcomeEmailNotice='';const {data:{session}}=await sb.auth.getSession();if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:data.user.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}await showBrandSplash(selectedRegion);await load();if(welcomeEmailNotice)say(welcomeEmailNotice)}catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}};
$('loginForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);$('authMessage').textContent='Signing in…';const {error}=await sb.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error)$('authMessage').textContent=error.message};
async function load(){const {data:{user}}=await sb.auth.getUser();if(!user){current=null;showRegionPicker();return}try{const x=await ensureAccount();current=x.user;profile=x.p;selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);const {data:admin,error}=await sb.rpc('bank_is_admin');if(error)throw error;isAdmin=!!admin;if(isAdmin){view('adminView');await loadAdmin()}else{view('customerView');await loadCustomer()}setupRealtime()}catch(err){$('authMessage').textContent=err.message;view('authView')}}
async function loadAccount(){const {data,error}=await sb.from('bank_accounts').select('*').eq('user_id',current.id).maybeSingle();if(error)throw error;if(!data)throw Error('BANK account not found.');account=data;return data}
async function loadCustomer(){const a=await loadAccount(),r=regions[profile.country]||regions.US;$('hello').textContent='Welcome, '+(profile.full_name||'Customer');$('regionLabel').textContent=r[0];$('currencyLabel').textContent=a.currency;$('balance').textContent=money(a.balance,a.currency);$('holder').textContent=profile.full_name||'Customer';$('accountHolder').textContent=profile.full_name||'—';$('customerEmail').textContent=current.email||'';$('customerEmail2').textContent=current.email||'';$('customerRegion').textContent=r[0];$('accountRef').textContent=a.account_number||('BANK-'+a.id.slice(0,8).toUpperCase());$('profilePhoto').src=await photoUrl(profile.avatar_url)||'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="160" height="160"%3E%3Ccircle cx="80" cy="80" r="80" fill="%23e7eef7"/%3E%3C/svg%3E';const {data:t,error:te}=await sb.from('bank_activity').select('*').eq('account_id',a.id).order('created_at',{ascending:false}).limit(20);if(te)throw te;$('recipientCurrency').value=a.currency;
let activityHtml=(t||[]).map(x=>'<div class="activity-item"><b>'+esc(String(x.activity_type||'Activity').replaceAll('_',' '))+' · '+money(x.amount,a.currency)+'</b><div>'+esc(x.description||'BANK activity')+'</div><small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div>').join('');
const {data:requests,error:requestError}=await sb.from('bank_transfer_requests').select('recipient_bank_name,recipient_account_name,recipient_account_number,amount,currency,status,created_at').eq('sender_user_id',current.id).order('created_at',{ascending:false}).limit(20);
if(requestError)throw requestError;
activityHtml+=(requests||[]).map(q=>'<div class="activity-item"><b>Transfer request · '+money(q.amount,q.currency)+'</b><div>'+esc(q.recipient_bank_name)+' · '+esc(q.recipient_account_name)+' · '+esc(q.recipient_account_number)+'</div><small>'+esc(String(q.status||'').toUpperCase())+' · '+new Date(q.created_at).toLocaleString(selectedLanguage)+'</small></div>').join('');
$('activity').innerHTML=activityHtml||'No activity yet.';const {data:n,error:ne}=await sb.from('bank_announcements').select('*').eq('is_published',true).or('country_code.eq.ALL,country_code.eq.'+(profile.country||'US')).order('created_at',{ascending:false});if(ne)throw ne;$('announcements').innerHTML=(n||[]).map(x=>'<div class="activity-item"><b>'+esc(x.title)+'</b><p>'+esc(x.body||x.message||'')+'</p></div>').join('')||'No announcements.';await loadCustomerMessages()}
async function loadCustomerMessages(){const {data,error}=await sb.from('bank_messages').select('id,subject,message,is_read,created_at').eq('customer_id',current.id).order('created_at',{ascending:false}).limit(10);if(error)throw error;$('customerMessages').innerHTML=(data||[]).map(m=>'<div class="activity-item"><b>'+esc(m.subject)+'</b><div>'+esc(m.message)+'</div><small>'+new Date(m.created_at).toLocaleString(selectedLanguage)+' · '+(m.is_read?'Seen by administration':'Sent')+'</small></div>').join('')||'<p class="small">No messages sent yet.</p>'}
$('customerMessageForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),{error}=await sb.from('bank_messages').insert({customer_id:current.id,country:profile.country,subject:String(f.get('subject')).trim(),message:String(f.get('message')).trim()});if(error)return say(error.message);e.target.reset();say('Message sent to BANK administration.');await loadCustomerMessages()};
async function loadAdminMessages(){
 const {data,error}=await sb.rpc('bank_admin_message_list');if(error)throw error;
 $('adminMessages').innerHTML=(data||[]).map(m=>'<article class="message-card '+(m.status==='new'?'new':'')+'"><b>'+esc(m.full_name||'Customer')+'</b><div class="message-meta">'+esc(m.email||'')+' · '+esc(m.country||'')+' · '+new Date(m.created_at).toLocaleString()+'</div><h3>'+esc(m.subject)+'</h3><p>'+esc(m.message).replace(/\n/g,'<br>')+'</p><div class="message-meta">Status: '+esc(m.status)+'</div>'+(m.status==='new'?'<button type="button" class="primary" data-message-read="'+m.message_id+'">Mark as read</button>':'')+'</article>').join('')||'<p>No customer messages.</p>';
 document.querySelectorAll('[data-message-read]').forEach(b=>b.onclick=async()=>{const {error}=await sb.rpc('bank_admin_mark_message_read',{p_message_id:b.dataset.messageRead});if(error)say(error.message);else{say('Message marked as read.');await loadAdminMessages()}});
}
async function loadAdminTransfers(){
 const {data,error}=await sb.rpc('bank_admin_transfer_list');if(error)throw error;
 $('adminTransfers').innerHTML=(data||[]).map(t=>'<article class="message-card '+(t.status==='pending'?'new':'')+'"><b>'+esc(t.sender_name||'Customer')+'</b><div class="message-meta">'+esc(t.sender_email||'')+' · '+esc(t.sender_country||'')+' · '+new Date(t.created_at).toLocaleString()+'</div><p><b>Recipient bank:</b> '+esc(t.recipient_bank_name)+'<br><b>Account name:</b> '+esc(t.recipient_account_name)+'<br><b>Account number:</b> '+esc(t.recipient_account_number)+'<br><b>Recipient email:</b> '+esc(t.recipient_email)+'</p><div class="message-meta">'+money(t.amount,t.currency)+' · '+esc(String(t.status||'').toUpperCase())+'</div></article>').join('')||'<p>No transfer requests.</p>';
}
async function loadAdmin(){
 await loadAccount();$('adminCurrency').textContent=account.currency;$('adminBalance').textContent=money(account.balance,account.currency);
 const {data,error}=await sb.rpc('bank_admin_customer_list');if(error)throw error;customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<div class="activity-item"><b>'+esc(c.full_name)+'</b> · '+esc(c.email)+' · '+esc(c.country)+' · '+esc(c.currency)+' · '+money(c.balance,c.currency)+'</div>').join('')||'<p>No customers yet.</p>';
 $('creditCustomer').innerHTML=customers.map(c=>'<option value="'+c.account_id+'">'+esc(c.full_name)+' · '+esc(c.country)+' · '+esc(c.currency)+'</option>').join('');
 $('emailCustomer').innerHTML=customers.map(c=>'<option value="'+c.profile_id+'">'+esc(c.full_name)+' · '+esc(c.email)+'</option>').join('');
 const {data:n,error:ne}=await sb.from('bank_announcements').select('*').order('created_at',{ascending:false});if(ne)throw ne;
 $('adminAnnouncements').innerHTML=(n||[]).map(x=>'<div class="activity-item">'+esc(x.title)+' — '+esc(x.body||x.message||'')+'</div>').join('');
 await loadAdminMessages();await loadAdminTransfers();
}
function setupRealtime(){if(channel)sb.removeChannel(channel);channel=sb.channel('bank-live-'+current.id).on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts'},()=>current&&load().catch(e=>say(e.message))).on('postgres_changes',{event:'*',schema:'public',table:'bank_activity'},()=>current&&load().catch(e=>say(e.message))).on('postgres_changes',{event:'*',schema:'public',table:'bank_announcements'},()=>current&&load().catch(e=>say(e.message))).on('postgres_changes',{event:'*',schema:'public',table:'bank_messages'},()=>current&&load().catch(e=>say(e.message))).subscribe()}
$('changePhoto').onchange=async e=>{try{const path=await uploadAvatar(current.id,e.target.files[0]),{error}=await sb.from('bank_profiles').update({avatar_url:path}).eq('id',current.id);if(error)throw error;profile.avatar_url=path;await loadCustomer();$('photoMessage').textContent='Profile photo updated.'}catch(err){$('photoMessage').textContent=err.message}};
$('transferForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const {error}=await sb.rpc('bank_submit_transfer_request',{p_recipient_bank_name:f.get('recipient_bank_name'),p_recipient_account_name:f.get('recipient_account_name'),p_recipient_account_number:f.get('recipient_account_number'),p_recipient_email:f.get('recipient_email'),p_recipient_currency:f.get('recipient_currency'),p_amount:Number(f.get('amount'))});if(error)throw error;say('Transfer request submitted. Status: pending. No funds moved.');e.target.reset();await loadCustomer()}catch(err){say(err.message)}};
$('adminDepositForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),{error}=await sb.rpc('bank_admin_deposit',{p_amount:Number(f.get('amount'))});say(error?.message||'Deposit recorded.');if(!error){e.target.reset();await loadAdmin()}};
$('creditForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const {data,error}=await sb.rpc('bank_admin_credit',{p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),p_reference:f.get('reference')||null});if(error)throw error;say('Credit recorded.');const chosen=customers.find(c=>c.account_id===f.get('account_id'));if(chosen&&data?.[0]){try{await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,amount:Number(f.get('amount')),currency:data[0].currency,balance:data[0].balance,reference:data[0].reference})}catch(mailError){say('Credit saved; email alert could not be sent: '+mailError.message)}}e.target.reset();await loadAdmin()}catch(err){say(err.message)}};
$('createCustomerForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Administrator sign-in expired.');const response=await fetch('/.netlify/functions/create-customer',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(Object.fromEntries(['full_name','email','phone','dob','address','country'].map(k=>[k,f.get(k)])))});const result=await response.json();if(!response.ok)throw Error(result.error||'Customer could not be created.');say(result.message||'Customer created.');e.target.reset();await loadAdmin()}catch(err){say(err.message)}};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};
$('announcementForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),body=String(f.get('body')),{error}=await sb.from('bank_announcements').insert({title:f.get('title'),body,message:body,country_code:'ALL',language:selectedLanguage,language_code:selectedLanguage,is_published:true,created_by:current.id});say(error?.message||'Announcement published.');if(!error){e.target.reset();await loadAdmin()}};
$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='BANK password saved.';$('setPasswordForm').classList.add('hidden');await load()};
sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.add('hidden');document.querySelector('.tabs').classList.add('hidden');$('setPasswordForm').classList.remove('hidden')}else if(event==='SIGNED_OUT')showRegionPicker();else if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))setTimeout(load,0)});
sb.auth.signOut({scope:'local'}).finally(showRegionPicker);
let wasHidden=false;document.addEventListener('visibilitychange',async()=>{if(document.hidden){if(document.activeElement?.type==='file')return;wasHidden=true;if(current){current=null;await sb.auth.signOut({scope:'local'})}}else if(wasHidden){wasHidden=false;current=null;await sb.auth.signOut({scope:'local'});showRegionPicker()}});
window.addEventListener('pageshow',e=>{if(e.persisted)sb.auth.signOut({scope:'local'}).finally(showRegionPicker)});
})();