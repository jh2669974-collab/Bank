(async () => {
const $=id=>document.getElementById(id),cfg=window.BANK_CONFIG||{};
const regions={US:['United States','USD','
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Admin');
 adminHoldButton.title='Administrator access';
 adminHoldButton.textContent='';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('loginEmailLabel').classList.remove('hidden');
  $('loginForm').elements.email.type='email';$('loginForm').elements.email.value=localStorage.getItem('bankAdminLoginEmail')||'';
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.remove('hidden');
  $('backToCustomerLogin').classList.remove('hidden');
  $('signupForm').classList.add('hidden');
  $('adminSignupForm').classList.add('hidden');
  $('setPasswordForm').classList.add('hidden');
  if(languageToggle)languageToggle.hidden=true;
  $('authMessage').textContent='Administrator sign-in. Use your administrator email and password.';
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

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);if($('topbarBankName'))$('topbarBankName').textContent='FAST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('backToCustomerLogin').classList.remove('hidden');$('loginEmailLabel').classList.remove('hidden');$('loginForm').elements.email.type='email';$('loginForm').elements.email.value=localStorage.getItem('bankAdminLoginEmail')||'';$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.remove('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateFastNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankLogo').src=brand.logo;$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;const emailInput=$('loginForm').elements.email;emailInput.type='hidden';$('loginEmailLabel').classList.add('hidden');syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
const regionBrandNames={US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
const regionBrandLogos={US:'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg',KR:'https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif',JP:'https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif',TH:'https://www.kasikornbank.com/SiteCollectionDocuments/about/img/logo/master-brand.png',EU:'https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg',MX:'https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg',GB:'https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg'};
function applyRegionBrand(code){
 const bankName=regionBrandNames[code]||'BANK';
 const logo=regionBrandLogos[code]||'';
 const region=regions[code]?.[0]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='';
 if($('dashboardBankName'))$('dashboardBankName').textContent='';
 if($('authBankName'))$('authBankName').textContent='';
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region;
 return {bankName,logo,region};
}
async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent=brand.bankName;
 $('splashBrandRegion').textContent=brand.region;
 document.body.dataset.region=code;
 const preload=new Image();preload.decoding='sync';
 
 const logoReady=new Promise(resolve=>{
  let settled=false;const finish=()=>{if(settled)return;settled=true;resolve()};
  preload.onload=finish;preload.onerror=finish;setTimeout(finish,3500);
 });
 preload.src=brand.logo;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 if(preload.complete)await Promise.resolve();
 else await logoReady;
 const logoFailed=preload.naturalWidth===0;
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(!img)return;
  img.alt=brand.bankName+' logo';
  img.dataset.logoFailed=logoFailed?'true':'false';
  img.style.visibility=logoFailed?'hidden':'visible';
  img.onload=()=>{img.style.visibility='visible';img.dataset.logoFailed='false'};
  img.onerror=()=>{img.style.visibility='hidden';img.dataset.logoFailed='true'};
 });
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const saved=localStorage.getItem('bankLoginEmail')||'';const email=$('loginForm').elements.email;email.type='hidden';email.value=saved;$('loginEmailLabel').classList.add('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateFastNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
 document.body.dataset.region=code;document.documentElement.lang=selectedLanguage;
 if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
 $('signupCountry').value=code;$('signupRegionLabel').textContent='Selected region: '+regions[code][0]+' · '+regions[code][1];
 $('authRegionLabel').textContent='Selected language and region: '+regions[code][0]+' · '+regions[code][1];
 const purpose=regionPickerPurpose;regionPickerPurpose='login';
 if(languageToggle)languageToggle.hidden=true;
 await showBrandSplash(code);
 if(purpose==='signup'){
  showCustomerSignup();
 }else{
  showLoginScreen();
 }
 setTimeout(()=>window.BANK_I18N?.apply(selectedLanguage),0)
}
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankLogo').src=brand.logo;$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
const browserLanguage=(navigator.language||'en').slice(0,2).toLowerCase();
const browserLanguageRegion={ko:'KR',ja:'JP',th:'TH',es:'MX'};
const initialRegion=browserLanguageRegion[browserLanguage]||'US';
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateFastNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{if(!adminLoginRequested)return;localStorage.setItem('bankAdminMode','true');$('loginForm').classList.add('hidden');$('adminSignupForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');$('authMessage').textContent=''};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('loginEmailLabel').classList.remove('hidden');$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('customerIdOption').onclick=()=>{
 $('customerIdOption').classList.add('selected');
 $('customerIdOption').setAttribute('aria-pressed','true');
 $('continueCustomerId').disabled=false;
};
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 try{
  await showBrandSplash(selectedRegion);
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');await loadCustomer();setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
 }
};
$('logoutBtn').onclick=async()=>{sessionStorage.removeItem('bankCustomerIdConfirmed');current=null;await sb.auth.signOut({scope:'local'});showLoginScreen()};
$('backToCustomerLogin')?.addEventListener('click',()=>showLoginScreen());
async function uploadAvatar(id,file){if(!file)return null;if(file.size>5*1024*1024)throw Error('Photo must be 5 MB or smaller.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use a JPG, PNG or WebP photo.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=id+'/profile.'+ext;const {error}=await sb.storage.from('bank-avatars').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;return path}
async function photoUrl(path){if(!path)return '';const {data,error}=await sb.storage.from('bank-avatars').createSignedUrl(path,3600);return error?'':data.signedUrl}
async function ensureAccount(){const {data:{user}}=await sb.auth.getUser();if(!user)throw Error('Please sign in again.');const {data:p,error}=await sb.from('bank_profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw error;if(!p)throw Error('Your profile setup is incomplete. Please try again later.');const {error:ae}=await sb.rpc('bank_create_account');if(ae)throw ae;return {user,p}}
$('signupForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Your  passwords do not match.';
 if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';
 $('authMessage').textContent='Creating your  account…';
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
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const rememberedEmail=adminLoginRequested?localStorage.getItem('bankAdminLoginEmail'):localStorage.getItem('bankLoginEmail');const email=String(f.get('email')||rememberedEmail||'').trim().toLowerCase();if(!email){$('authMessage').textContent='This device has no saved customer sign-in yet. Create your customer account on this device first, or use your account recovery process.';return}$('authMessage').textContent='Signing in…';if(!adminLoginRequested)sessionStorage.removeItem('bankCustomerIdConfirmed');
const {error}=await sb.auth.signInWithPassword({email,password:f.get('password')});if(error){$('authMessage').textContent=error.message;return}localStorage.setItem(adminLoginRequested?'bankAdminLoginEmail':'bankLoginEmail',email);if(adminLoginRequested)localStorage.setItem('bankAdminMode','true');else localStorage.removeItem('bankAdminMode');};
$('linkThisDeviceBtn').onclick=()=>{
 $('loginForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');
 $('linkThisDeviceBtn').classList.add('hidden');$('deviceLinkPanel').classList.remove('hidden');
 $('deviceLinkMessage').textContent='';
};
$('backFromDeviceLinkBtn').onclick=()=>{
 $('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');
 $('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');
 $('deviceLinkMessage').textContent='';
};
$('deviceLinkForm').onsubmit=async e=>{
 e.preventDefault();const email=String(new FormData(e.target).get('email')||'').trim().toLowerCase();
 $('deviceLinkMessage').textContent='Sending a secure sign-in link…';
 try{
  const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:'https://bank-m261.netlify.app/'}});
  if(error)throw error;
  $('deviceLinkMessage').textContent='If this email belongs to a BANK customer account, a one-time sign-in link has been sent. Open it on this device.';
  e.target.reset();
 }catch(error){
  $('deviceLinkMessage').textContent='The secure link could not be sent. Check the registered email and try again later.';
 }
};
$('resetPasswordFromDeviceBtn').onclick=async()=>{
 const email=String($('deviceLinkForm').elements.email.value||'').trim().toLowerCase();
 if(!email){$('deviceLinkMessage').textContent='Enter your registered email first.';return}
 $('deviceLinkMessage').textContent='Sending a password reset link…';
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://bank-m261.netlify.app/'});
 $('deviceLinkMessage').textContent=error?'The password reset link could not be sent. Please try again later.':'If this email belongs to a BANK account, a password reset link has been sent.';
};
$('forgotPasswordBtn').onclick=async()=>{
 const rememberedEmail=adminLoginRequested?localStorage.getItem('bankAdminLoginEmail'):localStorage.getItem('bankLoginEmail');
 const email=$('loginForm').elements.email.value.trim()||rememberedEmail||'';
 if(!email){$('linkThisDeviceBtn').click();$('deviceLinkMessage').textContent='Enter your registered email to receive a secure password reset link.';return}
 $('authMessage').textContent='Sending password reset email…';
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://bank-m261.netlify.app/'});
 $('authMessage').textContent=error?'Password reset could not be sent: '+error.message:'If this email belongs to a BANK account, a password reset link has been sent.';
};

$('renewAdminAccessBtn').onclick=async()=>{
 const button=$('renewAdminAccessBtn');button.disabled=true;$('adminBillingMessage').textContent='Connecting to Paystack…';
 try{
  const result=await callBankFunction('create-admin-payment',{});
  if(!result.authorization_url)throw new Error('Paystack did not return a payment page.');
  window.location.assign(result.authorization_url);
 }catch(error){$('adminBillingMessage').textContent=error.message||'Could not start renewal.';button.disabled=false}
};
async function load(){
 const {data:{user}}=await sb.auth.getUser();
 if(!user){current=null;localStorage.removeItem('bankAdminMode');adminLoginRequested=false;showRegionPicker('login');return}
 
 try{
  current=user;
  const callbackParams=new URLSearchParams(location.search);
  const paymentReference=callbackParams.get('reference');
  if(callbackParams.get('admin_payment')==='return'&&paymentReference){
   $('adminBillingMessage').textContent='Checking your Paystack payment…';
   try{
    const verified=await callBankFunction('verify-admin-payment',{reference:paymentReference});
    if(verified.paid){$('adminBillingMessage').textContent='Payment confirmed. Your seven-day administrator access is active.'}
    else{$('adminBillingMessage').textContent='Payment is not confirmed yet. Please wait a moment and check again.'}
   }catch(paymentError){$('adminBillingMessage').textContent=paymentError.message||'Payment verification is still pending.'}
   history.replaceState({},document.title,location.pathname);
  }
  const {data:statusRows,error:statusError}=await sb.rpc('bank_admin_access_status');
  if(statusError)throw statusError;
  const adminStatus=Array.isArray(statusRows)?statusRows[0]:statusRows;
  isAdmin=!!adminStatus?.is_admin;
  isHeadAdmin=!!adminStatus?.is_head_admin;
  if(adminLoginRequested&&!isAdmin){
   adminLoginRequested=false;current=null;await sb.auth.signOut({scope:'local'});
   showAdminAuthScreen();$('authMessage').textContent='This account does not have administrator access.';return;
  }
  if(isAdmin&&!adminLoginRequested){
   current=null;await sb.auth.signOut({scope:'local'});isAdmin=false;isHeadAdmin=false;
   showLoginScreen();$('authMessage').textContent='Administrators must sign in through the yellow Admin button.';return;
  }
  if(isAdmin){
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='FAST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage=regions[selectedRegion]?.[3]||'en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang=selectedLanguage;
   if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){await showBrandSplash(selectedRegion);view('headAdminView');await loadHeadAdmins();setupRealtime();return;}
   if(!adminStatus?.is_active){
    view('adminBillingView');
    const expiry=adminStatus?.expires_at?new Date(adminStatus.expires_at):null;
    $('adminBillingExpiry').textContent=adminStatus?.access_locked
      ?'Your administrator access is locked. Pay ₦7,500 to regain access, or wait for the Head Administrator to unlock it with free access.'
      :expiry&&expiry.getTime()>Date.now()
        ?'Your access expires '+expiry.toLocaleString(selectedLanguage)+'.'
        :'Your administrator access has expired. Renew to reopen your workspace.';
    $('renewAdminAccessBtn').disabled=false;
    return;
   }
   await showBrandSplash(selectedRegion);
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateFastNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.remove('selected');
  $('customerIdOption').setAttribute('aria-pressed','false');
  $('continueCustomerId').disabled=true;
  $('customerIdMessage').textContent='';
  if(sessionStorage.getItem('bankCustomerIdConfirmed')===current.id){
    view('customerView');await loadCustomer();setupRealtime();
  }else{
    view('customerIdConfirmView');
  }
 }catch(err){$('authMessage').textContent=err.message;view('authView')}
}
async function loadAccount(){const {data,error}=await sb.from('bank_accounts').select('*').or('user_id.eq.'+current.id+',customer_id.eq.'+current.id).maybeSingle();if(error)throw error;if(!data)throw Error('BANK account not found.');account=data;return data}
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
 $('recipientCurrency').innerHTML='<option value="'+esc(a.currency)+'">'+esc(a.currency)+'</option>';$('recipientCurrency').value=a.currency;const transferAmount=$('transferForm').elements.amount;transferAmount.min=['KRW','JPY'].includes(a.currency)?'1':'0.01';transferAmount.step=['KRW','JPY'].includes(a.currency)?'1':'0.01'
 const {data:t,error:te}=await sb.from('bank_activity').select('*').eq('account_id',a.id).order('created_at',{ascending:false}).limit(30);
 if(te)throw te;
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{const type=String(x.activity_type||'').toLowerCase();const kind=/deposit/.test(type)?'Deposit':/transfer_sent/.test(type)?'FAST transfer sent':/transfer_received/.test(type)?'FAST transfer received':/credit|refund/.test(type)?'Account credit':'Account activity';const description=/deposit/.test(type)?'Deposit recorded':/transfer_sent/.test(type)?'FAST transfer sent':/transfer_received/.test(type)?'FAST transfer received':/credit|refund/.test(type)?'Account credit recorded':'';const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<div class="activity-item"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b><small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</div>'}).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
 loadCustomerNotes().catch(err=>say(err.message));
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset();$('customerNoteForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadSelectedCustomerNotes(c.profile_id).catch(err=>say(err.message));loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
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
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest updates…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const [{data:messages,error:messageError},{data:announcements,error:announcementError}]=await Promise.all([
   sb.from('bank_messages').select('id,subject,message,created_at').eq('customer_id',userId).eq('admin_published',true).order('created_at',{ascending:false}).limit(1),
   sb.from('bank_announcements').select('id,title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1)
  ]);
  if(current?.id!==userId)return;
  if(messageError)throw messageError;if(announcementError)throw announcementError;
  const cards=[],announcement=(announcements||[])[0],privateNote=(messages||[])[0];
  if(announcement)cards.push('<article class="message-card new"><b>'+esc(announcement.title||'FAST account update')+'</b><p>'+esc(announcement.message||'')+'</p><small>'+new Date(announcement.created_at).toLocaleString(selectedLanguage)+'</small></article>');
  if(privateNote)cards.push('<article class="message-card"><b>'+esc(privateNote.subject||'Account update')+'</b><p>'+esc(privateNote.message||'')+'</p><small>'+new Date(privateNote.created_at).toLocaleString(selectedLanguage)+'</small></article>');
  $('customerNotesPanel').classList.remove('hidden');$('customerNotes').innerHTML=cards.join('')||'<p class="muted">No current account update.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
$('customerNoteForm').onsubmit=async e=>{e.preventDefault();if(!selectedAdminCustomer){say('Select an account first.');return}const f=new FormData(e.target);try{const result=await callBankFunction('publish-customer-note',{customer_id:selectedAdminCustomer.profile_id,subject:f.get('subject'),message:f.get('message')});say(result.message||'Private account note published.');e.target.reset();await loadSelectedCustomerNotes(selectedAdminCustomer.profile_id)}catch(err){say(err.message)}};
async function loadHeadAdmins(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/head-admin-list',{headers:{Authorization:'Bearer '+session.access_token}});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'Could not load administrator accounts.');
 const rows=result.administrators||[];
 $('headAdminAccounts').innerHTML=rows.map(a=>{
  const status=a.access_locked?'Locked':a.free_access?'Free access':a.access_active?'Paid access active':'Payment required';
  const expiry=a.expires_at?new Date(a.expires_at).toLocaleString():'—';
  const action=a.access_locked?'unlock':'lock';
  const label=a.access_locked?'Unlock with free access':'Lock administrator';
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(!window.confirm(action==='lock'?'Lock this administrator? They will need to pay to regain access. Unlocking later will grant free access.':'Unlock this administrator and grant free access?'))return;
 button.disabled=true;
 try{
  const {data:{session}}=await sb.auth.getSession();
  const response=await fetch('/.netlify/functions/head-admin-set-access',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({admin_id:adminId,action})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Access could not be changed.');
  say(result.message||'Administrator access updated.');
  await loadHeadAdmins();
 }catch(error){say(error.message||'Administrator access could not be changed.');button.disabled=false}
});
let editingAnnouncementId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(50);
 if(error)throw error;
 $('adminAnnouncements').innerHTML=(data||[]).map(n=>'<article class="message-card"><b>'+esc(n.title)+'</b><p>'+esc(n.message)+'</p><small>'+new Date(n.created_at).toLocaleString(selectedLanguage)+' · '+(n.is_published?'Published':'Unpublished')+'</small><div class="announcement-actions"><button type="button" class="secondary" data-announcement-edit="'+esc(n.id)+'">Edit</button><button type="button" class="secondary" data-announcement-delete="'+esc(n.id)+'">Delete</button></div></article>').join('')||'<p class="muted">No group notices have been published.</p>';
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),title=String(f.get('title')||'').trim(),message=String(f.get('message')||'').trim();
 if(!title||!message){say('Enter a title and message.');return}
 try{
  const values={title,message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  const result=editingAnnouncementId
   ?await sb.from('bank_announcements').update(values).eq('id',editingAnnouncementId).eq('created_by',current.id).select('id')
   :await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
  if(result.error)throw result.error;if(!result.data?.length)throw new Error('The notice could not be saved for this administrator workspace.');
  editingAnnouncementId=null;e.target.reset();$('announcementSubmit').textContent='Publish group notice';$('announcementCancel').classList.add('hidden');await loadAdminAnnouncements();say('Group notice published to customers in your workspace.');
 }catch(error){say(error.message||'The group notice could not be saved.')}
};
$('announcementCancel').onclick=()=>{editingAnnouncementId=null;$('announcementForm').reset();$('announcementSubmit').textContent='Publish group notice';$('announcementCancel').classList.add('hidden')};
$('adminAnnouncements').addEventListener('click',async e=>{
 const edit=e.target.closest('[data-announcement-edit]'),del=e.target.closest('[data-announcement-delete]');
 if(edit){
  const {data,error}=await sb.from('bank_announcements').select('id,title,message').eq('id',edit.dataset.announcementEdit).eq('created_by',current.id).maybeSingle();
  if(error||!data){say(error?.message||'Notice not found.');return}
  editingAnnouncementId=data.id;$('announcementForm').elements.title.value=data.title;$('announcementForm').elements.message.value=data.message;$('announcementSubmit').textContent='Save changes';$('announcementCancel').classList.remove('hidden');$('announcementForm').scrollIntoView({behavior:'smooth',block:'center'});
 }
 if(del){
  if(!window.confirm('Delete this group notice for all customers in your workspace?'))return;
  del.disabled=true;
  try{const {data,error}=await sb.from('bank_announcements').delete().eq('id',del.dataset.announcementDelete).eq('created_by',current.id).select('id');if(error)throw error;if(!data?.length)throw new Error('Notice not found.');if(editingAnnouncementId===del.dataset.announcementDelete)$('announcementCancel').click();await loadAdminAnnouncements();say('Group notice deleted.')}
  catch(error){say(error.message||'Notice could not be deleted.');del.disabled=false}
 }
});
async function loadAdmin(){
 await loadAdminAnnouncements();
 const {data:joinCode,error:joinCodeError}=await sb.rpc('bank_admin_join_code');if(joinCodeError)throw joinCodeError;adminJoinCode=String(joinCode||'');$('adminJoinCode').textContent=adminJoinCode||'Unavailable';
 $('rotateAdminJoinCode').onclick=async()=>{if(!window.confirm('Create a new customer security code? The old code will stop working.'))return;try{const {data,error}=await sb.rpc('bank_rotate_join_code');if(error)throw error;adminJoinCode=String(data||'');$('adminJoinCode').textContent=adminJoinCode;say('New customer security code created.')}catch(err){say(err.message)}};
 const {data,error}=await sb.rpc('bank_admin_customer_list');if(error)throw error;customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No accounts yet.</p>';
 if(selectedAdminCustomer){const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);if(fresh)selectAdminCustomer(fresh);else{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null}}

}
let realtimeRefreshBound=false,refreshTimer=null;
async function refreshCurrentView(){
 if(!current||document.visibilityState!=='visible')return;
 try{
  if(isAdmin){
   const {data,error}=await sb.rpc('bank_admin_access_status');if(error)throw error;
   const status=Array.isArray(data)?data[0]:data;
   if(!status?.is_active){
    view('adminBillingView');
    const expiry=status?.expires_at?new Date(status.expires_at):null;
    $('adminBillingExpiry').textContent=status?.access_locked
      ?'Your administrator access is locked. Pay ₦7,500 to regain access, or wait for the Head Administrator to unlock it with free access.'
      :expiry&&expiry.getTime()>Date.now()
        ?'Your access expires '+expiry.toLocaleString(selectedLanguage)+'.'
        :'Your administrator access has expired. Renew to reopen your workspace.';
    return;
   }
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
}
function handleCustomerNoteInsert(payload){
 if(!isAdmin&&payload?.new?.admin_published){
  say('New account update: '+String(payload.new.subject||'A new note has arrived'));
  loadCustomerNotes().catch(e=>say(e.message));
 }
}
function setupRealtime(){
 if(channel)sb.removeChannel(channel);if(refreshTimer)clearInterval(refreshTimer);
 let live=sb.channel('account-live-'+current.id);
 if(isAdmin){
  live=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts'},refreshCurrentView)
   .on('postgres_changes',{event:'*',schema:'public',table:'bank_activity'},refreshCurrentView);
 }else if(account){
  live=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts',filter:'id=eq.'+account.id},refreshCurrentView)
   .on('postgres_changes',{event:'*',schema:'public',table:'bank_activity',filter:'account_id=eq.'+account.id},refreshCurrentView)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'bank_messages',filter:'customer_id=eq.'+current.id},handleCustomerNoteInsert);
 }
 channel=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_announcements'},refreshCurrentView).subscribe();
 if(!realtimeRefreshBound){window.addEventListener('focus',refreshCurrentView);document.addEventListener('visibilitychange',refreshCurrentView);realtimeRefreshBound=true}
 refreshTimer=window.setInterval(refreshCurrentView,10000);
}


$('transferButton').onclick=()=>{$('transactionPanel').classList.remove('hidden');$('settingsPanel').classList.add('hidden');$('transactionPanel').scrollIntoView({behavior:'smooth',block:'start'})};
$('closeServiceNotice').onclick=()=> $('serviceNoticeModal').classList.add('hidden');
$('closeTransactionPanel').onclick=()=> $('transactionPanel').classList.add('hidden');
$('settingsButton')?.addEventListener('click',()=>{$('settingsPanel')?.classList.remove('hidden');$('transactionPanel').classList.add('hidden');$('settingsPanel')?.scrollIntoView({behavior:'smooth',block:'start'})});
$('closeSettingsPanel').onclick=()=> $('settingsPanel').classList.add('hidden');
function showTransferNotice(subject,message){$('transferNoticeTitle').textContent=subject||'Account notice';$('transferNoticeMessage').textContent=message||'';$('transferNoticeModal').classList.remove('hidden');return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}})}
let transferBusy=false,transferRequestId=null;
function newTransferRequestId(){
 if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
 const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
$('transferForm').addEventListener('input',()=>{if(!transferBusy)transferRequestId=null});
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const f=new FormData(e.target);
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 try{
  transferRequestId=transferRequestId||newTransferRequestId();
  const {data,error}=await sb.rpc('bank_internal_transfer',{
   p_recipient_bank_name:f.get('recipient_bank_name'),
   p_recipient_account_name:f.get('recipient_account_name'),
   p_recipient_account_number:f.get('recipient_account_number'),
   p_recipient_email:f.get('recipient_email'),
   p_recipient_currency:f.get('recipient_currency'),
   p_amount:Number(f.get('amount')),
   p_request_id:transferRequestId
  });
  if(error)throw error;
  const completed=Array.isArray(data)?data[0]:data;
  if(!completed?.reference)throw new Error('The transfer result could not be confirmed.');
  e.target.reset();transferRequestId=null;
  $('transactionPanel').classList.add('hidden');
  try{await loadCustomer()}catch(refreshError){say('FAST transfer completed. Refresh the account screen to view the latest balance.')}
  await new Promise(resolve=>setTimeout(resolve,5000));
  try{await loadCustomer()}catch(refreshError){say('FAST transfer was posted. Refresh the account screen to load the latest balance.')}
  let latestAnnouncement=null;
  try{
   const {data:announcements,error:announcementError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
   if(announcementError)throw announcementError;
   latestAnnouncement=(announcements||[])[0]||null;
  }catch(noticeError){say('FAST transfer was posted, but the latest account notice could not be loaded.')}
  if(latestAnnouncement)await showTransferNotice(latestAnnouncement.title||'FAST account update',latestAnnouncement.message||'');
  else await showTransferNotice('FAST transfer successful',fastTransferSuccessMessage(completed.recipient_name||'the recipient',completed.reference));
 }catch(err){
  await showTransferNotice('FAST transfer not completed',err.message||'Please check the recipient details and try again.');
 }finally{
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const {data,error}=await sb.rpc('bank_admin_credit',{p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),p_reference:f.get('reference')||null});if(error)throw error;const chosen=customers.find(c=>c.account_id===f.get('account_id'));e.target.reset();await loadAdmin();say('Credit recorded in '+(data?.[0]?.currency||chosen?.currency||'the account currency')+'. The account balance is updated.');if(chosen&&data?.[0]){try{await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,amount:Number(f.get('amount')),currency:data[0].currency,balance:data[0].balance,reference:data[0].reference});say('Account balance updated and email notification sent.')}catch(mailError){say('Account balance updated, but the email notification failed: '+mailError.message)}}}catch(err){say(err.message)}};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='BANK password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing FAST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…',customerNoteForm:'Publishing note…'};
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

sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){view('authView');$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('loginForm').classList.add('hidden');$('signupForm').classList.add('hidden');document.querySelector('.tabs').classList.add('hidden');$('setPasswordForm').classList.remove('hidden')}else if(event==='SIGNED_OUT'){if(localStorage.getItem('bankAdminMode')==='true')showAdminAuthScreen();else showLoginScreen()}else if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))setTimeout(load,0)});
const passwordRecoveryLink=/type=recovery/i.test(location.hash)||new URLSearchParams(location.search).has('code');
const magicLinkReturn=/type=magiclink/i.test(location.hash)||(/access_token=/i.test(location.hash)&&!passwordRecoveryLink);
const isAdminPaymentReturn=new URLSearchParams(location.search).get('admin_payment')==='return';
if(isAdminPaymentReturn){sb.auth.getSession().then(({data})=>{if(data?.session)load().catch(()=>showRegionPicker('login'));else showRegionPicker('login')})}
else if(magicLinkReturn){sb.auth.getSession().then(({data,error})=>{if(error||!data?.session){showRegionPicker('login');return}history.replaceState(null,'',location.pathname+location.search);load().catch(err=>{ $('authMessage').textContent=err.message||'Secure sign-in could not be completed.';showRegionPicker('login')})})}
else if(!passwordRecoveryLink){sb.auth.getSession().then(async({data,error})=>{if(error){localStorage.removeItem('bankAdminMode');$('authMessage').textContent=error.message;showRegionPicker('login');return}if(data?.session)await sb.auth.signOut({scope:'local'});localStorage.removeItem('bankAdminMode');adminLoginRequested=false;showRegionPicker('login')})}
// Do not sign account holders out when they switch tabs, open another app, or return from the background.
// Supabase keeps each browser/device session separately; the explicit sign-out button remains local.
})();,'en'],KR:['South Korea','KRW','₩','ko'],JP:['Japan','JPY','¥','ja'],TH:['Thailand','THB','฿','th'],EU:['European Union','EUR','€','en'],MX:['Mexico','MXN','
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Admin');
 adminHoldButton.title='Administrator access';
 adminHoldButton.textContent='';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('loginEmailLabel').classList.remove('hidden');
  $('loginForm').elements.email.type='email';$('loginForm').elements.email.value=localStorage.getItem('bankAdminLoginEmail')||'';
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.remove('hidden');
  $('backToCustomerLogin').classList.remove('hidden');
  $('signupForm').classList.add('hidden');
  $('adminSignupForm').classList.add('hidden');
  $('setPasswordForm').classList.add('hidden');
  if(languageToggle)languageToggle.hidden=true;
  $('authMessage').textContent='Administrator sign-in. Use your administrator email and password.';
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

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);if($('topbarBankName'))$('topbarBankName').textContent='FAST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('backToCustomerLogin').classList.remove('hidden');$('loginEmailLabel').classList.remove('hidden');$('loginForm').elements.email.type='email';$('loginForm').elements.email.value=localStorage.getItem('bankAdminLoginEmail')||'';$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.remove('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankLogo').src=brand.logo;$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;const emailInput=$('loginForm').elements.email;emailInput.type='hidden';$('loginEmailLabel').classList.add('hidden');syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
const regionBrandNames={US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
const regionBrandLogos={US:'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg',KR:'https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif',JP:'https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif',TH:'https://www.kasikornbank.com/SiteCollectionDocuments/about/img/logo/master-brand.png',EU:'https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg',MX:'https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg',GB:'https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg'};
function applyRegionBrand(code){
 const bankName=regionBrandNames[code]||'BANK';
 const logo=regionBrandLogos[code]||'';
 const region=regions[code]?.[0]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='';
 if($('dashboardBankName'))$('dashboardBankName').textContent='';
 if($('authBankName'))$('authBankName').textContent='';
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region;
 return {bankName,logo,region};
}
async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent=brand.bankName;
 $('splashBrandRegion').textContent=brand.region;
 document.body.dataset.region=code;
 const preload=new Image();preload.decoding='sync';
 
 const logoReady=new Promise(resolve=>{
  let settled=false;const finish=()=>{if(settled)return;settled=true;resolve()};
  preload.onload=finish;preload.onerror=finish;setTimeout(finish,3500);
 });
 preload.src=brand.logo;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 if(preload.complete)await Promise.resolve();
 else await logoReady;
 const logoFailed=preload.naturalWidth===0;
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(!img)return;
  img.alt=brand.bankName+' logo';
  img.dataset.logoFailed=logoFailed?'true':'false';
  img.style.visibility=logoFailed?'hidden':'visible';
  img.onload=()=>{img.style.visibility='visible';img.dataset.logoFailed='false'};
  img.onerror=()=>{img.style.visibility='hidden';img.dataset.logoFailed='true'};
 });
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const saved=localStorage.getItem('bankLoginEmail')||'';const email=$('loginForm').elements.email;email.type='hidden';email.value=saved;$('loginEmailLabel').classList.add('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];localStorage.setItem('bankSelectedRegion',code);
 document.body.dataset.region=code;document.documentElement.lang=selectedLanguage;
 if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
 $('signupCountry').value=code;$('signupRegionLabel').textContent='Selected region: '+regions[code][0]+' · '+regions[code][1];
 $('authRegionLabel').textContent='Selected language and region: '+regions[code][0]+' · '+regions[code][1];
 const purpose=regionPickerPurpose;regionPickerPurpose='login';
 if(languageToggle)languageToggle.hidden=true;
 await showBrandSplash(code);
 if(purpose==='signup'){
  showCustomerSignup();
 }else{
  showLoginScreen();
 }
 setTimeout(()=>window.BANK_I18N?.apply(selectedLanguage),0)
}
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankLogo').src=brand.logo;$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
const browserLanguage=(navigator.language||'en').slice(0,2).toLowerCase();
const browserLanguageRegion={ko:'KR',ja:'JP',th:'TH',es:'MX'};
const initialRegion=browserLanguageRegion[browserLanguage]||'US';
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{if(!adminLoginRequested)return;localStorage.setItem('bankAdminMode','true');$('loginForm').classList.add('hidden');$('adminSignupForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');$('authMessage').textContent=''};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('loginEmailLabel').classList.remove('hidden');$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('customerIdOption').onclick=()=>{
 $('customerIdOption').classList.add('selected');
 $('customerIdOption').setAttribute('aria-pressed','true');
 $('continueCustomerId').disabled=false;
};
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 try{
  await showBrandSplash(selectedRegion);
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');await loadCustomer();setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
 }
};
$('logoutBtn').onclick=async()=>{sessionStorage.removeItem('bankCustomerIdConfirmed');current=null;await sb.auth.signOut({scope:'local'});showLoginScreen()};
$('backToCustomerLogin')?.addEventListener('click',()=>showLoginScreen());
async function uploadAvatar(id,file){if(!file)return null;if(file.size>5*1024*1024)throw Error('Photo must be 5 MB or smaller.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use a JPG, PNG or WebP photo.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=id+'/profile.'+ext;const {error}=await sb.storage.from('bank-avatars').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;return path}
async function photoUrl(path){if(!path)return '';const {data,error}=await sb.storage.from('bank-avatars').createSignedUrl(path,3600);return error?'':data.signedUrl}
async function ensureAccount(){const {data:{user}}=await sb.auth.getUser();if(!user)throw Error('Please sign in again.');const {data:p,error}=await sb.from('bank_profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw error;if(!p)throw Error('Your profile setup is incomplete. Please try again later.');const {error:ae}=await sb.rpc('bank_create_account');if(ae)throw ae;return {user,p}}
$('signupForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Your  passwords do not match.';
 if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';
 $('authMessage').textContent='Creating your  account…';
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
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const rememberedEmail=adminLoginRequested?localStorage.getItem('bankAdminLoginEmail'):localStorage.getItem('bankLoginEmail');const email=String(f.get('email')||rememberedEmail||'').trim().toLowerCase();if(!email){$('authMessage').textContent='This device has no saved customer sign-in yet. Create your customer account on this device first, or use your account recovery process.';return}$('authMessage').textContent='Signing in…';if(!adminLoginRequested)sessionStorage.removeItem('bankCustomerIdConfirmed');
const {error}=await sb.auth.signInWithPassword({email,password:f.get('password')});if(error){$('authMessage').textContent=error.message;return}localStorage.setItem(adminLoginRequested?'bankAdminLoginEmail':'bankLoginEmail',email);if(adminLoginRequested)localStorage.setItem('bankAdminMode','true');else localStorage.removeItem('bankAdminMode');};
$('linkThisDeviceBtn').onclick=()=>{
 $('loginForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');
 $('linkThisDeviceBtn').classList.add('hidden');$('deviceLinkPanel').classList.remove('hidden');
 $('deviceLinkMessage').textContent='';
};
$('backFromDeviceLinkBtn').onclick=()=>{
 $('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');
 $('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');
 $('deviceLinkMessage').textContent='';
};
$('deviceLinkForm').onsubmit=async e=>{
 e.preventDefault();const email=String(new FormData(e.target).get('email')||'').trim().toLowerCase();
 $('deviceLinkMessage').textContent='Sending a secure sign-in link…';
 try{
  const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:'https://bank-m261.netlify.app/'}});
  if(error)throw error;
  $('deviceLinkMessage').textContent='If this email belongs to a BANK customer account, a one-time sign-in link has been sent. Open it on this device.';
  e.target.reset();
 }catch(error){
  $('deviceLinkMessage').textContent='The secure link could not be sent. Check the registered email and try again later.';
 }
};
$('resetPasswordFromDeviceBtn').onclick=async()=>{
 const email=String($('deviceLinkForm').elements.email.value||'').trim().toLowerCase();
 if(!email){$('deviceLinkMessage').textContent='Enter your registered email first.';return}
 $('deviceLinkMessage').textContent='Sending a password reset link…';
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://bank-m261.netlify.app/'});
 $('deviceLinkMessage').textContent=error?'The password reset link could not be sent. Please try again later.':'If this email belongs to a BANK account, a password reset link has been sent.';
};
$('forgotPasswordBtn').onclick=async()=>{
 const rememberedEmail=adminLoginRequested?localStorage.getItem('bankAdminLoginEmail'):localStorage.getItem('bankLoginEmail');
 const email=$('loginForm').elements.email.value.trim()||rememberedEmail||'';
 if(!email){$('linkThisDeviceBtn').click();$('deviceLinkMessage').textContent='Enter your registered email to receive a secure password reset link.';return}
 $('authMessage').textContent='Sending password reset email…';
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://bank-m261.netlify.app/'});
 $('authMessage').textContent=error?'Password reset could not be sent: '+error.message:'If this email belongs to a BANK account, a password reset link has been sent.';
};

$('renewAdminAccessBtn').onclick=async()=>{
 const button=$('renewAdminAccessBtn');button.disabled=true;$('adminBillingMessage').textContent='Connecting to Paystack…';
 try{
  const result=await callBankFunction('create-admin-payment',{});
  if(!result.authorization_url)throw new Error('Paystack did not return a payment page.');
  window.location.assign(result.authorization_url);
 }catch(error){$('adminBillingMessage').textContent=error.message||'Could not start renewal.';button.disabled=false}
};
async function load(){
 const {data:{user}}=await sb.auth.getUser();
 if(!user){current=null;localStorage.removeItem('bankAdminMode');adminLoginRequested=false;showRegionPicker('login');return}
 
 try{
  current=user;
  const callbackParams=new URLSearchParams(location.search);
  const paymentReference=callbackParams.get('reference');
  if(callbackParams.get('admin_payment')==='return'&&paymentReference){
   $('adminBillingMessage').textContent='Checking your Paystack payment…';
   try{
    const verified=await callBankFunction('verify-admin-payment',{reference:paymentReference});
    if(verified.paid){$('adminBillingMessage').textContent='Payment confirmed. Your seven-day administrator access is active.'}
    else{$('adminBillingMessage').textContent='Payment is not confirmed yet. Please wait a moment and check again.'}
   }catch(paymentError){$('adminBillingMessage').textContent=paymentError.message||'Payment verification is still pending.'}
   history.replaceState({},document.title,location.pathname);
  }
  const {data:statusRows,error:statusError}=await sb.rpc('bank_admin_access_status');
  if(statusError)throw statusError;
  const adminStatus=Array.isArray(statusRows)?statusRows[0]:statusRows;
  isAdmin=!!adminStatus?.is_admin;
  isHeadAdmin=!!adminStatus?.is_head_admin;
  if(adminLoginRequested&&!isAdmin){
   adminLoginRequested=false;current=null;await sb.auth.signOut({scope:'local'});
   showAdminAuthScreen();$('authMessage').textContent='This account does not have administrator access.';return;
  }
  if(isAdmin&&!adminLoginRequested){
   current=null;await sb.auth.signOut({scope:'local'});isAdmin=false;isHeadAdmin=false;
   showLoginScreen();$('authMessage').textContent='Administrators must sign in through the yellow Admin button.';return;
  }
  if(isAdmin){
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='FAST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage=regions[selectedRegion]?.[3]||'en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang=selectedLanguage;
   if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){await showBrandSplash(selectedRegion);view('headAdminView');await loadHeadAdmins();setupRealtime();return;}
   if(!adminStatus?.is_active){
    view('adminBillingView');
    const expiry=adminStatus?.expires_at?new Date(adminStatus.expires_at):null;
    $('adminBillingExpiry').textContent=adminStatus?.access_locked
      ?'Your administrator access is locked. Pay ₦7,500 to regain access, or wait for the Head Administrator to unlock it with free access.'
      :expiry&&expiry.getTime()>Date.now()
        ?'Your access expires '+expiry.toLocaleString(selectedLanguage)+'.'
        :'Your administrator access has expired. Renew to reopen your workspace.';
    $('renewAdminAccessBtn').disabled=false;
    return;
   }
   await showBrandSplash(selectedRegion);
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.remove('selected');
  $('customerIdOption').setAttribute('aria-pressed','false');
  $('continueCustomerId').disabled=true;
  $('customerIdMessage').textContent='';
  if(sessionStorage.getItem('bankCustomerIdConfirmed')===current.id){
    view('customerView');await loadCustomer();setupRealtime();
  }else{
    view('customerIdConfirmView');
  }
 }catch(err){$('authMessage').textContent=err.message;view('authView')}
}
async function loadAccount(){const {data,error}=await sb.from('bank_accounts').select('*').or('user_id.eq.'+current.id+',customer_id.eq.'+current.id).maybeSingle();if(error)throw error;if(!data)throw Error('BANK account not found.');account=data;return data}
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
 $('recipientCurrency').innerHTML='<option value="'+esc(a.currency)+'">'+esc(a.currency)+'</option>';$('recipientCurrency').value=a.currency;const transferAmount=$('transferForm').elements.amount;transferAmount.min=['KRW','JPY'].includes(a.currency)?'1':'0.01';transferAmount.step=['KRW','JPY'].includes(a.currency)?'1':'0.01'
 const {data:t,error:te}=await sb.from('bank_activity').select('*').eq('account_id',a.id).order('created_at',{ascending:false}).limit(30);
 if(te)throw te;
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{const type=String(x.activity_type||'').toLowerCase();const kind=/deposit/.test(type)?'Deposit':/transfer_sent/.test(type)?'FAST transfer sent':/transfer_received/.test(type)?'FAST transfer received':/credit|refund/.test(type)?'Account credit':'Account activity';const description=/deposit/.test(type)?'Deposit recorded':/transfer_sent/.test(type)?'FAST transfer sent':/transfer_received/.test(type)?'FAST transfer received':/credit|refund/.test(type)?'Account credit recorded':'';const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<div class="activity-item"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b><small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</div>'}).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
 loadCustomerNotes().catch(err=>say(err.message));
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset();$('customerNoteForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadSelectedCustomerNotes(c.profile_id).catch(err=>say(err.message));loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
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
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest updates…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const [{data:messages,error:messageError},{data:announcements,error:announcementError}]=await Promise.all([
   sb.from('bank_messages').select('id,subject,message,created_at').eq('customer_id',userId).eq('admin_published',true).order('created_at',{ascending:false}).limit(1),
   sb.from('bank_announcements').select('id,title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1)
  ]);
  if(current?.id!==userId)return;
  if(messageError)throw messageError;if(announcementError)throw announcementError;
  const cards=[],announcement=(announcements||[])[0],privateNote=(messages||[])[0];
  if(announcement)cards.push('<article class="message-card new"><b>'+esc(announcement.title||'FAST account update')+'</b><p>'+esc(announcement.message||'')+'</p><small>'+new Date(announcement.created_at).toLocaleString(selectedLanguage)+'</small></article>');
  if(privateNote)cards.push('<article class="message-card"><b>'+esc(privateNote.subject||'Account update')+'</b><p>'+esc(privateNote.message||'')+'</p><small>'+new Date(privateNote.created_at).toLocaleString(selectedLanguage)+'</small></article>');
  $('customerNotesPanel').classList.remove('hidden');$('customerNotes').innerHTML=cards.join('')||'<p class="muted">No current account update.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
$('customerNoteForm').onsubmit=async e=>{e.preventDefault();if(!selectedAdminCustomer){say('Select an account first.');return}const f=new FormData(e.target);try{const result=await callBankFunction('publish-customer-note',{customer_id:selectedAdminCustomer.profile_id,subject:f.get('subject'),message:f.get('message')});say(result.message||'Private account note published.');e.target.reset();await loadSelectedCustomerNotes(selectedAdminCustomer.profile_id)}catch(err){say(err.message)}};
async function loadHeadAdmins(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/head-admin-list',{headers:{Authorization:'Bearer '+session.access_token}});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'Could not load administrator accounts.');
 const rows=result.administrators||[];
 $('headAdminAccounts').innerHTML=rows.map(a=>{
  const status=a.access_locked?'Locked':a.free_access?'Free access':a.access_active?'Paid access active':'Payment required';
  const expiry=a.expires_at?new Date(a.expires_at).toLocaleString():'—';
  const action=a.access_locked?'unlock':'lock';
  const label=a.access_locked?'Unlock with free access':'Lock administrator';
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(!window.confirm(action==='lock'?'Lock this administrator? They will need to pay to regain access. Unlocking later will grant free access.':'Unlock this administrator and grant free access?'))return;
 button.disabled=true;
 try{
  const {data:{session}}=await sb.auth.getSession();
  const response=await fetch('/.netlify/functions/head-admin-set-access',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({admin_id:adminId,action})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Access could not be changed.');
  say(result.message||'Administrator access updated.');
  await loadHeadAdmins();
 }catch(error){say(error.message||'Administrator access could not be changed.');button.disabled=false}
});
let editingAnnouncementId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(50);
 if(error)throw error;
 $('adminAnnouncements').innerHTML=(data||[]).map(n=>'<article class="message-card"><b>'+esc(n.title)+'</b><p>'+esc(n.message)+'</p><small>'+new Date(n.created_at).toLocaleString(selectedLanguage)+' · '+(n.is_published?'Published':'Unpublished')+'</small><div class="announcement-actions"><button type="button" class="secondary" data-announcement-edit="'+esc(n.id)+'">Edit</button><button type="button" class="secondary" data-announcement-delete="'+esc(n.id)+'">Delete</button></div></article>').join('')||'<p class="muted">No group notices have been published.</p>';
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),title=String(f.get('title')||'').trim(),message=String(f.get('message')||'').trim();
 if(!title||!message){say('Enter a title and message.');return}
 try{
  const values={title,message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  const result=editingAnnouncementId
   ?await sb.from('bank_announcements').update(values).eq('id',editingAnnouncementId).eq('created_by',current.id).select('id')
   :await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
  if(result.error)throw result.error;if(!result.data?.length)throw new Error('The notice could not be saved for this administrator workspace.');
  editingAnnouncementId=null;e.target.reset();$('announcementSubmit').textContent='Publish group notice';$('announcementCancel').classList.add('hidden');await loadAdminAnnouncements();say('Group notice published to customers in your workspace.');
 }catch(error){say(error.message||'The group notice could not be saved.')}
};
$('announcementCancel').onclick=()=>{editingAnnouncementId=null;$('announcementForm').reset();$('announcementSubmit').textContent='Publish group notice';$('announcementCancel').classList.add('hidden')};
$('adminAnnouncements').addEventListener('click',async e=>{
 const edit=e.target.closest('[data-announcement-edit]'),del=e.target.closest('[data-announcement-delete]');
 if(edit){
  const {data,error}=await sb.from('bank_announcements').select('id,title,message').eq('id',edit.dataset.announcementEdit).eq('created_by',current.id).maybeSingle();
  if(error||!data){say(error?.message||'Notice not found.');return}
  editingAnnouncementId=data.id;$('announcementForm').elements.title.value=data.title;$('announcementForm').elements.message.value=data.message;$('announcementSubmit').textContent='Save changes';$('announcementCancel').classList.remove('hidden');$('announcementForm').scrollIntoView({behavior:'smooth',block:'center'});
 }
 if(del){
  if(!window.confirm('Delete this group notice for all customers in your workspace?'))return;
  del.disabled=true;
  try{const {data,error}=await sb.from('bank_announcements').delete().eq('id',del.dataset.announcementDelete).eq('created_by',current.id).select('id');if(error)throw error;if(!data?.length)throw new Error('Notice not found.');if(editingAnnouncementId===del.dataset.announcementDelete)$('announcementCancel').click();await loadAdminAnnouncements();say('Group notice deleted.')}
  catch(error){say(error.message||'Notice could not be deleted.');del.disabled=false}
 }
});
async function loadAdmin(){
 await loadAdminAnnouncements();
 const {data:joinCode,error:joinCodeError}=await sb.rpc('bank_admin_join_code');if(joinCodeError)throw joinCodeError;adminJoinCode=String(joinCode||'');$('adminJoinCode').textContent=adminJoinCode||'Unavailable';
 $('rotateAdminJoinCode').onclick=async()=>{if(!window.confirm('Create a new customer security code? The old code will stop working.'))return;try{const {data,error}=await sb.rpc('bank_rotate_join_code');if(error)throw error;adminJoinCode=String(data||'');$('adminJoinCode').textContent=adminJoinCode;say('New customer security code created.')}catch(err){say(err.message)}};
 const {data,error}=await sb.rpc('bank_admin_customer_list');if(error)throw error;customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No accounts yet.</p>';
 if(selectedAdminCustomer){const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);if(fresh)selectAdminCustomer(fresh);else{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null}}

}
let realtimeRefreshBound=false,refreshTimer=null;
async function refreshCurrentView(){
 if(!current||document.visibilityState!=='visible')return;
 try{
  if(isAdmin){
   const {data,error}=await sb.rpc('bank_admin_access_status');if(error)throw error;
   const status=Array.isArray(data)?data[0]:data;
   if(!status?.is_active){
    view('adminBillingView');
    const expiry=status?.expires_at?new Date(status.expires_at):null;
    $('adminBillingExpiry').textContent=status?.access_locked
      ?'Your administrator access is locked. Pay ₦7,500 to regain access, or wait for the Head Administrator to unlock it with free access.'
      :expiry&&expiry.getTime()>Date.now()
        ?'Your access expires '+expiry.toLocaleString(selectedLanguage)+'.'
        :'Your administrator access has expired. Renew to reopen your workspace.';
    return;
   }
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
}
function handleCustomerNoteInsert(payload){
 if(!isAdmin&&payload?.new?.admin_published){
  say('New account update: '+String(payload.new.subject||'A new note has arrived'));
  loadCustomerNotes().catch(e=>say(e.message));
 }
}
function setupRealtime(){
 if(channel)sb.removeChannel(channel);if(refreshTimer)clearInterval(refreshTimer);
 let live=sb.channel('account-live-'+current.id);
 if(isAdmin){
  live=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts'},refreshCurrentView)
   .on('postgres_changes',{event:'*',schema:'public',table:'bank_activity'},refreshCurrentView);
 }else if(account){
  live=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts',filter:'id=eq.'+account.id},refreshCurrentView)
   .on('postgres_changes',{event:'*',schema:'public',table:'bank_activity',filter:'account_id=eq.'+account.id},refreshCurrentView)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'bank_messages',filter:'customer_id=eq.'+current.id},handleCustomerNoteInsert);
 }
 channel=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_announcements'},refreshCurrentView).subscribe();
 if(!realtimeRefreshBound){window.addEventListener('focus',refreshCurrentView);document.addEventListener('visibilitychange',refreshCurrentView);realtimeRefreshBound=true}
 refreshTimer=window.setInterval(refreshCurrentView,10000);
}


$('transferButton').onclick=()=>{$('transactionPanel').classList.remove('hidden');$('settingsPanel').classList.add('hidden');$('transactionPanel').scrollIntoView({behavior:'smooth',block:'start'})};
$('closeServiceNotice').onclick=()=> $('serviceNoticeModal').classList.add('hidden');
$('closeTransactionPanel').onclick=()=> $('transactionPanel').classList.add('hidden');
$('settingsButton')?.addEventListener('click',()=>{$('settingsPanel')?.classList.remove('hidden');$('transactionPanel').classList.add('hidden');$('settingsPanel')?.scrollIntoView({behavior:'smooth',block:'start'})});
$('closeSettingsPanel').onclick=()=> $('settingsPanel').classList.add('hidden');
function showTransferNotice(subject,message){$('transferNoticeTitle').textContent=subject||'Account notice';$('transferNoticeMessage').textContent=message||'';$('transferNoticeModal').classList.remove('hidden');return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}})}
let transferBusy=false,transferRequestId=null;
function newTransferRequestId(){
 if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
 const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
$('transferForm').addEventListener('input',()=>{if(!transferBusy)transferRequestId=null});
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const f=new FormData(e.target);
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 try{
  transferRequestId=transferRequestId||newTransferRequestId();
  const {data,error}=await sb.rpc('bank_internal_transfer',{
   p_recipient_bank_name:f.get('recipient_bank_name'),
   p_recipient_account_name:f.get('recipient_account_name'),
   p_recipient_account_number:f.get('recipient_account_number'),
   p_recipient_email:f.get('recipient_email'),
   p_recipient_currency:f.get('recipient_currency'),
   p_amount:Number(f.get('amount')),
   p_request_id:transferRequestId
  });
  if(error)throw error;
  const completed=Array.isArray(data)?data[0]:data;
  if(!completed?.reference)throw new Error('The transfer result could not be confirmed.');
  e.target.reset();transferRequestId=null;
  $('transactionPanel').classList.add('hidden');
  try{await loadCustomer()}catch(refreshError){say('FAST transfer completed. Refresh the account screen to view the latest balance.')}
  await new Promise(resolve=>setTimeout(resolve,5000));
  try{await loadCustomer()}catch(refreshError){say('FAST transfer was posted. Refresh the account screen to load the latest balance.')}
  let latestAnnouncement=null;
  try{
   const {data:announcements,error:announcementError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
   if(announcementError)throw announcementError;
   latestAnnouncement=(announcements||[])[0]||null;
  }catch(noticeError){say('FAST transfer was posted, but the latest account notice could not be loaded.')}
  if(latestAnnouncement)await showTransferNotice(latestAnnouncement.title||'FAST account update',latestAnnouncement.message||'');
  else await showTransferNotice('FAST transfer successful','Your FAST account-to-account transfer to '+(completed.recipient_name||'the recipient')+' was posted to the internal account ledger. Reference: '+completed.reference);
 }catch(err){
  await showTransferNotice('FAST transfer not completed',err.message||'Please check the recipient details and try again.');
 }finally{
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const {data,error}=await sb.rpc('bank_admin_credit',{p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),p_reference:f.get('reference')||null});if(error)throw error;const chosen=customers.find(c=>c.account_id===f.get('account_id'));e.target.reset();await loadAdmin();say('Credit recorded in '+(data?.[0]?.currency||chosen?.currency||'the account currency')+'. The account balance is updated.');if(chosen&&data?.[0]){try{await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,amount:Number(f.get('amount')),currency:data[0].currency,balance:data[0].balance,reference:data[0].reference});say('Account balance updated and email notification sent.')}catch(mailError){say('Account balance updated, but the email notification failed: '+mailError.message)}}}catch(err){say(err.message)}};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='BANK password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing FAST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…',customerNoteForm:'Publishing note…'};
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

sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){view('authView');$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('loginForm').classList.add('hidden');$('signupForm').classList.add('hidden');document.querySelector('.tabs').classList.add('hidden');$('setPasswordForm').classList.remove('hidden')}else if(event==='SIGNED_OUT'){if(localStorage.getItem('bankAdminMode')==='true')showAdminAuthScreen();else showLoginScreen()}else if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))setTimeout(load,0)});
const passwordRecoveryLink=/type=recovery/i.test(location.hash)||new URLSearchParams(location.search).has('code');
const magicLinkReturn=/type=magiclink/i.test(location.hash)||(/access_token=/i.test(location.hash)&&!passwordRecoveryLink);
const isAdminPaymentReturn=new URLSearchParams(location.search).get('admin_payment')==='return';
if(isAdminPaymentReturn){sb.auth.getSession().then(({data})=>{if(data?.session)load().catch(()=>showRegionPicker('login'));else showRegionPicker('login')})}
else if(magicLinkReturn){sb.auth.getSession().then(({data,error})=>{if(error||!data?.session){showRegionPicker('login');return}history.replaceState(null,'',location.pathname+location.search);load().catch(err=>{ $('authMessage').textContent=err.message||'Secure sign-in could not be completed.';showRegionPicker('login')})})}
else if(!passwordRecoveryLink){sb.auth.getSession().then(async({data,error})=>{if(error){localStorage.removeItem('bankAdminMode');$('authMessage').textContent=error.message;showRegionPicker('login');return}if(data?.session)await sb.auth.signOut({scope:'local'});localStorage.removeItem('bankAdminMode');adminLoginRequested=false;showRegionPicker('login')})}
// Do not sign account holders out when they switch tabs, open another app, or return from the background.
// Supabase keeps each browser/device session separately; the explicit sign-out button remains local.
})();,'es'],GB:['United Kingdom','GBP','£','en']};
const fastNetworkCopy={en:'FAST account network: transfers are recorded only between active accounts on this platform. External bank settlement is not available.',ko:'FAST 계정 네트워크: 이 플랫폼에 등록된 활성 계정 간에만 이체가 기록됩니다. 외부 은행 결제는 지원되지 않습니다.',ja:'FAST口座ネットワーク：このプラットフォームに登録された有効な口座間のみ振込が記録されます。外部銀行への決済には対応していません。',th:'เครือข่ายบัญชี FAST: บันทึกการโอนระหว่างบัญชีที่ใช้งานอยู่บนแพลตฟอร์มนี้เท่านั้น ไม่รองรับการชำระเงินผ่านธนาคารภายนอก',es:'Red de cuentas FAST: las transferencias se registran únicamente entre cuentas activas de esta plataforma. No se realizan liquidaciones bancarias externas.'};
const fastTransferHintCopy={en:'FAST transfers are available only between active accounts registered on this platform. Enter the recipient’s matching account details.',ko:'FAST 송금은 이 플랫폼에 등록된 활성 계정 간에만 가능합니다. 받는 사람의 일치하는 계정 정보를 입력하세요.',ja:'FAST振込は、このプラットフォームに登録された有効な口座間でのみ利用できます。受取人の一致する口座情報を入力してください。',th:'การโอน FAST ใช้ได้เฉพาะระหว่างบัญชีที่ใช้งานอยู่บนแพลตฟอร์มนี้เท่านั้น โปรดกรอกรายละเอียดบัญชีผู้รับให้ตรงกัน',es:'Las transferencias FAST solo están disponibles entre cuentas activas registradas en esta plataforma. Introduce los datos coincidentes de la cuenta receptora.'};
function updateFastNetworkNotice(){const notice=$('fastNetworkNotice');if(notice)notice.textContent=fastNetworkCopy[selectedLanguage]||fastNetworkCopy.en;const hint=$('fastTransferHint');if(hint)hint.textContent=fastTransferHintCopy[selectedLanguage]||fastTransferHintCopy.en}
function fastTransferSuccessMessage(recipient,reference){
 const messages={en:'Your FAST account-to-account transfer to '+recipient+' was posted to the internal account ledger. Reference: '+reference,ko:recipient+'님에게 보낸 FAST 계정 간 송금이 내부 계정 원장에 기록되었습니다. 참조 번호: '+reference,ja:recipient+'さんへのFAST口座間振込が内部口座台帳に記録されました。照会番号: '+reference,th:'บันทึกการโอน FAST ไปยัง '+recipient+' ในบัญชีภายในแล้ว หมายเลขอ้างอิง: '+reference,es:'La transferencia FAST a '+recipient+' se registró en el libro interno de cuentas. Referencia: '+reference};
 return messages[selectedLanguage]||messages.en;
}

let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Admin');
 adminHoldButton.title='Administrator access';
 adminHoldButton.textContent='';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('loginEmailLabel').classList.remove('hidden');
  $('loginForm').elements.email.type='email';$('loginForm').elements.email.value=localStorage.getItem('bankAdminLoginEmail')||'';
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.remove('hidden');
  $('backToCustomerLogin').classList.remove('hidden');
  $('signupForm').classList.add('hidden');
  $('adminSignupForm').classList.add('hidden');
  $('setPasswordForm').classList.add('hidden');
  if(languageToggle)languageToggle.hidden=true;
  $('authMessage').textContent='Administrator sign-in. Use your administrator email and password.';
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

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);if($('topbarBankName'))$('topbarBankName').textContent='FAST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('backToCustomerLogin').classList.remove('hidden');$('loginEmailLabel').classList.remove('hidden');$('loginForm').elements.email.type='email';$('loginForm').elements.email.value=localStorage.getItem('bankAdminLoginEmail')||'';$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.remove('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankLogo').src=brand.logo;$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;const emailInput=$('loginForm').elements.email;emailInput.type='hidden';$('loginEmailLabel').classList.add('hidden');syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
const regionBrandNames={US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
const regionBrandLogos={US:'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg',KR:'https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif',JP:'https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif',TH:'https://www.kasikornbank.com/SiteCollectionDocuments/about/img/logo/master-brand.png',EU:'https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg',MX:'https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg',GB:'https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg'};
function applyRegionBrand(code){
 const bankName=regionBrandNames[code]||'BANK';
 const logo=regionBrandLogos[code]||'';
 const region=regions[code]?.[0]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='';
 if($('dashboardBankName'))$('dashboardBankName').textContent='';
 if($('authBankName'))$('authBankName').textContent='';
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region;
 return {bankName,logo,region};
}
async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent=brand.bankName;
 $('splashBrandRegion').textContent=brand.region;
 document.body.dataset.region=code;
 const preload=new Image();preload.decoding='sync';
 
 const logoReady=new Promise(resolve=>{
  let settled=false;const finish=()=>{if(settled)return;settled=true;resolve()};
  preload.onload=finish;preload.onerror=finish;setTimeout(finish,3500);
 });
 preload.src=brand.logo;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 if(preload.complete)await Promise.resolve();
 else await logoReady;
 const logoFailed=preload.naturalWidth===0;
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(!img)return;
  img.alt=brand.bankName+' logo';
  img.dataset.logoFailed=logoFailed?'true':'false';
  img.style.visibility=logoFailed?'hidden':'visible';
  img.onload=()=>{img.style.visibility='visible';img.dataset.logoFailed='false'};
  img.onerror=()=>{img.style.visibility='hidden';img.dataset.logoFailed='true'};
 });
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const saved=localStorage.getItem('bankLoginEmail')||'';const email=$('loginForm').elements.email;email.type='hidden';email.value=saved;$('loginEmailLabel').classList.add('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];localStorage.setItem('bankSelectedRegion',code);
 document.body.dataset.region=code;document.documentElement.lang=selectedLanguage;
 if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
 $('signupCountry').value=code;$('signupRegionLabel').textContent='Selected region: '+regions[code][0]+' · '+regions[code][1];
 $('authRegionLabel').textContent='Selected language and region: '+regions[code][0]+' · '+regions[code][1];
 const purpose=regionPickerPurpose;regionPickerPurpose='login';
 if(languageToggle)languageToggle.hidden=true;
 await showBrandSplash(code);
 if(purpose==='signup'){
  showCustomerSignup();
 }else{
  showLoginScreen();
 }
 setTimeout(()=>window.BANK_I18N?.apply(selectedLanguage),0)
}
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankLogo').src=brand.logo;$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
const browserLanguage=(navigator.language||'en').slice(0,2).toLowerCase();
const browserLanguageRegion={ko:'KR',ja:'JP',th:'TH',es:'MX'};
const initialRegion=browserLanguageRegion[browserLanguage]||'US';
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{if(!adminLoginRequested)return;localStorage.setItem('bankAdminMode','true');$('loginForm').classList.add('hidden');$('adminSignupForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');$('authMessage').textContent=''};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.remove('hidden');$('loginEmailLabel').classList.remove('hidden');$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('customerIdOption').onclick=()=>{
 $('customerIdOption').classList.add('selected');
 $('customerIdOption').setAttribute('aria-pressed','true');
 $('continueCustomerId').disabled=false;
};
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 try{
  await showBrandSplash(selectedRegion);
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');await loadCustomer();setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
 }
};
$('logoutBtn').onclick=async()=>{sessionStorage.removeItem('bankCustomerIdConfirmed');current=null;await sb.auth.signOut({scope:'local'});showLoginScreen()};
$('backToCustomerLogin')?.addEventListener('click',()=>showLoginScreen());
async function uploadAvatar(id,file){if(!file)return null;if(file.size>5*1024*1024)throw Error('Photo must be 5 MB or smaller.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use a JPG, PNG or WebP photo.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=id+'/profile.'+ext;const {error}=await sb.storage.from('bank-avatars').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;return path}
async function photoUrl(path){if(!path)return '';const {data,error}=await sb.storage.from('bank-avatars').createSignedUrl(path,3600);return error?'':data.signedUrl}
async function ensureAccount(){const {data:{user}}=await sb.auth.getUser();if(!user)throw Error('Please sign in again.');const {data:p,error}=await sb.from('bank_profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw error;if(!p)throw Error('Your profile setup is incomplete. Please try again later.');const {error:ae}=await sb.rpc('bank_create_account');if(ae)throw ae;return {user,p}}
$('signupForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Your  passwords do not match.';
 if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';
 $('authMessage').textContent='Creating your  account…';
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
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const rememberedEmail=adminLoginRequested?localStorage.getItem('bankAdminLoginEmail'):localStorage.getItem('bankLoginEmail');const email=String(f.get('email')||rememberedEmail||'').trim().toLowerCase();if(!email){$('authMessage').textContent='This device has no saved customer sign-in yet. Create your customer account on this device first, or use your account recovery process.';return}$('authMessage').textContent='Signing in…';if(!adminLoginRequested)sessionStorage.removeItem('bankCustomerIdConfirmed');
const {error}=await sb.auth.signInWithPassword({email,password:f.get('password')});if(error){$('authMessage').textContent=error.message;return}localStorage.setItem(adminLoginRequested?'bankAdminLoginEmail':'bankLoginEmail',email);if(adminLoginRequested)localStorage.setItem('bankAdminMode','true');else localStorage.removeItem('bankAdminMode');};
$('linkThisDeviceBtn').onclick=()=>{
 $('loginForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');
 $('linkThisDeviceBtn').classList.add('hidden');$('deviceLinkPanel').classList.remove('hidden');
 $('deviceLinkMessage').textContent='';
};
$('backFromDeviceLinkBtn').onclick=()=>{
 $('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');
 $('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');
 $('deviceLinkMessage').textContent='';
};
$('deviceLinkForm').onsubmit=async e=>{
 e.preventDefault();const email=String(new FormData(e.target).get('email')||'').trim().toLowerCase();
 $('deviceLinkMessage').textContent='Sending a secure sign-in link…';
 try{
  const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:'https://bank-m261.netlify.app/'}});
  if(error)throw error;
  $('deviceLinkMessage').textContent='If this email belongs to a BANK customer account, a one-time sign-in link has been sent. Open it on this device.';
  e.target.reset();
 }catch(error){
  $('deviceLinkMessage').textContent='The secure link could not be sent. Check the registered email and try again later.';
 }
};
$('resetPasswordFromDeviceBtn').onclick=async()=>{
 const email=String($('deviceLinkForm').elements.email.value||'').trim().toLowerCase();
 if(!email){$('deviceLinkMessage').textContent='Enter your registered email first.';return}
 $('deviceLinkMessage').textContent='Sending a password reset link…';
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://bank-m261.netlify.app/'});
 $('deviceLinkMessage').textContent=error?'The password reset link could not be sent. Please try again later.':'If this email belongs to a BANK account, a password reset link has been sent.';
};
$('forgotPasswordBtn').onclick=async()=>{
 const rememberedEmail=adminLoginRequested?localStorage.getItem('bankAdminLoginEmail'):localStorage.getItem('bankLoginEmail');
 const email=$('loginForm').elements.email.value.trim()||rememberedEmail||'';
 if(!email){$('linkThisDeviceBtn').click();$('deviceLinkMessage').textContent='Enter your registered email to receive a secure password reset link.';return}
 $('authMessage').textContent='Sending password reset email…';
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://bank-m261.netlify.app/'});
 $('authMessage').textContent=error?'Password reset could not be sent: '+error.message:'If this email belongs to a BANK account, a password reset link has been sent.';
};

$('renewAdminAccessBtn').onclick=async()=>{
 const button=$('renewAdminAccessBtn');button.disabled=true;$('adminBillingMessage').textContent='Connecting to Paystack…';
 try{
  const result=await callBankFunction('create-admin-payment',{});
  if(!result.authorization_url)throw new Error('Paystack did not return a payment page.');
  window.location.assign(result.authorization_url);
 }catch(error){$('adminBillingMessage').textContent=error.message||'Could not start renewal.';button.disabled=false}
};
async function load(){
 const {data:{user}}=await sb.auth.getUser();
 if(!user){current=null;localStorage.removeItem('bankAdminMode');adminLoginRequested=false;showRegionPicker('login');return}
 
 try{
  current=user;
  const callbackParams=new URLSearchParams(location.search);
  const paymentReference=callbackParams.get('reference');
  if(callbackParams.get('admin_payment')==='return'&&paymentReference){
   $('adminBillingMessage').textContent='Checking your Paystack payment…';
   try{
    const verified=await callBankFunction('verify-admin-payment',{reference:paymentReference});
    if(verified.paid){$('adminBillingMessage').textContent='Payment confirmed. Your seven-day administrator access is active.'}
    else{$('adminBillingMessage').textContent='Payment is not confirmed yet. Please wait a moment and check again.'}
   }catch(paymentError){$('adminBillingMessage').textContent=paymentError.message||'Payment verification is still pending.'}
   history.replaceState({},document.title,location.pathname);
  }
  const {data:statusRows,error:statusError}=await sb.rpc('bank_admin_access_status');
  if(statusError)throw statusError;
  const adminStatus=Array.isArray(statusRows)?statusRows[0]:statusRows;
  isAdmin=!!adminStatus?.is_admin;
  isHeadAdmin=!!adminStatus?.is_head_admin;
  if(adminLoginRequested&&!isAdmin){
   adminLoginRequested=false;current=null;await sb.auth.signOut({scope:'local'});
   showAdminAuthScreen();$('authMessage').textContent='This account does not have administrator access.';return;
  }
  if(isAdmin&&!adminLoginRequested){
   current=null;await sb.auth.signOut({scope:'local'});isAdmin=false;isHeadAdmin=false;
   showLoginScreen();$('authMessage').textContent='Administrators must sign in through the yellow Admin button.';return;
  }
  if(isAdmin){
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='FAST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage=regions[selectedRegion]?.[3]||'en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang=selectedLanguage;
   if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){await showBrandSplash(selectedRegion);view('headAdminView');await loadHeadAdmins();setupRealtime();return;}
   if(!adminStatus?.is_active){
    view('adminBillingView');
    const expiry=adminStatus?.expires_at?new Date(adminStatus.expires_at):null;
    $('adminBillingExpiry').textContent=adminStatus?.access_locked
      ?'Your administrator access is locked. Pay ₦7,500 to regain access, or wait for the Head Administrator to unlock it with free access.'
      :expiry&&expiry.getTime()>Date.now()
        ?'Your access expires '+expiry.toLocaleString(selectedLanguage)+'.'
        :'Your administrator access has expired. Renew to reopen your workspace.';
    $('renewAdminAccessBtn').disabled=false;
    return;
   }
   await showBrandSplash(selectedRegion);
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.remove('selected');
  $('customerIdOption').setAttribute('aria-pressed','false');
  $('continueCustomerId').disabled=true;
  $('customerIdMessage').textContent='';
  if(sessionStorage.getItem('bankCustomerIdConfirmed')===current.id){
    view('customerView');await loadCustomer();setupRealtime();
  }else{
    view('customerIdConfirmView');
  }
 }catch(err){$('authMessage').textContent=err.message;view('authView')}
}
async function loadAccount(){const {data,error}=await sb.from('bank_accounts').select('*').or('user_id.eq.'+current.id+',customer_id.eq.'+current.id).maybeSingle();if(error)throw error;if(!data)throw Error('BANK account not found.');account=data;return data}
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
 $('recipientCurrency').innerHTML='<option value="'+esc(a.currency)+'">'+esc(a.currency)+'</option>';$('recipientCurrency').value=a.currency;const transferAmount=$('transferForm').elements.amount;transferAmount.min=['KRW','JPY'].includes(a.currency)?'1':'0.01';transferAmount.step=['KRW','JPY'].includes(a.currency)?'1':'0.01'
 const {data:t,error:te}=await sb.from('bank_activity').select('*').eq('account_id',a.id).order('created_at',{ascending:false}).limit(30);
 if(te)throw te;
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{const type=String(x.activity_type||'').toLowerCase();const kind=/deposit/.test(type)?'Deposit':/transfer_sent/.test(type)?'FAST transfer sent':/transfer_received/.test(type)?'FAST transfer received':/credit|refund/.test(type)?'Account credit':'Account activity';const description=/deposit/.test(type)?'Deposit recorded':/transfer_sent/.test(type)?'FAST transfer sent':/transfer_received/.test(type)?'FAST transfer received':/credit|refund/.test(type)?'Account credit recorded':'';const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<div class="activity-item"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b><small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</div>'}).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
 loadCustomerNotes().catch(err=>say(err.message));
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset();$('customerNoteForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadSelectedCustomerNotes(c.profile_id).catch(err=>say(err.message));loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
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
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest updates…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const [{data:messages,error:messageError},{data:announcements,error:announcementError}]=await Promise.all([
   sb.from('bank_messages').select('id,subject,message,created_at').eq('customer_id',userId).eq('admin_published',true).order('created_at',{ascending:false}).limit(1),
   sb.from('bank_announcements').select('id,title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1)
  ]);
  if(current?.id!==userId)return;
  if(messageError)throw messageError;if(announcementError)throw announcementError;
  const cards=[],announcement=(announcements||[])[0],privateNote=(messages||[])[0];
  if(announcement)cards.push('<article class="message-card new"><b>'+esc(announcement.title||'FAST account update')+'</b><p>'+esc(announcement.message||'')+'</p><small>'+new Date(announcement.created_at).toLocaleString(selectedLanguage)+'</small></article>');
  if(privateNote)cards.push('<article class="message-card"><b>'+esc(privateNote.subject||'Account update')+'</b><p>'+esc(privateNote.message||'')+'</p><small>'+new Date(privateNote.created_at).toLocaleString(selectedLanguage)+'</small></article>');
  $('customerNotesPanel').classList.remove('hidden');$('customerNotes').innerHTML=cards.join('')||'<p class="muted">No current account update.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
$('customerNoteForm').onsubmit=async e=>{e.preventDefault();if(!selectedAdminCustomer){say('Select an account first.');return}const f=new FormData(e.target);try{const result=await callBankFunction('publish-customer-note',{customer_id:selectedAdminCustomer.profile_id,subject:f.get('subject'),message:f.get('message')});say(result.message||'Private account note published.');e.target.reset();await loadSelectedCustomerNotes(selectedAdminCustomer.profile_id)}catch(err){say(err.message)}};
async function loadHeadAdmins(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/head-admin-list',{headers:{Authorization:'Bearer '+session.access_token}});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'Could not load administrator accounts.');
 const rows=result.administrators||[];
 $('headAdminAccounts').innerHTML=rows.map(a=>{
  const status=a.access_locked?'Locked':a.free_access?'Free access':a.access_active?'Paid access active':'Payment required';
  const expiry=a.expires_at?new Date(a.expires_at).toLocaleString():'—';
  const action=a.access_locked?'unlock':'lock';
  const label=a.access_locked?'Unlock with free access':'Lock administrator';
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(!window.confirm(action==='lock'?'Lock this administrator? They will need to pay to regain access. Unlocking later will grant free access.':'Unlock this administrator and grant free access?'))return;
 button.disabled=true;
 try{
  const {data:{session}}=await sb.auth.getSession();
  const response=await fetch('/.netlify/functions/head-admin-set-access',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({admin_id:adminId,action})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Access could not be changed.');
  say(result.message||'Administrator access updated.');
  await loadHeadAdmins();
 }catch(error){say(error.message||'Administrator access could not be changed.');button.disabled=false}
});
let editingAnnouncementId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(50);
 if(error)throw error;
 $('adminAnnouncements').innerHTML=(data||[]).map(n=>'<article class="message-card"><b>'+esc(n.title)+'</b><p>'+esc(n.message)+'</p><small>'+new Date(n.created_at).toLocaleString(selectedLanguage)+' · '+(n.is_published?'Published':'Unpublished')+'</small><div class="announcement-actions"><button type="button" class="secondary" data-announcement-edit="'+esc(n.id)+'">Edit</button><button type="button" class="secondary" data-announcement-delete="'+esc(n.id)+'">Delete</button></div></article>').join('')||'<p class="muted">No group notices have been published.</p>';
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),title=String(f.get('title')||'').trim(),message=String(f.get('message')||'').trim();
 if(!title||!message){say('Enter a title and message.');return}
 try{
  const values={title,message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  const result=editingAnnouncementId
   ?await sb.from('bank_announcements').update(values).eq('id',editingAnnouncementId).eq('created_by',current.id).select('id')
   :await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
  if(result.error)throw result.error;if(!result.data?.length)throw new Error('The notice could not be saved for this administrator workspace.');
  editingAnnouncementId=null;e.target.reset();$('announcementSubmit').textContent='Publish group notice';$('announcementCancel').classList.add('hidden');await loadAdminAnnouncements();say('Group notice published to customers in your workspace.');
 }catch(error){say(error.message||'The group notice could not be saved.')}
};
$('announcementCancel').onclick=()=>{editingAnnouncementId=null;$('announcementForm').reset();$('announcementSubmit').textContent='Publish group notice';$('announcementCancel').classList.add('hidden')};
$('adminAnnouncements').addEventListener('click',async e=>{
 const edit=e.target.closest('[data-announcement-edit]'),del=e.target.closest('[data-announcement-delete]');
 if(edit){
  const {data,error}=await sb.from('bank_announcements').select('id,title,message').eq('id',edit.dataset.announcementEdit).eq('created_by',current.id).maybeSingle();
  if(error||!data){say(error?.message||'Notice not found.');return}
  editingAnnouncementId=data.id;$('announcementForm').elements.title.value=data.title;$('announcementForm').elements.message.value=data.message;$('announcementSubmit').textContent='Save changes';$('announcementCancel').classList.remove('hidden');$('announcementForm').scrollIntoView({behavior:'smooth',block:'center'});
 }
 if(del){
  if(!window.confirm('Delete this group notice for all customers in your workspace?'))return;
  del.disabled=true;
  try{const {data,error}=await sb.from('bank_announcements').delete().eq('id',del.dataset.announcementDelete).eq('created_by',current.id).select('id');if(error)throw error;if(!data?.length)throw new Error('Notice not found.');if(editingAnnouncementId===del.dataset.announcementDelete)$('announcementCancel').click();await loadAdminAnnouncements();say('Group notice deleted.')}
  catch(error){say(error.message||'Notice could not be deleted.');del.disabled=false}
 }
});
async function loadAdmin(){
 await loadAdminAnnouncements();
 const {data:joinCode,error:joinCodeError}=await sb.rpc('bank_admin_join_code');if(joinCodeError)throw joinCodeError;adminJoinCode=String(joinCode||'');$('adminJoinCode').textContent=adminJoinCode||'Unavailable';
 $('rotateAdminJoinCode').onclick=async()=>{if(!window.confirm('Create a new customer security code? The old code will stop working.'))return;try{const {data,error}=await sb.rpc('bank_rotate_join_code');if(error)throw error;adminJoinCode=String(data||'');$('adminJoinCode').textContent=adminJoinCode;say('New customer security code created.')}catch(err){say(err.message)}};
 const {data,error}=await sb.rpc('bank_admin_customer_list');if(error)throw error;customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No accounts yet.</p>';
 if(selectedAdminCustomer){const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);if(fresh)selectAdminCustomer(fresh);else{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null}}

}
let realtimeRefreshBound=false,refreshTimer=null;
async function refreshCurrentView(){
 if(!current||document.visibilityState!=='visible')return;
 try{
  if(isAdmin){
   const {data,error}=await sb.rpc('bank_admin_access_status');if(error)throw error;
   const status=Array.isArray(data)?data[0]:data;
   if(!status?.is_active){
    view('adminBillingView');
    const expiry=status?.expires_at?new Date(status.expires_at):null;
    $('adminBillingExpiry').textContent=status?.access_locked
      ?'Your administrator access is locked. Pay ₦7,500 to regain access, or wait for the Head Administrator to unlock it with free access.'
      :expiry&&expiry.getTime()>Date.now()
        ?'Your access expires '+expiry.toLocaleString(selectedLanguage)+'.'
        :'Your administrator access has expired. Renew to reopen your workspace.';
    return;
   }
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
}
function handleCustomerNoteInsert(payload){
 if(!isAdmin&&payload?.new?.admin_published){
  say('New account update: '+String(payload.new.subject||'A new note has arrived'));
  loadCustomerNotes().catch(e=>say(e.message));
 }
}
function setupRealtime(){
 if(channel)sb.removeChannel(channel);if(refreshTimer)clearInterval(refreshTimer);
 let live=sb.channel('account-live-'+current.id);
 if(isAdmin){
  live=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts'},refreshCurrentView)
   .on('postgres_changes',{event:'*',schema:'public',table:'bank_activity'},refreshCurrentView);
 }else if(account){
  live=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_accounts',filter:'id=eq.'+account.id},refreshCurrentView)
   .on('postgres_changes',{event:'*',schema:'public',table:'bank_activity',filter:'account_id=eq.'+account.id},refreshCurrentView)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'bank_messages',filter:'customer_id=eq.'+current.id},handleCustomerNoteInsert);
 }
 channel=live.on('postgres_changes',{event:'*',schema:'public',table:'bank_announcements'},refreshCurrentView).subscribe();
 if(!realtimeRefreshBound){window.addEventListener('focus',refreshCurrentView);document.addEventListener('visibilitychange',refreshCurrentView);realtimeRefreshBound=true}
 refreshTimer=window.setInterval(refreshCurrentView,10000);
}


$('transferButton').onclick=()=>{$('transactionPanel').classList.remove('hidden');$('settingsPanel').classList.add('hidden');$('transactionPanel').scrollIntoView({behavior:'smooth',block:'start'})};
$('closeServiceNotice').onclick=()=> $('serviceNoticeModal').classList.add('hidden');
$('closeTransactionPanel').onclick=()=> $('transactionPanel').classList.add('hidden');
$('settingsButton')?.addEventListener('click',()=>{$('settingsPanel')?.classList.remove('hidden');$('transactionPanel').classList.add('hidden');$('settingsPanel')?.scrollIntoView({behavior:'smooth',block:'start'})});
$('closeSettingsPanel').onclick=()=> $('settingsPanel').classList.add('hidden');
function showTransferNotice(subject,message){$('transferNoticeTitle').textContent=subject||'Account notice';$('transferNoticeMessage').textContent=message||'';$('transferNoticeModal').classList.remove('hidden');return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}})}
let transferBusy=false,transferRequestId=null;
function newTransferRequestId(){
 if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
 const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
$('transferForm').addEventListener('input',()=>{if(!transferBusy)transferRequestId=null});
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const f=new FormData(e.target);
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 try{
  transferRequestId=transferRequestId||newTransferRequestId();
  const {data,error}=await sb.rpc('bank_internal_transfer',{
   p_recipient_bank_name:f.get('recipient_bank_name'),
   p_recipient_account_name:f.get('recipient_account_name'),
   p_recipient_account_number:f.get('recipient_account_number'),
   p_recipient_email:f.get('recipient_email'),
   p_recipient_currency:f.get('recipient_currency'),
   p_amount:Number(f.get('amount')),
   p_request_id:transferRequestId
  });
  if(error)throw error;
  const completed=Array.isArray(data)?data[0]:data;
  if(!completed?.reference)throw new Error('The transfer result could not be confirmed.');
  e.target.reset();transferRequestId=null;
  $('transactionPanel').classList.add('hidden');
  try{await loadCustomer()}catch(refreshError){say('FAST transfer completed. Refresh the account screen to view the latest balance.')}
  await new Promise(resolve=>setTimeout(resolve,5000));
  try{await loadCustomer()}catch(refreshError){say('FAST transfer was posted. Refresh the account screen to load the latest balance.')}
  let latestAnnouncement=null;
  try{
   const {data:announcements,error:announcementError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
   if(announcementError)throw announcementError;
   latestAnnouncement=(announcements||[])[0]||null;
  }catch(noticeError){say('FAST transfer was posted, but the latest account notice could not be loaded.')}
  if(latestAnnouncement)await showTransferNotice(latestAnnouncement.title||'FAST account update',latestAnnouncement.message||'');
  else await showTransferNotice('FAST transfer successful','Your FAST account-to-account transfer to '+(completed.recipient_name||'the recipient')+' was posted to the internal account ledger. Reference: '+completed.reference);
 }catch(err){
  await showTransferNotice('FAST transfer not completed',err.message||'Please check the recipient details and try again.');
 }finally{
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const {data,error}=await sb.rpc('bank_admin_credit',{p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),p_reference:f.get('reference')||null});if(error)throw error;const chosen=customers.find(c=>c.account_id===f.get('account_id'));e.target.reset();await loadAdmin();say('Credit recorded in '+(data?.[0]?.currency||chosen?.currency||'the account currency')+'. The account balance is updated.');if(chosen&&data?.[0]){try{await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,amount:Number(f.get('amount')),currency:data[0].currency,balance:data[0].balance,reference:data[0].reference});say('Account balance updated and email notification sent.')}catch(mailError){say('Account balance updated, but the email notification failed: '+mailError.message)}}}catch(err){say(err.message)}};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='BANK password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing FAST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…',customerNoteForm:'Publishing note…'};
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

sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){view('authView');$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('loginForm').classList.add('hidden');$('signupForm').classList.add('hidden');document.querySelector('.tabs').classList.add('hidden');$('setPasswordForm').classList.remove('hidden')}else if(event==='SIGNED_OUT'){if(localStorage.getItem('bankAdminMode')==='true')showAdminAuthScreen();else showLoginScreen()}else if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))setTimeout(load,0)});
const passwordRecoveryLink=/type=recovery/i.test(location.hash)||new URLSearchParams(location.search).has('code');
const magicLinkReturn=/type=magiclink/i.test(location.hash)||(/access_token=/i.test(location.hash)&&!passwordRecoveryLink);
const isAdminPaymentReturn=new URLSearchParams(location.search).get('admin_payment')==='return';
if(isAdminPaymentReturn){sb.auth.getSession().then(({data})=>{if(data?.session)load().catch(()=>showRegionPicker('login'));else showRegionPicker('login')})}
else if(magicLinkReturn){sb.auth.getSession().then(({data,error})=>{if(error||!data?.session){showRegionPicker('login');return}history.replaceState(null,'',location.pathname+location.search);load().catch(err=>{ $('authMessage').textContent=err.message||'Secure sign-in could not be completed.';showRegionPicker('login')})})}
else if(!passwordRecoveryLink){sb.auth.getSession().then(async({data,error})=>{if(error){localStorage.removeItem('bankAdminMode');$('authMessage').textContent=error.message;showRegionPicker('login');return}if(data?.session)await sb.auth.signOut({scope:'local'});localStorage.removeItem('bankAdminMode');adminLoginRequested=false;showRegionPicker('login')})}
// Do not sign account holders out when they switch tabs, open another app, or return from the background.
// Supabase keeps each browser/device session separately; the explicit sign-out button remains local.
})();