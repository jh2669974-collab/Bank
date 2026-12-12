(() => {
const $=id=>document.getElementById(id),cfg=window.BANK_CONFIG||{};
const regions={US:['United States','USD','$','en'],KR:['South Korea','KRW','₩','ko'],JP:['Japan','JPY','¥','ja'],TH:['Thailand','THB','฿','th'],EU:['European Union','EUR','€','en'],MX:['Mexico','MXN','$','es'],GB:['United Kingdom','GBP','£','en']};
let sb,current,profile,account,isAdmin=false,adminLoginRequested=false,customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Private access');
 adminHoldButton.title='Private access';
 adminHoldButton.addEventListener('click',async()=>{
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  adminLoginRequested=true;
  view('authView');
  $('loginForm').classList.remove('hidden');
  $('loginEmailLabel').classList.remove('hidden');
  $('loginForm').elements.email.value='';
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.remove('hidden');
  $('signupForm').classList.add('hidden');
  $('adminSignupForm').classList.add('hidden');
  $('setPasswordForm').classList.add('hidden');
  document.querySelector('.tabs')?.classList.add('hidden');
  $('authMessage').textContent='Private sign-in. Use your authorized email and BANK password.';
 });
}


/* Keep ordinary text and form-field selection available for accessibility.
   Explicit copy controls still provide one-tap copying where present. */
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
function showRegionPicker(){view('regionPicker');if(languageToggle)languageToggle.hidden=false}
const regionBrandNames={US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
const regionBrandLogos={US:'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg',KR:'https://upload.wikimedia.org/wikipedia/commons/d/d4/KB_logo.svg',JP:'https://upload.wikimedia.org/wikipedia/commons/b/b2/Mitsubishi_UFJ_Financial_Group.svg',TH:'https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg',EU:'https://upload.wikimedia.org/wikipedia/commons/7/73/Revolut_logo.svg',MX:'https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg',GB:'https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg'};
const regionServiceMenus={
US:['Business','Credit cards','Checking accounts','Travel','Savings','Home loans','Auto loans','Investing','Commercial banking','Schedule a meeting','Free credit score','Account support'],
KR:['계좌 조회','계좌 이체','공과금 납부','금융상품','외환','뱅킹관리','카드','자산관리','부동산','퇴직연금','전체 서비스','고객센터'],
JP:['口座一覧','振込・振替','税金・各種払込','普通預金','定期預金','外貨預金','クレジットカード','デビットカード','スマートフォンアプリ','ATMサービス','資産運用','各種お手続き'],
TH:['Accounts','Debit cards','Credit cards','Personal loans','Home loans','Auto loans','Mutual funds','Insurance','International transfers','K PLUS','Foreign exchange','Promotions'],
EU:['Accounts','Cards','Payments','Transfers','Savings','Investments','Credit and loans','Cash withdrawals','Travel','Insurance','Statements','Help and support'],
MX:['Accounts and cards','Savings and investments','Loans and mortgages','Insurance','Digital services','Payments','Transfers','Statements','Branches','Promotions','Security','Customer support'],
GB:['Current accounts','Savings accounts','International services','Credit cards','Personal loans','Mortgages','Investing','Insurance','Mobile banking','Online banking','Fraud and security','Help and support']
};
function applyRegionBrand(code){const bankName=regionBrandNames[code]||'BANK';const logo=regionBrandLogos[code]||'';const region=regions[code]?.[0]||'';[['splashBankLogo','splash'],['dashboardBankLogo','dashboard'],['authBankLogo','account'],['topbarBankLogo','topbar']].forEach(([id])=>{const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';}});if($('topbarBankName'))$('topbarBankName').textContent='FAST';if($('dashboardBankName'))$('dashboardBankName').textContent='FAST';if($('authBankName'))$('authBankName').textContent='FAST';if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region;const serviceGrid=$('previewServiceGrid');if(serviceGrid){serviceGrid.innerHTML=(regionServiceMenus[code]||regionServiceMenus.US).map((label,i)=>'<button type="button" class="preview-service" data-fun-service="'+i+'"><span>▦</span><b>'+esc(label)+'</b><small>Open service</small></button>').join('');serviceGrid.querySelectorAll('[data-fun-service]').forEach(button=>button.addEventListener('click',()=>{const label=button.querySelector('b')?.textContent||'Service';$('serviceNoticeTitle').textContent=label;$('serviceNoticeMessage').textContent=label+' is available in your FAST fun-bank workspace. This feature is part of your FAST fun-bank account.';$('serviceNoticeModal').classList.remove('hidden')}));}return {bankName,logo,region};}
async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent=brand.bankName;
 $('splashBrandRegion').textContent=brand.region;
 document.body.dataset.region=code;
 // Wait for the selected bank logo to load before showing the opening screen.
 // This prevents the FAST splash from appearing with an empty/broken logo slot.
 const preload=new Image();preload.decoding='sync';
 let timedOut=false;
 const logoReady=new Promise(resolve=>{
  let settled=false;const finish=()=>{if(settled)return;settled=true;resolve()};
  preload.onload=finish;preload.onerror=finish;setTimeout(()=>{timedOut=true;finish()},3500);
 });
 preload.src=brand.logo;
 if(preload.complete)await Promise.resolve();
 else await logoReady;
 const logoFailed=!timedOut&&preload.naturalWidth===0;
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(!img)return;
  img.alt=brand.bankName+' logo';
  img.dataset.logoFailed=logoFailed?'true':'false';
  img.style.visibility=logoFailed?'hidden':'visible';
  img.onload=()=>{img.style.visibility='visible';img.dataset.logoFailed='false'};
  img.onerror=()=>{img.style.visibility='hidden';img.dataset.logoFailed='true'};
 });
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 await new Promise(resolve=>setTimeout(resolve,1800));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const saved=localStorage.getItem('bankLoginEmail')||'';const email=$('loginForm').elements.email;const label=$('loginEmailLabel');if(saved){email.value=saved;label.classList.add('hidden')}else{email.value='';label.classList.remove('hidden')}}
async function chooseRegion(code){selectedRegion=code;selectedLanguage=regions[code][3];localStorage.setItem('bankSelectedRegion',code);document.body.dataset.region=code;document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('signupCountry').value=code;$('signupRegionLabel').textContent='Selected region: '+regions[code][0]+' · '+regions[code][1];$('authRegionLabel').textContent='Selected language and region: '+regions[code][0]+' · '+regions[code][1];$('regionPicker').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;await showBrandSplash(code);view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent='';setTimeout(()=>window.BANK_I18N?.apply(selectedLanguage),0)}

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
  if(!current){selectedRegion=code;$('signupCountry').value=code;$('signupRegionLabel').textContent='Selected region: '+region[0]+' · '+region[1];$('authRegionLabel').textContent='Selected region: '+region[0]+' · '+region[1];}
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  languageMenu.classList.add('hidden');languageToggle.setAttribute('aria-expanded','false');
}));
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';showRegionPicker();return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('authMessage').textContent=''};
$('createAdminAccountBtn').onclick=()=>{$('loginForm').classList.add('hidden');$('adminSignupForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');$('authMessage').textContent=''};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''};
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('logoutBtn').onclick=async()=>{current=null;await sb.auth.signOut({scope:'local'});showRegionPicker()};
async function uploadAvatar(id,file){if(!file)return null;if(file.size>5*1024*1024)throw Error('Photo must be 5 MB or smaller.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use a JPG, PNG or WebP photo.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=id+'/profile.'+ext;const {error}=await sb.storage.from('bank-avatars').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;return path}
async function photoUrl(path){if(!path)return '';const {data,error}=await sb.storage.from('bank-avatars').createSignedUrl(path,3600);return error?'':data.signedUrl}
async function ensureAccount(){const {data:{user}}=await sb.auth.getUser();if(!user)throw Error('Please sign in again.');const {data:p,error}=await sb.from('bank_profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw error;if(!p)throw Error('Your profile setup is incomplete. Please try again later.');const {error:ae}=await sb.rpc('bank_create_account');if(ae)throw ae;return {user,p}}
$('signupForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Your FAST passwords do not match.';
 if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';
 $('authMessage').textContent='Creating your FAST account…';
 try{
  const {data:{user:existingUser}}=await sb.auth.getUser();let signupUser=existingUser;let createdNewUser=false;
  if(!signupUser){const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password'),options:{data:{full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob'),address:f.get('address'),country:selectedRegion}}});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');signupUser=data.user;createdNewUser=true;}
  if(String(signupUser.email||'').toLowerCase()!==String(f.get('email')||'').trim().toLowerCase())throw Error('Sign out before creating a different customer account.');
  const {data:joinedAdmin,error:joinError}=await sb.rpc('bank_join_with_code',{p_code:String(f.get('admin_code')||'').trim()});
  if(joinError||!joinedAdmin){
    if(createdNewUser){const {data:{session}}=await sb.auth.getSession();if(session){await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+session.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});}}
    if(joinError)throw joinError;
    throw Error('The administrator code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  let welcomeEmailNotice='';const {data:{session}}=await sb.auth.getSession();
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError)throw adminError;adminJoinCode=String(code||'');localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const email=String(f.get('email')||localStorage.getItem('bankLoginEmail')||'').trim().toLowerCase();if(!email){$('authMessage').textContent='Enter your email once on this device, then future logins can use only your password.';return}$('authMessage').textContent='Signing in…';const {error}=await sb.auth.signInWithPassword({email,password:f.get('password')});if(error){$('authMessage').textContent=error.message;return}localStorage.setItem('bankLoginEmail',email);};
$('forgotPasswordBtn').onclick=async()=>{const email=$('loginForm').elements.email.value.trim()||localStorage.getItem('bankLoginEmail')||'';if(!email){$('authMessage').textContent='Enter your account email first.';return} $('authMessage').textContent='Sending password reset email…';const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://bank-95d5.netlify.app/'});$('authMessage').textContent=error?'Password reset could not be sent: '+error.message:'If this email belongs to a BANK account, a password reset link has been sent.'};
async function load(){const {data:{user}}=await sb.auth.getUser();if(!user){current=null;showRegionPicker();return}try{current=user;localStorage.setItem('bankLoginEmail',String(user.email||''));const {data:admin,error}=await sb.rpc('bank_is_admin');if(error)throw error;isAdmin=!!admin;if(adminLoginRequested&&!isAdmin){adminLoginRequested=false;current=null;await sb.auth.signOut({scope:'local'});view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('authMessage').textContent='This account is not an administrator.';return}if(isAdmin){selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';if(languageToggle)languageToggle.hidden=true;document.body.dataset.region=selectedRegion;await showBrandSplash(selectedRegion);document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);adminLoginRequested=false;view('adminView');await loadAdmin();setupRealtime();return}const x=await ensureAccount();current=x.user;profile=x.p;selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';localStorage.setItem('bankSelectedRegion',selectedRegion);if(languageToggle)languageToggle.hidden=true;document.body.dataset.region=selectedRegion;await showBrandSplash(selectedRegion);document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);if(adminLoginRequested&&!isAdmin){adminLoginRequested=false;current=null;await sb.auth.signOut({scope:'local'});view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');document.querySelector('.tabs')?.classList.add('hidden');$('authMessage').textContent='This account is not authorized for private access.';return}if(isAdmin)adminLoginRequested=false;if(isAdmin){view('adminView');await loadAdmin()}else{view('customerView');await loadCustomer()}setupRealtime()}catch(err){$('authMessage').textContent=err.message;view('authView')}}
async function loadAccount(){const {data,error}=await sb.from('bank_accounts').select('*').eq('user_id',current.id).maybeSingle();if(error)throw error;if(!data)throw Error('BANK account not found.');account=data;return data}
async function loadCustomer(){
 const a=await loadAccount(),r=regions[profile.country]||regions.US;
 $('hello').textContent=profile.full_name||'Account holder';
 $('regionLabel').textContent=r[0];
 $('currencyLabel').textContent=a.currency;
 $('balance').textContent=money(a.balance,a.currency);
 $('accountHolder').textContent=profile.full_name||'—';
 $('customerEmail2').textContent=current.email||'—';
 $('customerRegion').textContent=r[0];
 $('accountRef').textContent=a.account_number||('BANK-'+a.id.slice(0,8).toUpperCase());
 $('profilePhoto').src=await photoUrl(profile.avatar_url)||'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64"%3E%3Ccircle cx="32" cy="32" r="32" fill="%23e7eef7"/%3E%3C/svg%3E';
 $('recipientCurrency').innerHTML='<option value="'+esc(a.currency)+'">'+esc(a.currency)+'</option>';$('recipientCurrency').value=a.currency;$('depositCurrencyLabel').textContent=a.currency;
 const {data:t,error:te}=await sb.from('bank_activity').select('*').eq('account_id',a.id).order('created_at',{ascending:false}).limit(30);
 if(te)throw te;
 const {data:requests,error:requestError}=await sb.from('bank_transfer_requests').select('recipient_bank_name,recipient_account_name,recipient_account_number,amount,currency,recipient_currency,status,created_at').eq('sender_user_id',current.id).order('created_at',{ascending:false}).limit(30);
 if(requestError)throw requestError;
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')).map(x=>{const kind=String(x.activity_type||'Activity').replaceAll('_',' ');const description=/credit/i.test(kind)?'Account credit recorded':(x.description||'');return '<div class="activity-item"><div class="activity-line"><span class="activity-symbol">'+(/deposit|refund/.test(String(kind))?'＋':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b><small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong>'+money(x.amount,a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</div>'}).join('');
 const requestHtml=(requests||[]).map(q=>'<div class="activity-item"><div class="activity-line"><span class="activity-symbol">↗</span><div class="activity-copy"><b>International transfer request</b><small>'+new Date(q.created_at).toLocaleString(selectedLanguage)+'</small></div><strong>'+money(q.amount,q.currency)+'</strong></div><p>'+esc(q.recipient_bank_name)+' · '+esc(q.recipient_account_name)+' · '+esc(q.recipient_account_number)+' · <span>recipient currency</span> '+esc(q.recipient_currency||q.currency)+'</p><small class="status-text">'+esc(String(q.status||'').toUpperCase())+'</small></div>').join('');
 $('activity').innerHTML=activityHtml+requestHtml||'No activity yet.';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('refundForm').reset();$('emailForm').reset();$('customerNoteForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';$('refundCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadSelectedCustomerTransfers(c.profile_id).catch(err=>say(err.message));loadSelectedCustomerNotes(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer account and all its account records and history? The customer will no longer be able to sign in.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{await callBankFunction('delete-customer',{customer_id:selectedAdminCustomer.profile_id});selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
async function loadSelectedCustomerNotes(customerId){
 const {data,error}=await sb.from('bank_messages').select('id,subject,message,created_at').eq('customer_id',customerId).eq('admin_published',true).order('created_at',{ascending:false}).limit(50);
 if(error)throw error;
 $('selectedCustomerNotes').innerHTML=(data||[]).map(n=>'<article class="message-card"><b>'+esc(n.subject)+'</b><p>'+esc(n.message)+'</p><div class="message-meta">'+new Date(n.created_at).toLocaleString(selectedLanguage)+'</div><button type="button" class="secondary delete-account-note" data-note-id="'+esc(n.id)+'" data-customer-id="'+esc(customerId)+'">Delete note</button></article>').join('')||'<p>No published notes.</p>';
}
$('selectedCustomerNotes').addEventListener('click',async e=>{
 const button=e.target.closest('[data-note-id]');if(!button)return;
 if(!window.confirm('Delete this published note?'))return;
 button.disabled=true;
 try{await callBankFunction('delete-customer-note',{note_id:button.dataset.noteId,customer_id:button.dataset.customerId});await loadSelectedCustomerNotes(button.dataset.customerId);say('Note deleted.')}
 catch(err){say(err.message||'The note could not be deleted.');button.disabled=false}
});
async function loadSelectedCustomerTransfers(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_list',{p_customer_id:customerId});
 if(error)throw error;
 $('selectedCustomerTransfers').innerHTML=(data||[]).map(t=>'<article class="message-card"><b>'+esc(t.recipient_bank_name)+'</b><p>'+esc(t.recipient_account_name)+' · '+esc(t.recipient_account_number)+'</p><div class="message-meta">'+money(t.amount,t.currency)+' → '+esc(t.recipient_currency||t.currency)+' · '+esc(String(t.status||'').toUpperCase())+'</div><small>'+new Date(t.created_at).toLocaleString(selectedLanguage)+'</small></article>').join('')||'<p>No transfer requests for this account.</p>';
}
async function loadCustomerNotes(){
 const {data,error}=await sb.from('bank_messages').select('id,subject,message,created_at,is_read').eq('customer_id',current.id).order('created_at',{ascending:false}).limit(30);if(error)throw error;
 $('customerNotesPanel').classList.toggle('hidden',!(data||[]).length);$('customerNotes').innerHTML=(data||[]).map(m=>'<article class="message-card"><b>'+esc(m.subject||'BANK account message')+'</b><p>'+esc(m.message||'')+'</p><small>'+new Date(m.created_at).toLocaleString(selectedLanguage)+'</small></article>').join('');
}
$('customerNoteForm').onsubmit=async e=>{e.preventDefault();if(!selectedAdminCustomer){say('Select an account first.');return}const f=new FormData(e.target);try{const result=await callBankFunction('publish-customer-note',{customer_id:selectedAdminCustomer.profile_id,subject:f.get('subject'),message:f.get('message')});say(result.message||'Private account note published.');e.target.reset();await loadSelectedCustomerNotes(selectedAdminCustomer.profile_id)}catch(err){say(err.message)}};
async function loadAdminTransfers(){
 const {data,error}=await sb.rpc('bank_admin_transfer_list');if(error)throw error;
 $('adminTransfers').innerHTML=(data||[]).map(t=>'<article class="message-card admin-history-card '+(t.status==='pending'?'new':'')+'"><div class="admin-history-head"><b>'+esc(t.sender_name||'Account holder')+'</b><button type="button" class="history-delete" data-delete-transfer="'+esc(t.request_id)+'" aria-label="Delete history item" title="Delete">×</button></div><div class="message-meta">'+esc(t.sender_email||'')+' · '+esc(t.sender_country||'')+' · '+new Date(t.created_at).toLocaleString(selectedLanguage)+'</div><p><b>Recipient bank:</b> '+esc(t.recipient_bank_name)+'<br><b>Account name:</b> '+esc(t.recipient_account_name)+'<br><b>Account number:</b> '+esc(t.recipient_account_number)+'<br><b>Recipient email:</b> '+esc(t.recipient_email)+'</p><div class="message-meta">'+money(t.amount,t.currency)+' → '+esc(t.recipient_currency||t.currency)+' · '+esc(String(t.status||'').toUpperCase())+'</div></article>').join('')||'<p>No transfer requests.</p>';
}
$('adminTransfers').addEventListener('click',async e=>{
 const button=e.target.closest('[data-delete-transfer]');if(!button)return;
 if(!window.confirm('Delete this history item?'))return;
 button.disabled=true;
 try{await callBankFunction('delete-transfer-request',{request_id:button.dataset.deleteTransfer});await loadAdminTransfers();say('History item deleted.')}
 catch(err){say(err.message||'History item could not be deleted.');button.disabled=false}
});
async function loadAdmin(){
 const {data:joinCode,error:joinCodeError}=await sb.rpc('bank_admin_join_code');if(joinCodeError)throw joinCodeError;adminJoinCode=String(joinCode||'');$('adminJoinCode').textContent=adminJoinCode||'Unavailable';
 $('rotateAdminJoinCode').onclick=async()=>{if(!window.confirm('Create a new customer security code? The old code will stop working.'))return;try{const {data,error}=await sb.rpc('bank_rotate_join_code');if(error)throw error;adminJoinCode=String(data||'');$('adminJoinCode').textContent=adminJoinCode;say('New customer security code created.')}catch(err){say(err.message)}};
 const {data,error}=await sb.rpc('bank_admin_customer_list');if(error)throw error;customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No accounts yet.</p>';
 if(selectedAdminCustomer){const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);if(fresh)selectAdminCustomer(fresh);else{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null}}
 await loadAdminTransfers();
}
function setupRealtime(){if(channel)sb.removeChannel(channel);channel=sb.channel('bank-live-'+current.id).on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts'},()=>current&&load().catch(e=>say(e.message))).on('postgres_changes',{event:'*',schema:'public',table:'bank_activity'},()=>current&&load().catch(e=>say(e.message))).on('postgres_changes',{event:'*',schema:'public',table:'bank_announcements'},()=>current&&load().catch(e=>say(e.message))).subscribe()}
$('depositButton').disabled=false;$('depositButton').removeAttribute('aria-disabled');$('depositButton').onclick=()=>{$('depositPanel').classList.remove('hidden');$('settingsPanel').classList.add('hidden');$('transactionPanel').classList.add('hidden');$('depositPanel').scrollIntoView({behavior:'smooth',block:'start'})};
$('closeDepositPanel').onclick=()=> $('depositPanel').classList.add('hidden');
$('depositForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const button=e.target.querySelector('button[type="submit"]');if(button)button.disabled=true;try{const {data,error}=await sb.rpc('bank_fun_deposit',{p_amount:Number(f.get('amount'))});if(error)throw error;e.target.reset();$('depositPanel').classList.add('hidden');await loadCustomer();say('Fun-bank deposit added. Reference: '+(data?.[0]?.reference||'')+'.')}catch(err){say(err.message||'Deposit could not be added.')}finally{if(button)button.disabled=false}};
$('transferButton').onclick=()=>{$('transactionPanel').classList.remove('hidden');$('settingsPanel').classList.add('hidden');$('transactionPanel').scrollIntoView({behavior:'smooth',block:'start'})};
$('closeServiceNotice').onclick=()=> $('serviceNoticeModal').classList.add('hidden');
$('closeTransactionPanel').onclick=()=> $('transactionPanel').classList.add('hidden');
$('settingsButton').onclick=()=>{$('settingsPanel').classList.remove('hidden');$('transactionPanel').classList.add('hidden');$('settingsPanel').scrollIntoView({behavior:'smooth',block:'start'})};
$('closeSettingsPanel').onclick=()=> $('settingsPanel').classList.add('hidden');
function showTransferNotice(subject,message){$('transferNoticeTitle').textContent=subject||'Account notice';$('transferNoticeMessage').textContent=message||'';$('transferNoticeModal').classList.remove('hidden');return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}})}
async function showTransferNetworkError(){
 $('transferLoading').classList.add('hidden');
 await showTransferNotice('Network error','Please try again. Tap OK to return to your dashboard.');
 $('transactionPanel').classList.add('hidden');$('transferForm').removeAttribute('aria-busy');$('customerView').scrollIntoView({behavior:'smooth',block:'start'});
}
$('transferForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);const payload={p_recipient_bank_name:f.get('recipient_bank_name'),p_recipient_account_name:f.get('recipient_account_name'),p_recipient_account_number:f.get('recipient_account_number'),p_recipient_email:f.get('recipient_email'),p_recipient_currency:f.get('recipient_currency'),p_amount:Number(f.get('amount'))};
 const submit=e.target.querySelector('button[type="submit"]');if(submit)submit.disabled=true;
 try{const {data:requestId,error}=await sb.rpc('bank_submit_transfer_request',payload);if(error)throw error;const reference='TR-'+String(requestId||'').replaceAll('-','').slice(0,12).toUpperCase();let emailStatus='';try{await callBankFunction('send-transfer-request-alert',{request_id:requestId});emailStatus=' A confirmation email was sent.'}catch(mailError){emailStatus=' The request was saved, but the email could not be sent.'}say('Fun-bank transfer request saved. Reference: '+reference+'.'+emailStatus);e.target.reset();$('transactionPanel').classList.add('hidden');await loadCustomer();}
 catch(err){say(err.message||'The fun-bank transfer request could not be saved.')}finally{if(submit)submit.disabled=false}
};

$('creditForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const {data,error}=await sb.rpc('bank_admin_credit',{p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),p_reference:f.get('reference')||null});if(error)throw error;const chosen=customers.find(c=>c.account_id===f.get('account_id'));e.target.reset();await loadAdmin();say('Credit recorded in '+(data?.[0]?.currency||chosen?.currency||'the account currency')+'. The account balance is updated.');if(chosen&&data?.[0]){try{await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,amount:Number(f.get('amount')),currency:data[0].currency,balance:data[0].balance,reference:data[0].reference});say('Account balance updated and email notification sent.')}catch(mailError){say('Account balance updated, but the email notification failed: '+mailError.message)}}}catch(err){say(err.message)}};
$('refundForm').onsubmit=async e=>{
 e.preventDefault();if(!selectedAdminCustomer){say('Select a customer account first.');return}
 const f=new FormData(e.target);const amount=Number(f.get('amount'));const chosen=selectedAdminCustomer;
 const button=e.target.querySelector('button[type="submit"]');if(button)button.disabled=true;
 try{
  const {data,error}=await sb.rpc('bank_admin_refund',{p_account_id:chosen.account_id,p_amount:amount,p_reference:f.get('reference')||null});
  if(error)throw error;
  e.target.reset();await loadAdmin();
  let emailMessage='Refund credit of '+money(amount,data?.[0]?.currency||chosen.currency)+' was added to your FAST fun-bank balance. Reference: '+(data?.[0]?.reference||'');
  try{await callBankFunction('send-customer-email',{user_id:chosen.profile_id,subject:'Your FAST fun-bank refund',message:emailMessage});say('Refund credit posted and customer email sent.')}
  catch(mailError){say('Refund credit posted. Customer email could not be sent: '+mailError.message)}
 }catch(err){say(err.message||'Refund could not be posted.')}finally{if(button)button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='BANK password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Submitting request…',creditForm:'Crediting account…',emailForm:'Sending email…',customerNoteForm:'Publishing note…'};
Object.entries(submitLabels).forEach(([id,label])=>{
 const form=$(id),handler=form?.onsubmit,button=form?.querySelector('button[type="submit"],button:not([type])');
 if(!form||typeof handler!=='function'||!button)return;
 form.onsubmit=async event=>{
  if(button.disabled)return;
  const previous=button.textContent;
  button.disabled=true;button.textContent=label;form.setAttribute('aria-busy','true');
  try{return await handler.call(form,event)}
  finally{button.disabled=false;button.textContent=previous;form.removeAttribute('aria-busy')}
 };
});

sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.add('hidden');document.querySelector('.tabs').classList.add('hidden');$('setPasswordForm').classList.remove('hidden')}else if(event==='SIGNED_OUT')showRegionPicker();else if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))setTimeout(load,0)});
const passwordRecoveryLink=/type=recovery/i.test(location.hash)||new URLSearchParams(location.search).has('code');
if(!passwordRecoveryLink)sb.auth.signOut({scope:'local'}).finally(showRegionPicker);
// Do not sign account holders out when they switch tabs, open another app, or return from the background.
// Supabase keeps each browser/device session separately; the explicit sign-out button remains local.
})();