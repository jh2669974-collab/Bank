(async () => {
const $=id=>document.getElementById(id),cfg=window.BANK_CONFIG||{};
const regions={US:['United States','USD','$','en'],KR:['대한민국','KRW','₩','ko'],JP:['日本','JPY','¥','ja'],TH:['ประเทศไทย','THB','฿','th'],EU:['European Union','EUR','€','en'],MX:['México','MXN','$','es'],GB:['United Kingdom','GBP','£','en'],NG:['Nigeria','NGN','₦','en'],AU:['Australia','AUD','$','en'],IN:['भारत','INR','₹','en'],HK:['香港','HKD','HK$','en'],CN:['中国','CNY','¥','en'],FR:['France','EUR','€','en'],DE:['Deutschland','EUR','€','en'],BR:['Brasil','BRL','R$','es'],CA:['Canada','CAD','$','en'],SA:['المملكة العربية السعودية','SAR','ر.س','en'],QA:['قطر','QAR','ر.ق','en'],ZA:['South Africa','ZAR','R','en'],ES:['España','EUR','€','es'],IT:['Italia','EUR','€','en'],NL:['Nederland','EUR','€','en'],CH:['Schweiz','CHF','CHF','en'],SG:['Singapore','SGD','$','en'],MY:['Malaysia','MYR','RM','en'],ID:['Indonesia','IDR','Rp','en'],PH:['Pilipinas','PHP','₱','en']};
Object.assign(regions,window.BANK_REGION_ADDITIONS?.regions||{});
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={HK:'滙豐銀行',CN:'中国工商银行',FR:'BNP Paribas',DE:'Deutsche Bank',BR:'Itaú Unibanco',CA:'Royal Bank of Canada',SA:'مصرف الراجحي',QA:'بنك قطر الوطني',ZA:'Capitec Bank',ES:'Banco Santander',IT:'UniCredit',NL:'ING',CH:'UBS',SG:'DBS Bank',MY:'Maybank',ID:'Bank Mandiri',PH:'BDO Unibank',AU:'Commonwealth Bank',IN:'भारतीय स्टेट बैंक',NG:'Access Bank',US:'Chase',KR:'KB국민은행',JP:'三菱UFJ銀行',TH:'ธนาคารกสิกรไทย',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 Object.assign(regionBrandNames,window.BANK_REGION_ADDITIONS?.names||{});
 const regionBrandLogos={"HK":"https://commons.wikimedia.org/wiki/Special:FilePath/HSBC_%E6%BB%99%E8%B1%90.svg","AU":"https://commons.wikimedia.org/wiki/Special:FilePath/Commonwealth_Bank_Logo.svg","IN":"https://commons.wikimedia.org/wiki/Special:FilePath/State_Bank_of_India.svg","NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg","CN":"https://commons.wikimedia.org/wiki/Special:FilePath/ICBC_China_logo.svg","FR":"https://commons.wikimedia.org/wiki/Special:FilePath/BNPParibas_logo.svg","DE":"https://commons.wikimedia.org/wiki/Special:FilePath/Deutsche_Bank_logo.svg","BR":"https://commons.wikimedia.org/wiki/Special:FilePath/Ita%C3%BA_Unibanco_logo_2023.svg","CA":"https://commons.wikimedia.org/wiki/Special:FilePath/RBC_logo.jpg","SA":"https://commons.wikimedia.org/wiki/Special:FilePath/Al_Rajhi_Bank_Logo.svg","QA":"https://commons.wikimedia.org/wiki/Special:FilePath/QNB_Logo.svg","ZA":"https://commons.wikimedia.org/wiki/Special:FilePath/Capitec_Bank_logo.svg","ES":"https://commons.wikimedia.org/wiki/Special:FilePath/Banco_Santander_Logotipo.svg","IT":"https://commons.wikimedia.org/wiki/Special:FilePath/UniCredit_logo.svg","NL":"https://commons.wikimedia.org/wiki/Special:FilePath/ING_Group_N.V._Logo.svg","CH":"https://commons.wikimedia.org/wiki/Special:FilePath/UBS_Logo.svg","SG":"https://commons.wikimedia.org/wiki/Special:FilePath/DBS_Bank_Logo.svg","MY":"https://commons.wikimedia.org/wiki/Special:FilePath/Maybank_logo.svg","ID":"https://commons.wikimedia.org/wiki/Special:FilePath/Bank_Mandiri_logo.svg","PH":"https://commons.wikimedia.org/wiki/Special:FilePath/BDO_Unibank_logo.svg"};
 Object.assign(regionBrandLogos,window.BANK_REGION_ADDITIONS?.logos||{});
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 const bankTheme=window.BANK_REGION_ADDITIONS?.themes?.[code];
 if(bankTheme){const root=document.documentElement;root.style.setProperty('--bank-primary',bankTheme.primary);root.style.setProperty('--bank-accent',bankTheme.accent);root.style.setProperty('--bank-soft',bankTheme.soft||bankTheme.primary+'18');}
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
 $('hello').textContent=profile.full_name||'Account holder';
 $('regionLabel').textContent=r[0];
 $('currencyLabel').textContent=a.currency;
 $('balance').textContent=money(a.balance,a.currency);
 $('accountHolder').textContent=profile.full_name||'—';
 $('customerEmail2').textContent=current.email||'—';
 $('customerRegion').textContent=r[0];
 $('accountRef').textContent=a.account_number||('TRUST-'+a.id.slice(0,8).toUpperCase());
 $('profilePhoto').src=await photoUrl(profile.avatar_url)||'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64"%3E%3Ccircle cx="32" cy="32" r="32" fill="%23e7eef7"/%3E%3C/svg%3E';
 $('recipientCurrency').innerHTML='<option value="'+esc(a.currency)+'">'+esc(a.currency)+'</option>';$('recipientCurrency').value=a.currency;const transferAmount=$('transferForm').elements.amount;transferAmount.min=['KRW','JPY'].includes(a.currency)?'1':'0.01';transferAmount.step=['KRW','JPY'].includes(a.currency)?'1':'0.01'
 const {data:t,error:te}=await sb.from('bank_activity').select('*').eq('account_id',a.id).order('created_at',{ascending:false}).limit(30);
 if(te)throw te;
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credit alert':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:String(transaction.reason||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:String(item.dataset.description||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en'],IN:['India','INR','₹','en']};
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en'],KR:['대한민국','KRW','₩','ko'],JP:['日本','JPY','¥','ja'],TH:['ประเทศไทย','THB','฿','th'],EU:['European Union','EUR','€','en'],MX:['México','MXN','
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={AU:'Commonwealth Bank',IN:'State Bank of India',NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"AU":"https://commons.wikimedia.org/wiki/Special:FilePath/Commonwealth_Bank_Logo.svg","IN":"https://commons.wikimedia.org/wiki/Special:FilePath/State_Bank_of_India.svg","NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en'],IN:['India','INR','₹','en']};
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'es'],GB:['United Kingdom','GBP','£','en'],NG:['Nigeria','NGN','₦','en'],AU:['Australia','AUD','
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={AU:'Commonwealth Bank',IN:'State Bank of India',NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"AU":"https://commons.wikimedia.org/wiki/Special:FilePath/Commonwealth_Bank_Logo.svg","IN":"https://commons.wikimedia.org/wiki/Special:FilePath/State_Bank_of_India.svg","NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en'],IN:['India','INR','₹','en']};
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en'],IN:['भारत','INR','₹','en'],HK:['香港','HKD','HK
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={AU:'Commonwealth Bank',IN:'State Bank of India',NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"AU":"https://commons.wikimedia.org/wiki/Special:FilePath/Commonwealth_Bank_Logo.svg","IN":"https://commons.wikimedia.org/wiki/Special:FilePath/State_Bank_of_India.svg","NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en'],IN:['India','INR','₹','en']};
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en']};
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={AU:'Commonwealth Bank',IN:'State Bank of India',NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"AU":"https://commons.wikimedia.org/wiki/Special:FilePath/Commonwealth_Bank_Logo.svg","IN":"https://commons.wikimedia.org/wiki/Special:FilePath/State_Bank_of_India.svg","NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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
})();,'en'],IN:['India','INR','₹','en']};
const trustTransferHintCopy={en:'Enter the recipient details and submit to receive your account notice.',ko:'받는 사람 정보를 입력하고 제출하여 계정 안내를 확인하세요.',ja:'受取人情報を入力して送信すると、アカウント通知が表示されます。',th:'กรอกรายละเอียดผู้รับแล้วส่งเพื่อดูประกาศบัญชีของคุณ',es:'Introduce los datos del destinatario y envía para recibir el aviso de tu cuenta.'};
function updateTrustNetworkNotice(){const notice=$('trustNetworkNotice');if(notice)notice.textContent='TRUST';const hint=$('trustTransferHint');if(hint)hint.textContent=trustTransferHintCopy[selectedLanguage]||trustTransferHintCopy.en}
let sb,current,profile,account,isAdmin=false,isHeadAdmin=false,adminLoginRequested=false,accountCreationRequested=false,regionPickerPurpose='login',customers=[],selectedAdminCustomer=null,channel=null,selectedRegion='US',selectedLanguage='en',adminJoinCode='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let globalMessageTimer=null;
const say=s=>{const el=$('globalMessage');if(!el)return;clearTimeout(globalMessageTimer);el.textContent=s||'';el.classList.toggle('visible',Boolean(s));if(s)globalMessageTimer=setTimeout(()=>el.classList.remove('visible'),5500)};

const adminHoldButton=$('adminHoldButton');
if(adminHoldButton){
 adminHoldButton.setAttribute('aria-label','Open separate sign-in');
 adminHoldButton.title='Separate sign-in';
 adminHoldButton.textContent='↗';
 adminHoldButton.addEventListener('click',async()=>{
  adminLoginRequested=true;localStorage.setItem('bankAdminMode','true');
  if(current){current=null;await sb?.auth?.signOut({scope:'local'});}
  showAdminAuthScreen();
  $('loginForm').classList.remove('hidden');
  $('createAccountBtn').classList.add('hidden');
  $('createAdminAccountBtn').classList.add('hidden');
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
const maskAccountNumber=value=>{const raw=String(value??'').replace(/\s+/g,'');return raw.length>10?raw.slice(0,4)+'xxxxx'+raw.slice(-6):(raw||'—')};
let debitAlertTimer=null;
function showDebitAlert(amount,balance,currency){
 const el=$('debitAlertToast');if(!el)return;
 const amountText=money(amount,currency),balanceText=money(balance,currency);
 const messages={
  en:'Your amount has been debited with '+amountText+'. Your available balance is '+balanceText+'.',
  ko:'고객님의 계좌에서 '+amountText+'이(가) 출금되었습니다. 사용 가능한 잔액은 '+balanceText+'입니다.',
  ja:'口座から'+amountText+'が引き落とされました。利用可能残高は'+balanceText+'です。',
  th:'ยอดเงิน '+amountText+' ถูกหักจากบัญชีของคุณแล้ว ยอดเงินคงเหลือคือ '+balanceText,
  es:'Se ha debitado '+amountText+' de tu cuenta. Tu saldo disponible es '+balanceText+'.'
 };
 clearTimeout(debitAlertTimer);el.textContent=messages[selectedLanguage]||messages.en;el.classList.remove('hidden');
 debitAlertTimer=setTimeout(()=>el.classList.add('hidden'),7000);
}
async function callBankFunction(name,payload){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw new Error('Your session has expired. Please sign in again.');
 const response=await fetch('/.netlify/functions/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||'The request could not be completed.');
 return result;
}

function view(id){['regionPicker','authView','adminAuthView','customerIdConfirmView','activationView','customerView','adminView','adminBillingView','headAdminView'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('logoutBtn').classList.toggle('hidden',!['customerIdConfirmView','customerView','adminView','adminBillingView','headAdminView'].includes(id))}
function setAdminPhoneDemo(enabled){
 document.body.classList.toggle('admin-phone-demo-mode',enabled);
 ['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
  const button=$(id);if(!button)return;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Exit Phone Demo':'Phone Demo';
 });
}
['adminPhoneDemoButton','headAdminPhoneDemoButton'].forEach(id=>{
 const button=$(id);if(button)button.addEventListener('click',()=>setAdminPhoneDemo(!document.body.classList.contains('admin-phone-demo-mode')));
});
function showRegionPicker(purpose='login'){regionPickerPurpose=purpose;view('regionPicker');if(languageToggle)languageToggle.hidden=false}
function moveAdminControls(target){const mount=$(target);if(!mount)return;['loginForm','adminSignupForm','createAdminAccountBtn','backToCustomerLogin','authMessage'].forEach(id=>{const node=$(id);if(node)mount.appendChild(node)});}
function showAdminAuthScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.add('admin-mode');adminLoginRequested=true;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage='en';document.body.dataset.region=selectedRegion;document.documentElement.lang='en';if(window.BANK_I18N)window.BANK_I18N.apply('en');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';moveAdminControls('adminAuthMount');view('adminAuthView');$('loginForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.remove('hidden');syncAdminLoginIdentity();$('createAccountBtn').classList.add('hidden');$('signupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;$('authMessage').textContent='';}
function showLoginScreen(){document.querySelector('.topbar')?.classList.remove('hidden');document.body.classList.remove('admin-mode');adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');$('forgotPasswordBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';updateTrustNetworkNotice();document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);$('authRegionLabel').textContent='Selected language and region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];moveAdminControls('authView');view('authView');$('loginForm').classList.remove('hidden');$('signupForm').classList.add('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');if(languageToggle)languageToggle.hidden=true;syncLoginIdentity();$('logoutBtn').textContent='Sign out';localStorage.removeItem('bankAdminMode');$('authMessage').textContent=''}
function applyRegionBrand(code){
 const region=regions[code]?.[0]||'';
 const regionBrandNames={NG:'Access Bank',US:'Chase',KR:'KB Kookmin Bank',JP:'MUFG Bank',TH:'Kasikornbank',EU:'Revolut',MX:'BBVA',GB:'HSBC'};
 const regionBrandLogos={"NG":"https://cdn.jsdelivr.net/gh/Nigerian-Bank-Logos/ng-bank-logos@main/logos/ngn/svg/commercial-banks/Access%20Bank%20Nigeria.svg","US":"https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg","KR":"https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif","JP":"https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif","TH":"https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg","EU":"https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg","MX":"https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg","GB":"https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg"};
 const bankName=regionBrandNames[code]||'TRUST',logo=regionBrandLogos[code]||'';
 ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo'].forEach(id=>{
  const img=$(id);if(img){img.src=logo;img.alt=bankName+' logo';img.hidden=!logo;img.style.visibility=logo?'visible':'hidden';}
 });
 if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
 if($('dashboardBankName'))$('dashboardBankName').textContent=bankName;
 if($('authBankName'))$('authBankName').textContent=bankName;
 if($('authBankRegion'))$('authBankRegion').textContent=bankName+' · '+region;
 if($('dashboardBankRegion'))$('dashboardBankRegion').textContent=bankName+' · '+region.toUpperCase();
 return {bankName,logo,region};
}

async function showBrandSplash(code){
 const splash=$('brandSplash');if(!splash)return;
 const brand=applyRegionBrand(code);
 $('splashBrandName').textContent='TRUST';
 $('splashBrandRegion').textContent='BANK · '+brand.region;
 document.body.dataset.region=code;
 splash.classList.remove('hidden');splash.setAttribute('aria-hidden','false');
 const started=Date.now();
 const remaining=Math.max(0,7000-(Date.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
}
function syncLoginIdentity(){const email=$('loginForm').elements.email;email.type='hidden';email.required=false;email.value='';$('loginEmailLabel').classList.add('hidden')}
function syncAdminLoginIdentity(){const saved=localStorage.getItem('bankAdminLoginEmail')||'';const email=$('loginForm').elements.email;email.type='email';email.required=true;email.autocomplete='username';email.value=saved;$('loginEmailLabel').classList.remove('hidden')}
async function chooseRegion(code){
 selectedRegion=code;selectedLanguage=regions[code][3];updateTrustNetworkNotice();localStorage.setItem('bankSelectedRegion',code);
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
function showCustomerSignup(){adminLoginRequested=false;$('deviceLinkPanel').classList.add('hidden');$('linkThisDeviceBtn').classList.add('hidden');selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';document.body.dataset.region=selectedRegion;document.documentElement.lang=selectedLanguage;const brand=applyRegionBrand(selectedRegion);$('authBankName').textContent=brand.bankName;$('authBankRegion').textContent=brand.region;$('signupCountry').value=selectedRegion;$('signupRegionLabel').textContent='Selected region: '+regions[selectedRegion][0]+' · '+regions[selectedRegion][1];if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);moveAdminControls('authView');view('authView');$('loginForm').classList.add('hidden');$('signupForm').classList.remove('hidden');$('adminSignupForm').classList.add('hidden');$('setPasswordForm').classList.add('hidden');$('createAccountBtn').classList.add('hidden');$('createAdminAccountBtn').classList.add('hidden');$('backToCustomerLogin').classList.add('hidden');$('authMessage').textContent='';if(languageToggle)languageToggle.hidden=true;accountCreationRequested=false}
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
selectedRegion=initialRegion;selectedLanguage=regions[initialRegion]?.[3]||'en';updateTrustNetworkNotice();
if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
showRegionPicker('login');
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||!window.supabase){$('regionIntro').textContent='BANK setup is incomplete. Supabase settings could not be loaded.';return}
sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
$('createAccountBtn').onclick=()=>{accountCreationRequested=true;showCustomerSignup()};
$('createAdminAccountBtn').onclick=()=>{$('createAdminAccountBtn').classList.add('hidden');$('adminSignupForm').classList.add('hidden');};
$('backFromAdminSignup').onclick=()=>{$('adminSignupForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAdminAccountBtn').classList.add('hidden');syncAdminLoginIdentity();$('authMessage').textContent=''};
$('backToLoginBtn').onclick=()=>{$('signupForm').classList.add('hidden');$('deviceLinkPanel').classList.add('hidden');$('loginForm').classList.remove('hidden');$('createAccountBtn').classList.remove('hidden');$('linkThisDeviceBtn').classList.remove('hidden');syncLoginIdentity();$('authMessage').textContent=''}; 
$('backRegionToLogin')?.addEventListener('click',()=>showLoginScreen());
$('signupForm').elements.avatar.addEventListener('change',e=>{$('signupPhotoName').textContent=e.target.files[0]?'Photo selected: '+e.target.files[0].name:''});
$('continueCustomerId').onclick=async()=>{
 if(!current||!account)return;
 $('continueCustomerId').disabled=true;
 sessionStorage.setItem('bankCustomerIdConfirmed',current.id);
 $('activationStatus').textContent='Activating…';
 view('activationView');
 try{
  await new Promise(resolve=>setTimeout(resolve,900));
  await loadCustomer();
  $('activationStatus').textContent='Activated';
  await new Promise(resolve=>setTimeout(resolve,700));
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  view('customerView');setupRealtime();
 }catch(error){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  $('customerIdMessage').textContent=error.message||'Your account could not be opened. Please try again.';
  $('continueCustomerId').disabled=false;
  view('customerIdConfirmView');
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
    throw Error('The invitation code is invalid or has reached its attempt limit. Check the code and try again later.');
  }
  localStorage.setItem('bankLoginEmail',String(f.get('email')).trim().toLowerCase());localStorage.setItem('bankSelectedRegion',selectedRegion);
  let avatar=null;if(f.get('avatar')?.size)avatar=await uploadAvatar(signupUser.id,f.get('avatar'));
  const {error:pe}=await sb.from('bank_profiles').upsert({id:signupUser.id,full_name:f.get('full_name'),phone:f.get('phone'),dob:f.get('dob')||null,address:f.get('address'),country:selectedRegion,avatar_url:avatar});if(pe)throw pe;
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your account session is missing. Please try again.');
  const passwordResponse=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'enroll',password:String(f.get('password')||'')})});
  const passwordResult=await passwordResponse.json().catch(()=>({}));if(!passwordResponse.ok)throw Error(passwordResult.error||'Your TRUST password could not be activated.');
  let welcomeEmailNotice='';
  if(session){try{const response=await fetch('/.netlify/functions/send-account-welcome',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:signupUser.id})});const result=await response.json().catch(()=>({}));if(!response.ok)welcomeEmailNotice=result.error||'Your account was created, but the welcome email could not be sent.'}catch{welcomeEmailNotice='Your account was created, but the welcome email could not be sent.'}}
  await load();if(welcomeEmailNotice)say(welcomeEmailNotice);
 }catch(err){$('authMessage').textContent=err.message||'Account setup failed.'}
};
$('adminSignupForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Administrator passwords do not match.';if(String(f.get('password')).length<8)return $('authMessage').textContent='Use at least 8 characters.';$('authMessage').textContent='Creating administrator workspace…';try{const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)throw error;if(!data.session)throw Error('Immediate sign-in is not enabled. Supabase Confirm email must be OFF.');const {data:code,error:adminError}=await sb.rpc('bank_register_admin');if(adminError){const {data:{session:failedSession}}=await sb.auth.getSession();if(failedSession)await fetch('/.netlify/functions/cleanup-unjoined-user',{method:'POST',headers:{'Authorization':'Bearer '+failedSession.access_token}}).catch(()=>{});await sb.auth.signOut({scope:'local'});throw adminError;}adminJoinCode=String(code||'');localStorage.setItem('bankAdminLoginEmail',String(f.get('email')).trim().toLowerCase());await load();$('adminJoinCode').textContent=adminJoinCode}catch(err){$('authMessage').textContent=err.message||'Administrator registration failed.'}};
$('loginForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),password=String(f.get('password')||'');
 $('authMessage').textContent='Checking your TRUST password…';
 if(!adminLoginRequested){
  sessionStorage.removeItem('bankCustomerIdConfirmed');
  try{
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-password-login',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({action:'login',password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The TRUST password was not recognized.');
   const {error}=await sb.auth.verifyOtp({token_hash:result.token_hash,type:'magiclink'});
   if(error)throw error;
   localStorage.removeItem('bankLoginEmail');localStorage.removeItem('bankAdminMode');
  }catch(error){$('authMessage').textContent=error.message||'Could not open your TRUST account.'}
  return;
 }
 const email=String(f.get('email')||localStorage.getItem('bankAdminLoginEmail')||'').trim().toLowerCase();
 if(!email){$('authMessage').textContent='Enter your email and password.';return}
 const {error}=await sb.auth.signInWithPassword({email,password});
 if(error){$('authMessage').textContent=error.message;return}
 localStorage.setItem('bankAdminLoginEmail',email);localStorage.setItem('bankAdminMode','true');
};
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
   document.body.classList.add('admin-mode');if($('topbarBankName'))$('topbarBankName').textContent='TRUST';
   localStorage.setItem('bankAdminLoginEmail',String(user.email||''));
   selectedRegion=localStorage.getItem('bankSelectedRegion')||'US';
   selectedLanguage='en';
   if(languageToggle)languageToggle.hidden=true;
   document.body.dataset.region=selectedRegion;
   document.documentElement.lang='en';
   if(window.BANK_I18N)window.BANK_I18N.apply('en');
   adminLoginRequested=false;
   $('logoutBtn').textContent='Return to login';
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();setupRealtime();return;}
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
   view('adminView');await loadAdmin();setupRealtime();return;
  }
  localStorage.setItem('bankLoginEmail',String(user.email||''));
  const x=await ensureAccount();current=x.user;profile=x.p;
  selectedRegion=profile.country||'US';selectedLanguage=regions[selectedRegion]?.[3]||'en';applyRegionBrand(selectedRegion);updateTrustNetworkNotice();
  localStorage.setItem('bankSelectedRegion',selectedRegion);
  if(languageToggle)languageToggle.hidden=true;
  document.body.dataset.region=selectedRegion;
  document.documentElement.lang=selectedLanguage;
  if(window.BANK_I18N)window.BANK_I18N.apply(selectedLanguage);
  $('logoutBtn').textContent='Sign out';
  await loadAccount();
  const customerId=account.account_number||('BANK-'+account.id.slice(0,8).toUpperCase());
  $('customerIdValue').textContent=customerId;
  $('customerIdOption').classList.add('selected');
  $('continueCustomerId').disabled=false;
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
 const regionCode=profile.country||selectedRegion||'US';
 selectedRegion=regionCode;
 document.body.dataset.region=regionCode;
 const regionTheme=window.BANK_REGION_ADDITIONS?.themes?.[regionCode]||{};
 const regionPrimary=regionTheme.primary||'#145da0';
 const regionAccent=regionTheme.accent||regionPrimary;
 const regionSoft=regionTheme.soft||regionPrimary+'18';
 document.documentElement.style.setProperty('--region-accent',regionAccent);
 document.documentElement.style.setProperty('--region-navy',regionPrimary);
 document.documentElement.style.setProperty('--region-border',regionPrimary+'35');
 document.documentElement.style.setProperty('--region-soft',regionSoft);
 const brand=applyRegionBrand(regionCode);
 const a=await loadAccount(),r=regions[regionCode]||regions.US;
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
 const activityHtml=(t||[]).filter(x=>!String(x.activity_type||'').toLowerCase().includes('transfer')||String(x.activity_type||'').toLowerCase().endsWith('transfer_sent')||String(x.activity_type||'').toLowerCase().endsWith('transfer_received')).map(x=>{
  const type=String(x.activity_type||'').toLowerCase();
  const outgoing=/transfer_sent|withdrawal|debit/.test(type),incoming=/transfer_received|deposit|credit|refund|admin_credit/.test(type);
  const kind=outgoing?'Debited':incoming?'Credited':'Activity';
  const activityStatus=String(x.status||'').toUpperCase();
  const pendingActivity=activityStatus==='PENDING'||type.includes('pending');
  const successfulActivity=['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(activityStatus);
  const statusMarkup=pendingActivity?'<span class="activity-status activity-status-pending">✕ PENDING</span>':(successfulActivity?'<span class="activity-status activity-status-successful">✓ SUCCESSFUL</span>':'');
  const rawDescription=String(x.description||'');
  const description=/admin(?:istration|istrator)?/i.test(rawDescription)||/account\s+credit/i.test(rawDescription)
   ? (incoming?'Credit received':'Activity')
   : rawDescription.replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim();
  const sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';
  return '<button type="button" class="activity-item activity-receipt-trigger" data-reference="'+esc(x.reference||'')+'" data-type="'+esc(type)+'" data-status="'+esc(activityStatus)+'" data-amount="'+esc(Math.abs(Number(x.amount||0)))+'" data-created-at="'+esc(x.created_at||'')+'" data-description="'+esc(description)+'" aria-label="Open '+esc(kind)+' receipt"><div class="activity-line"><span class="activity-symbol">'+(incoming?'＋':outgoing?'−':'•')+'</span><div class="activity-copy"><b>'+esc(kind)+'</b>'+statusMarkup+'<small>'+new Date(x.created_at).toLocaleString(selectedLanguage)+'</small></div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(x.amount||0)),a.currency)+'</strong></div>'+(description?'<p>'+esc(description)+'</p>':'')+'</button>';
 }).join('');
 $('activity').innerHTML=activityHtml||'No activity yet.';
}
async function loadCustomerTransferHistory(customerId){
 const {data,error}=await sb.rpc('bank_admin_customer_transfer_history',{p_customer_id:customerId});
 if(error)throw error;
 $('adminCustomerTransferHistory').innerHTML=(data||[]).map(t=>{const type=String(t.transaction_type||'').toLowerCase(),outgoing=/sent|debit|withdrawal/.test(type),incoming=/received|credit|deposit/.test(type),sign=outgoing?'−':incoming?'+':'',amountClass=outgoing?'amount-negative':incoming?'amount-positive':'';return '<article class="admin-history-card panel"><div class="admin-history-head"><b>'+esc(t.transaction_type||'Transfer')+'</b><span>'+esc(t.status||'')+'</span></div><p>'+esc(t.description||'')+'</p><div class="message-meta">'+new Date(t.created_at).toLocaleString(selectedLanguage)+' · '+esc(t.reference||'')+'</div><strong class="'+amountClass+'">'+sign+money(Math.abs(Number(t.amount||0)),t.currency||'NGN')+'</strong></article>'}).join('')||'<p class="muted">No transfers recorded for this customer.</p>';
}
function selectAdminCustomer(c){
 const customerChanged=selectedAdminCustomer?.account_id!==c.account_id;
 if(customerChanged){$('creditForm').reset();$('emailForm').reset()}
 selectedAdminCustomer=c;$('customerAdminPanel').classList.remove('hidden');$('adminCustomerName').textContent=c.full_name||'Account holder';
 $('adminCustomerMeta').textContent=(c.email||'')+' · '+(regions[c.country]?.[0]||c.country||'')+' · '+(c.account_number||'');
 $('adminCustomerBalance').textContent=money(c.balance,c.currency);$('adminCustomerCurrency').textContent=c.currency||'—';$('creditCurrencyLabel').textContent=c.currency||'account currency';
 $('creditAccountId').value=c.account_id;$('emailUserId').value=c.profile_id;const creditAmount=$('creditForm').elements.amount;creditAmount.min=['KRW','JPY'].includes(c.currency)?'1':'0.01';creditAmount.step=['KRW','JPY'].includes(c.currency)?'1':'0.01';$('customerAdminPanel').scrollIntoView({behavior:'smooth',block:'start'});loadCustomerTransferHistory(c.profile_id).catch(err=>say(err.message));
}
$('customers').addEventListener('click',e=>{const card=e.target.closest('[data-account-id]');if(!card)return;const c=customers.find(x=>x.account_id===card.dataset.accountId);if(c)selectAdminCustomer(c)});
$('closeCustomerAdmin').onclick=()=>{$('customerAdminPanel').classList.add('hidden');selectedAdminCustomer=null};
$('deleteCustomerButton').onclick=async()=>{if(!selectedAdminCustomer)return;if(!window.confirm('Permanently delete this customer's account and sign-in access? Their account records will be removed; transaction history will be retained without the customer link.'))return;const button=$('deleteCustomerButton');button.disabled=true;try{const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:selectedAdminCustomer.profile_id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'The account could not be deleted.');selectedAdminCustomer=null;$('customerAdminPanel').classList.add('hidden');say('Customer account and related records deleted.');await loadAdmin()}catch(err){say(err.message||'Customer account could not be deleted.')}finally{button.disabled=false}};
let customerNotesFetchPromise=null,customerNotesUserId=null;
async function loadCustomerNotes(){
 const userId=current?.id;if(!userId)return;
 if(customerNotesUserId!==userId){customerNotesUserId=userId;customerNotesFetchPromise=null;$('customerNotes').textContent='Loading latest TRUST note…'}
 if(customerNotesFetchPromise)return customerNotesFetchPromise;
 const requestPromise=(async()=>{
  const {data:announcements,error}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(current?.id!==userId)return;
  if(error)throw error;
  const note=(announcements||[])[0];
  $('customerNotesPanel').classList.remove('hidden');
  $('customerNotes').innerHTML=note
   ?'<article class="message-card new"><b>'+esc(note.title||'TRUST')+'</b><p>'+esc(note.message||'')+'</p><small>'+new Date(note.created_at).toLocaleString(selectedLanguage)+'</small></article>'
   :'<p class="muted">No current TRUST note.</p>';
 })();
 customerNotesFetchPromise=requestPromise;
 try{return await requestPromise}finally{if(customerNotesFetchPromise===requestPromise)customerNotesFetchPromise=null}
}
async function loadHeadAdminCustomers(){
 const area=$('headAdminCustomerArea');
 const listPanel=$('customers')?.parentElement;
 const detailPanel=$('customerAdminPanel');
 if(!area||!listPanel||!detailPanel)throw new Error('Customer management panel is unavailable.');
 if(listPanel.parentElement!==area)area.appendChild(listPanel);
 if(detailPanel.parentElement!==area)area.appendChild(detailPanel);
 const {data,error}=await sb.rpc('bank_admin_customer_list');
 if(error)throw error;
 customers=data||[];
 $('customers').innerHTML=customers.map(c=>'<button type="button" class="customer-admin-card" data-account-id="'+esc(c.account_id)+'"><span class="customer-admin-card-top"><b>'+esc(c.full_name)+'</b><span>'+esc(c.country)+'</span></span><span class="customer-admin-email">'+esc(c.email)+'</span><span class="customer-admin-card-bottom"><b>'+money(c.balance,c.currency)+'</b><span>'+esc(c.currency)+' · Open account ›</span></span></button>').join('')||'<p>No customer accounts yet.</p>';
 if(selectedAdminCustomer){
  const fresh=customers.find(c=>c.account_id===selectedAdminCustomer.account_id);
  if(fresh)selectAdminCustomer(fresh);
  else{detailPanel.classList.add('hidden');selectedAdminCustomer=null}
 }
}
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
  return '<article class="customer-admin-card" style="margin:10px 0;padding:14px"><b>'+esc(a.email||'Administrator')+'</b><p class="small">'+esc(status)+' · Customers: '+Number(a.customer_count||0)+' · Expires: '+esc(expiry)+'</p><button type="button" class="'+(action==='lock'?'danger-button':'secondary')+'" data-head-admin-action="'+action+'" data-admin-id="'+esc(a.admin_id)+'">'+label+'</button> <button type="button" class="danger-button" data-head-admin-action="delete" data-admin-id="'+esc(a.admin_id)+'">Delete administrator</button></article>';
 }).join('')||'<p class="muted">No administrator accounts found.</p>';
}
$('headAdminAccounts').addEventListener('click',async e=>{
 const button=e.target.closest('[data-head-admin-action]');if(!button)return;
 const action=button.dataset.headAdminAction,adminId=button.dataset.adminId;
 if(action==='delete'){
  if(!window.confirm('Permanently delete this administrator account? The protected Head Admin account cannot be deleted.'))return;
  button.disabled=true;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!session)throw Error('Your session has expired. Please sign in again.');
   const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/fast-admin-delete-user',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({user_id:adminId})});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Administrator account could not be deleted.');
   say('Administrator account deleted.');await loadHeadAdmins();
  }catch(error){say(error.message||'Administrator account could not be deleted.');button.disabled=false}
  return;
 }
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
let adminTrustNoteId=null;
async function loadAdminAnnouncements(){
 const {data,error}=await sb.from('bank_announcements').select('id,title,message,created_at,is_published').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
 if(error)throw error;
 const note=(data||[])[0]||null;
 adminTrustNoteId=note?.id||null;
 $('announcementForm').elements.message.value=note?.message||'';
 $('announcementStatus').textContent=note?'Saved note · '+new Date(note.created_at).toLocaleString(selectedLanguage):'No saved note.';
 $('announcementDelete').disabled=!note;
}
$('announcementForm').onsubmit=async e=>{
 e.preventDefault();const message=String(new FormData(e.target).get('message')||'').trim();
 if(!message){say('Type your TRUST note before saving.');return}
 const save=$('announcementSubmit');save.disabled=true;
 try{
  const {data:existing,error:readError}=await sb.from('bank_announcements').select('id,created_at').eq('created_by',current.id).order('created_at',{ascending:false}).limit(20);
  if(readError)throw readError;
  const values={title:'TRUST',message,body:message,language:selectedLanguage,language_code:selectedLanguage,is_published:true};
  let result;
  if(existing?.length){
   result=await sb.from('bank_announcements').update(values).eq('id',existing[0].id).eq('created_by',current.id).select('id');
   if(result.error)throw result.error;
   const duplicates=existing.slice(1).map(row=>row.id);
   if(duplicates.length){const removed=await sb.from('bank_announcements').delete().in('id',duplicates).eq('created_by',current.id);if(removed.error)throw removed.error}
  }else{
   result=await sb.from('bank_announcements').insert({...values,created_by:current.id}).select('id');
   if(result.error)throw result.error;
  }
  await loadAdminAnnouncements();say('TRUST note saved. Customers in your workspace can now see it.');
 }catch(error){say(error.message||'The TRUST note could not be saved.')}
 finally{save.disabled=false}
};
$('announcementDelete').onclick=async()=>{
 const button=$('announcementDelete');if(button.disabled)return;
 if(!window.confirm('Delete the current TRUST note for all customers in your workspace?'))return;
 button.disabled=true;
 try{
  const {data,error}=await sb.from('bank_announcements').delete().eq('created_by',current.id).select('id');
  if(error)throw error;
  adminTrustNoteId=null;$('announcementForm').reset();$('announcementStatus').textContent='No saved note.';say(data?.length?'TRUST note deleted. It is no longer visible to customers.':'There was no saved note to delete.');
 }catch(error){say(error.message||'The TRUST note could not be deleted.');button.disabled=false}
};
async function loadAdmin(){
 const listPanel=$('customers')?.parentElement,detailPanel=$('customerAdminPanel'),adminView=$('adminView');
 if(listPanel&&listPanel.parentElement!==adminView)adminView.appendChild(listPanel);
 if(detailPanel&&detailPanel.parentElement!==adminView)adminView.appendChild(detailPanel);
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
   if(isHeadAdmin){view('headAdminView');await loadHeadAdmins();await loadHeadAdminCustomers();return;}
   view('adminView');await loadAdmin();
  }else await loadCustomer();
 }catch(error){say(error.message||'Could not refresh account information.')}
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
;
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
function showTransferNotice(subject,message){
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.remove('pending-receipt-card');
 card.innerHTML='<p class="eyebrow" id="transferNoticeEyebrow">ACCOUNT NOTICE</p><h2 id="transferNoticeTitle"></h2><p id="transferNoticeMessage"></p><button id="transferNoticeOk" class="primary" type="button">OK</button>';
 $('transferNoticeTitle').textContent=subject||'Account notice';
 $('transferNoticeMessage').textContent=message||'';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');resolve(true)}});
}
function showPendingTransferReceipt(details){
 const code=profile?.country||selectedRegion||'US';
 const accents={US:'#005EB8',KR:'#FFBC00',JP:'#E60000',TH:'#00A950',EU:'#252525',MX:'#001391',GB:'#DB0011'};
 const receiptAccent=window.BANK_REGION_ADDITIONS?.themes?.[code]?.primary||accents[code]||'#145da0';
 const region=regions[code]?.[0]||'Selected region';
 const locale=regions[code]?.[3]||'en';
 const currency=details.currency||'USD';
 const amount=new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(details.amount);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(details.createdAt instanceof Date?details.createdAt:new Date(details.createdAt));
 const normalizedStatus=String(details.status||'PENDING').toUpperCase();
 const transactionType=String(details.transactionType||'').toLowerCase();
 const isPending=normalizedStatus==='PENDING'||transactionType.includes('pending');
 const isSuccessful=!isPending&&['CREDITED','SUCCESS','SUCCESSFUL','COMPLETED','SETTLED'].includes(normalizedStatus);
 const credited=normalizedStatus==='CREDITED'||['credit_received','admin_credit','deposit','credit'].includes(transactionType);
 const fields=credited
  ?[['Sender',String(details.senderName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Account number',maskAccountNumber(details.accountNumber)],['Phone number',details.phoneNumber||'—'],['Amount',amount],['Available balance',money(details.availableBalance??0,currency)],['Date',date],['Reference',details.reference]]
  :[['Recipient name',String(details.recipientName||'').replace(/\badmin(?:istration|istrator)?\b/gi,'').replace(/\s{2,}/g,' ').trim()||'—'],['Recipient bank',details.recipientBank],['Account number',details.accountNumber],['Amount',amount],['Date',date],['Reference',details.reference],...(isPending?[['Reason',details.reason||'TRUST']]:[])];
 const card=$('transferNoticeModal').querySelector('.transfer-notice-card');
 card.classList.add('pending-receipt-card');
 card.innerHTML='<div class="receipt-brand-bar" style="--receipt-accent:'+receiptAccent+'"><div class="receipt-trust-mark">TRUST</div><span class="receipt-region-label">'+esc(region)+' · INTERNAL ACCOUNT ACTIVITY</span></div><div class="receipt-body"><div class="receipt-watermark">TRUST</div><p class="receipt-kicker">TRUST ACCOUNT ACTIVITY</p><h2 id="transferNoticeTitle">'+(credited?'Credit alert':(isPending?'Pending transfer receipt':'Debit receipt'))+'</h2><span class="receipt-status '+(isSuccessful?'receipt-status-credited':(isPending?'receipt-status-pending':'receipt-status-debited'))+'">'+(isSuccessful?'✓ SUCCESSFUL':(isPending?'✕ PENDING':'DEBITED'))+'</span><p class="receipt-disclaimer">TRUST is an internal account service. This receipt does not confirm external bank settlement.</p><dl class="receipt-details">'+fields.map(([label,value])=>'<div'+(label==='Reason'?' class="receipt-reason"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl><button id="transferNoticeOk" class="primary" type="button">Close receipt</button></div>';
 $('transferNoticeModal').classList.remove('hidden');
 return new Promise(resolve=>{$('transferNoticeOk').onclick=()=>{$('transferNoticeModal').classList.add('hidden');card.classList.remove('pending-receipt-card');resolve(true)}});
}
$('activity').addEventListener('click',async e=>{
 const item=e.target.closest('.activity-receipt-trigger');if(!item)return;
 const reference=item.dataset.reference;if(!reference)return;
 item.disabled=true;
 try{
  const {data:transaction,error}=await sb.from('bank_transactions').select('transaction_type,amount,currency_code,description,recipient_name,recipient_account,recipient_bank,sender_name,reason,status,reference,created_at').eq('account_id',account.id).eq('reference',reference).maybeSingle();
  if(error)throw error;
  const outgoing=/transfer_sent|debit|withdrawal/.test(item.dataset.type||'');
  const credited=transaction?String(transaction.transaction_type||'').toLowerCase()==='credit_received':!outgoing;
  const details=transaction?{
   amount:Number(transaction.amount),currency:transaction.currency_code||account.currency,
   createdAt:new Date(transaction.created_at),reference:transaction.reference,
   status:transaction.status|| (credited?'CREDITED':'PENDING'),transactionType:transaction.transaction_type,senderName:transaction.sender_name||transaction.recipient_name,
   recipientName:transaction.recipient_name,recipientBank:transaction.recipient_bank,
   accountNumber:credited?account.account_number:transaction.recipient_account,
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:transaction.reason||'TRUST'
  }:{
   amount:Number(item.dataset.amount),currency:account.currency,createdAt:new Date(item.dataset.createdAt),
   reference,status:item.dataset.status|| (credited?'CREDITED':'PENDING'),transactionType:item.dataset.type||'',senderName:'—',
   recipientName:'—',recipientBank:'—',accountNumber:account.account_number||'—',
   phoneNumber:profile.phone||'—',availableBalance:account.balance,reason:item.dataset.description||'TRUST'
  };
  await showPendingTransferReceipt(details);
 }catch(error){say(error.message||'This receipt could not be opened.')}
 finally{item.disabled=false}
});
let transferBusy=false;
$('transferForm').onsubmit=async e=>{
 e.preventDefault();if(transferBusy)return;transferBusy=true;
 const submit=e.target.querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 const formData=new FormData(e.target),started=Date.now();
 const amount=Number(formData.get('amount'));
 $('transactionPanel').classList.add('hidden');
 $('transferLoading').classList.remove('hidden');
 try{
  const {data:announcements,error:noticeError}=await sb.from('bank_announcements').select('title,message,created_at').eq('is_published',true).order('created_at',{ascending:false}).limit(1);
  if(noticeError)throw noticeError;
  const latestAnnouncement=(announcements||[])[0]||null;
  if(!latestAnnouncement||!String(latestAnnouncement.message||'').trim())throw new Error('No published TRUST reason is available. Ask your administrator to publish the reason before submitting.');
  const requestId=crypto.randomUUID();
  const {data,error}=await sb.rpc('bank_create_demo_transfer_request',{
   p_recipient_bank_name:String(formData.get('recipient_bank_name')||'').trim(),
   p_recipient_account_name:String(formData.get('recipient_account_name')||'').trim(),
   p_recipient_account_number:String(formData.get('recipient_account_number')||'').trim(),
   p_recipient_email:String(formData.get('recipient_email')||'').trim(),
   p_recipient_currency:String(formData.get('recipient_currency')||account.currency).toUpperCase(),
   p_amount:amount,p_request_id:requestId,p_reason:String(latestAnnouncement.message).trim()
  });
  if(error)throw error;
  const posted=Array.isArray(data)?data[0]:data;
  if(!posted?.reference)throw new Error('The TRUST debit could not be verified.');
  e.target.reset();
  await loadCustomer().catch(()=>{
   account.balance=Number(posted.balance);
   $('balance').textContent=money(account.balance,posted.currency||account.currency);
  });
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,15000-(Date.now()-started))));
  const receiptDetails={
   amount,currency:posted.currency||account.currency,recipientName:String(formData.get('recipient_account_name')||''),
   recipientBank:String(formData.get('recipient_bank_name')||''),accountNumber:String(formData.get('recipient_account_number')||''),
   createdAt:new Date(started),reference:posted.reference,reason:String(latestAnnouncement.message).trim(),status:'PENDING'
  };
  $('transferLoading').classList.add('hidden');
  const receiptPromise=showPendingTransferReceipt(receiptDetails);
  showDebitAlert(amount,posted.balance,posted.currency||account.currency);
  await receiptPromise;
 }catch(err){
  $('transferLoading').classList.add('hidden');
  await showTransferNotice('TRUST request not completed',err.message||'The TRUST request could not be completed.');
 }finally{
  $('transferLoading').classList.add('hidden');
  transferBusy=false;
  if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}
 }
};

$('creditForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const senderName=String(f.get('sender_name')||'').trim();
 if(!senderName){say('Enter the sender name.');return}
 try{
  const {data,error}=await sb.rpc('bank_admin_credit_with_sender',{
   p_account_id:f.get('account_id'),p_amount:Number(f.get('amount')),
   p_reference:f.get('reference')||null,p_sender_name:senderName
  });
  if(error)throw error;
  const chosen=customers.find(c=>c.account_id===f.get('account_id')),credit=Array.isArray(data)?data[0]:data;
  e.target.reset();if(isHeadAdmin)await loadHeadAdminCustomers();else await loadAdmin();
  say('TRUST credit recorded. The account balance and credited history are updated.');
  if(chosen&&credit){
   try{
    await callBankFunction('send-credit-alert',{profile_id:chosen.profile_id,reference:credit.reference});
    say('TRUST credit recorded. The email server accepted the notification; inbox delivery is not yet confirmed.');
   }catch(mailError){say('TRUST credit recorded, but the email could not be sent: '+mailError.message)}
  }
 }catch(err){say(err.message)}
};
$('sendCustomerInviteBtn').onclick=async()=>{
 if(!selectedAdminCustomer){say('Select a customer first.');return}
 const button=$('sendCustomerInviteBtn');button.disabled=true;
 try{const result=await callBankFunction('send-customer-invitation',{customer_id:selectedAdminCustomer.profile_id});say(result.message||'Account setup email accepted by the mail server.')}
 catch(error){say('Account setup email failed: '+error.message)}
 finally{button.disabled=false}
};
$('emailForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{const result=await callBankFunction('send-customer-email',{user_id:f.get('user_id'),subject:f.get('subject'),message:f.get('message')});say(result.message||'BANK email sent.');e.target.reset()}catch(err){say(err.message)}};

$('setPasswordForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('password')!==f.get('confirm_password'))return $('authMessage').textContent='Passwords do not match.';const {error}=await sb.auth.updateUser({password:f.get('password')});if(error)return $('authMessage').textContent=error.message;$('authMessage').textContent='TRUST password saved.';$('setPasswordForm').classList.add('hidden');await load()};
/* Give every asynchronous form action immediate, consistent feedback. */
const submitLabels={loginForm:'Signing in…',signupForm:'Creating account…',adminSignupForm:'Creating administrator workspace…',setPasswordForm:'Saving password…',transferForm:'Processing TRUST transfer…',creditForm:'Crediting account…',emailForm:'Sending email…'};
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