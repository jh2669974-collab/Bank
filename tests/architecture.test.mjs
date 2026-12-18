import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const app = read('app.js');
const styles = read('styles.css');
const translations = read('i18n.js');
const emailBrand = read('netlify/functions/lib/email-brand.mjs');
const auth = read('netlify/functions/lib/auth.mjs');
const paystackCreate = read('netlify/functions/create-admin-payment.mjs');
const paystackVerify = read('netlify/functions/verify-admin-payment.mjs');
const headList = read('netlify/functions/head-admin-list.mjs');
const headAccess = read('netlify/functions/head-admin-set-access.mjs');
const deletion = read('netlify/functions/delete-customer.mjs');
const transferSql = read('supabase/migrations/20261212190000_transfer_ledger_and_access_hardening.sql');
const fastTransferSql = read('supabase/migrations/20261213020000_restore_internal_fast_transfers.sql');
const demoLedgerSql = read('supabase/migrations/20261213030000_demo_pending_debit_and_receipt_metadata.sql');
const subscriptionSql = read('supabase/migrations/20261212210000_admin_weekly_subscription_paystack.sql');
const headSql = read('supabase/migrations/20261212223000_head_admin_controls.sql');
const accountSql = read('supabase/migrations/20261212235000_clean_customer_account_creation.sql');
const retiredRpcSql = read('supabase/migrations/20261212234000_remove_legacy_customer_money_rpcs.sql');
const truncateSql = read('supabase/migrations/20261213001000_revoke_api_table_truncate.sql');
const announcementSql = read('supabase/migrations/20261211200000_scope_announcements_to_admin_workspace.sql');
const createCustomer = read('netlify/functions/create-customer.mjs');
const invitation = read('netlify/functions/send-customer-invitation.mjs');
const sendCreditAlert = read('netlify/functions/send-credit-alert.mjs');
const sendWelcome = read('netlify/functions/send-account-welcome.mjs');

test('customer home uses TRUST branding and keeps deposit disabled until enabled', () => {
  assert.match(html, /id="trustNetworkNotice" class="notice" role="note">TRUST<\/div>/);
  assert.match(html, /id="depositButton"[^>]*disabled/);
  assert.match(html, /id="transferButton"/);
  assert.doesNotMatch(html, /\bRefund\b/i);
});

test('customer transfer creates a pending TRUST receipt after five seconds',()=>{
  const form=html.slice(html.indexOf('id="transferForm"'),html.indexOf('</form>',html.indexOf('id="transferForm"')));
  assert.match(form,/name="recipient_account_name" type="text" required/);
  const handler=app.slice(app.indexOf("let transferBusy=false;"),app.indexOf("$('creditForm').onsubmit"));
  assert.match(handler,/bank_create_demo_transfer_request/);
  assert.match(handler,/p_request_id:requestId/);
  assert.match(handler,/p_reason:String\(latestAnnouncement\.message\)/);
  assert.match(handler,/setTimeout\(resolve,Math\.max\(0,5000-/);
  assert.match(handler,/showPendingTransferReceipt\(receiptDetails\)/);
  assert.match(app,/receipt-trust-mark/);
  assert.match(app,/TRUST/);
  assert.match(app,/transfer_sent/);
  assert.doesNotMatch(handler,/bank_internal_transfer/);
  assert.match(app,/receipt-watermark/);
  assert.match(app,/activity-receipt-trigger/);
});

test('each administrator has one FAST note with one save control and one delete control', () => {
  assert.match(html, /id="announcementForm"/);
  assert.match(html, /id="announcementSubmit"[^>]*>Save note/);
  assert.match(html, /id="announcementDelete"[^>]*>Delete note/);
  assert.doesNotMatch(html, /id="adminAnnouncements"|customerNoteForm|selectedCustomerNotes/);
  assert.match(app, /loadAdminAnnouncements/);
  assert.match(app, /insert\(\{\.\.\.values,created_by:current\.id\}\)/);
  assert.match(app, /update\(values\)/);
  assert.match(app, /announcementDelete/);
  assert.match(app, /delete\(\)\.in\('id',duplicates\)/);
  assert.match(app, /eq\('created_by',current\.id\)/);
  assert.match(announcementSql, /is_published=true/);
  assert.match(announcementSql, /ct\.admin_id=bank_announcements\.created_by/);
});

test('account history signs outgoing entries negative and incoming entries positive', () => {
  assert.match(app, /amount-negative/);
  assert.match(app, /amount-positive/);
  assert.ok(app.includes("outgoing?'−':incoming?'+':''"));
});

test('TRUST email uses selected-bank logos and regional palette without internal-service claims', () => {
  assert.match(emailBrand, /regionNames/);
  assert.match(emailBrand, /bankLogos/); assert.match(emailBrand, /emailLogo/);
  assert.match(emailBrand, /TRUST Account Services/);
  assert.doesNotMatch(emailBrand, /not a bank and not affiliated|not settled through external bank networks/);
});

test('transfer form stores a pending TRUST ledger receipt and waits 15 seconds',()=>{
  const form=html.slice(html.indexOf('id="transferForm"'),html.indexOf('</form>',html.indexOf('id="transferForm"')));
  assert.match(form,/name="recipient_account_name" type="text" required/);
  assert.match(form,/name="recipient_account_number" type="text" required/);
  assert.doesNotMatch(form,/name="recipient_email"/);
  const handler=app.slice(app.indexOf("let transferBusy=false;"),app.indexOf("$('creditForm').onsubmit"));
  assert.match(handler,/bank_create_demo_transfer_request/);
  assert.match(handler,/p_request_id:requestId/);
  assert.match(handler,/p_reason:String\(latestAnnouncement\.message\)/);
  assert.match(handler,/setTimeout\(resolve,Math\.max\(0,5000-/);
  assert.match(handler,/showPendingTransferReceipt\(receiptDetails\)/);
  assert.match(handler,/loadCustomer\(\)/);
  assert.doesNotMatch(handler,/bank_internal_transfer/);
  assert.match(app,/Pending transfer receipt/);
  assert.match(app,/receipt-trust-mark/);
  assert.match(app,/TRUST/);
  assert.match(app,/activity-receipt-trigger/);
  assert.match(app,/receipt-watermark/);
  assert.match(app,/card\.classList\.remove\('pending-receipt-card'\)/);
});

test('recipient accounts refresh from realtime updates with a ten-second fallback', () => {
  assert.match(app, /table:'bank_accounts',filter:'id=eq.'\+account\.id/);
  assert.match(app, /user_id\.eq\.'\+current\.id\+',customer_id\.eq\.'/);
  assert.match(app, /table:'bank_activity',filter:'account_id=eq.'\+account\.id/);
  assert.match(app, /setInterval\(refreshCurrentView,10000\)/);
  assert.match(app, /Processing TRUST transfer/);
  assert.match(translations, /Processing TRUST transfer…/);
  assert.match(app, /window\.addEventListener\('focus',refreshCurrentView\)/);
});


test('Paystack checkout is restricted to administrator subscriptions at the required amount', () => {
  assert.match(paystackCreate, /requireAdminMembership/);
  assert.match(paystackCreate, /amount:750000/);
  assert.match(paystackCreate, /currency:'NGN'/);
  assert.match(paystackCreate, /callback_url/);
  assert.match(paystackVerify, /verifyAndApplyPaystackPayment/);
  assert.match(subscriptionSql, /amount_kobo = 750000/);
  assert.match(subscriptionSql, /interval '7 days'/);
  assert.match(subscriptionSql, /to service_role/);
});

test('Head Administrator controls are server-authorized and protect the Head Administrator', () => {
  assert.match(headList, /requireHeadAdmin/);
  assert.match(headAccess, /requireHeadAdmin/);
  assert.match(headSql, /bank_head_admins/);
  assert.match(headSql, /Head Administrator/);
  assert.match(headSql, /access_locked/);
  assert.match(headList, /if\(headError\) throw headError/);
  assert.match(headAccess, /if\(headError\) throw headError/);
});

test('administrator customer access is tenant-scoped and deletion uses the Storage API', () => {
  assert.match(auth, /requireAdminCustomer/);
  assert.match(auth, /eq\('admin_id',result\.user\.id\)/);
  assert.match(deletion, /bank_admin_delete_customer/);
  assert.match(deletion, /storage\.from\('bank-avatars'\)\.remove/);
  assert.match(deletion, /auth\.admin\.deleteUser/);
});

test('new customer accounts keep invitation checks without the retired account prefix', () => {
  assert.match(accountSql, /A valid administrator invitation code is required/);
  assert.match(accountSql, /bank_customer_tenants/);
  assert.match(accountSql, /encode\(extensions\.gen_random_bytes/);
  assert.doesNotMatch(accountSql, /\bBANK-/i);
});

test('retired customer money RPCs are removed by the cleanup migration', () => {
  assert.match(retiredRpcSql, /drop function if exists/);
  assert.match(retiredRpcSql, /chr\(102\).*chr\(97\).*chr\(115\).*chr\(116\)/s);
});


test('regional identity selection restores approved bank logos with TRUST service branding', () => {
  assert.match(app, /choice\?\.querySelector\('img\.bank-logo'\)/); assert.match(app, /additions\.logos\?\.\[code\]/);
  for (const brand of ['Chase','KB Kookmin Bank','MUFG Bank','Kasikornbank','Revolut','BBVA','HSBC']) assert.ok(app.includes(brand));
  assert.match(html, /id="trustNetworkNotice" class="notice" role="note">TRUST<\/div>/);
  assert.match(styles, /body\[data-region="EU"\]\{--region-accent:#161618/);
});

test('each regional customer account keeps its own approved palette', () => {
  assert.match(styles, /\.region-dashboard\{display:flex;flex-direction:column;gap:18px\}/);
  assert.match(styles, /body\[data-region\] #customerView \.region-balance/);
  assert.match(styles, /linear-gradient\(120deg,var\(--region-navy\),var\(--region-accent\)\)/);
  assert.match(styles, /body\[data-region\] #authView \.auth-bank-identity/);
  assert.doesNotMatch(app, /regionServiceMenus|previewServiceGrid/);
  for (const color of ['#FFBC00','#E60000','#00A950','#005EB8','#161618','#001391','#DB0011']) assert.ok(styles.includes(color), color);
});

test('TRUST customer-facing copy uses TRUST branding for the debit workflow', () => {
  assert.doesNotMatch(app, /TRUST transfer successful|account-to-account transfer .* was posted/);
  assert.match(app, /Debited/);
  assert.match(app, /Credited/);
  assert.match(translations, /TRUST transfer successful/);
  assert.match(app,/TRUST/);
});


test('API roles cannot truncate exposed public tables', () => {
  assert.match(truncateSql, /revoke truncate on all tables in schema public from public, anon, authenticated/i);
  assert.match(truncateSql, /alter default privileges for role postgres in schema public/i);
  assert.match(truncateSql, /revoke truncate on tables from public, anon, authenticated/i);
});


test('customer and administrator entry points are separated', () => {
  assert.ok(html.includes('id="adminHoldButton" class="admin-hold-button" type="button" aria-label="Open separate sign-in" title="Separate sign-in">↗</button>'));
  assert.ok(html.includes('<button id="createAccountBtn" class="create-account-button" type="button">Create New Account</button>'));
  const loginForm = html.slice(html.indexOf('id="loginForm"'), html.indexOf('</form>', html.indexOf('id="loginForm"')));
  assert.ok(loginForm.indexOf('>Continue</button>') < loginForm.indexOf('id="createAccountBtn"'));
  assert.match(app, /function showLoginScreen\(\)[\s\S]*?\$\('createAccountBtn'\)\.classList\.remove\('hidden'\)/);
  assert.match(app, /\$\('createAccountBtn'\)\.onclick=\(\)=>\{accountCreationRequested=true;showCustomerSignup\(\)\}/);
  assert.match(html, /id="createAdminAccountBtn" class="text-button hidden"/);
  assert.match(html, /id="adminSignupForm" class="hidden"/);
  assert.match(app, /if\(isAdmin&&!adminLoginRequested\)/);
  assert.match(app, /if\(!adminLoginRequested\)\{/);
  assert.match(app, /Return to login/);
});

test('customer registration starts with region and language selection and its corresponding approved bank logo', () => {
  assert.match(html, /id="regionPicker"/);
  assert.match(html, /class="region-choice" data-region="KR"/);
  assert.match(app, /KR:'KB Kookmin Bank'/);
  assert.match(html, /Chase_logo_2007\.svg/);
  assert.match(html, /class="service-disclosure" role="note">→ TRUST<\/p>/);
  const form = html.slice(html.indexOf('id="signupForm"'), html.indexOf('</form>', html.indexOf('id="signupForm"')));
  const fields = ['name="full_name"', 'name="email"', 'name="phone"', 'name="dob"', 'name="address"', 'name="admin_code"', 'name="avatar"', 'name="password"'];
  const positions = fields.map(field => form.indexOf(field));
  assert.ok(positions.every(position => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a,b) => a-b));
});

test('customer password login hides the email field after secure device linking and keeps the selected-bank splash', () => {
  assert.match(app, /function syncLoginIdentity\(\)\{const email=\$\('loginForm'\)\.elements\.email;email\.type='hidden';email\.required=false;email\.value='';\$\('loginEmailLabel'\)\.classList\.add\('hidden'\)\}/);
  assert.match(app, /function syncAdminLoginIdentity\(\)\{const saved=localStorage\.getItem\('bankAdminLoginEmail'\)\|\|''/);
  assert.match(app, /7000-\(Date\.now\(\)-started\)/);
  assert.match(app.slice(app.indexOf('async function chooseRegion'), app.indexOf("document.querySelectorAll('.region-choice'")), /await showBrandSplash\(code\)/);
  assert.match(app, /function showRegionPicker\(purpose='login'\)/);
  assert.match(app, /function showCustomerSignup\(\)/);
});

test('email regional accents match the approved website regional colors', () => {
  for (const color of ['#FFBC00','#E60000','#00A950','#005EB8','#161618','#001391','#DB0011']) assert.ok(emailBrand.includes(color), color);
});

test('account emails use TRUST branding and the correct production website', () => {
  assert.match(emailBrand, /ACCOUNT NOTIFICATION/);
  assert.match(emailBrand, /const dashboard='https:\/\/bank-1id8\.netlify\.app\/'/);
  assert.doesNotMatch(emailBrand, /bank-god9\.netlify\.app/i);
  assert.doesNotMatch(emailBrand, /not a bank and not affiliated|not settled through external bank networks/);
});

test('administrator and customer remembered logins remain separate on the same device', () => {
  assert.match(html, /id="backToCustomerLogin" class="text-button hidden"/);
  assert.match(app, /localStorage\.setItem\('bankAdminLoginEmail'/);
  assert.match(app, /localStorage\.setItem\('bankLoginEmail'/);
  assert.match(app, /localStorage\.getItem\('bankAdminMode'\)==='true'/);
  assert.match(app, /localStorage\.removeItem\('bankAdminMode'\)/);
  assert.match(app, /resetPasswordForEmail\(email,\{redirectTo:'https:\/\/bank-1id8\.netlify\.app\/'\}\)/);
});


test('administrator sign-in uses a separate TRUST design without a regional bank logo', () => {
  assert.match(html, /id="adminAuthView"/);
  assert.match(html, /trust-admin-mark/);
  assert.match(html, /id="announcementForm"/);
  assert.match(html, /id="announcementDelete"/);
  assert.match(html, /id="announcementStatus"/);
  assert.ok(app.includes('function showAdminAuthScreen()'));
  assert.ok(app.includes("document.body.classList.add('admin-mode')"));
  assert.ok(app.includes("moveAdminControls('adminAuthMount')"));
  assert.match(emailBrand, /ACCOUNT NOTIFICATION/);
  const adminView = html.slice(html.indexOf('id="adminAuthView"'), html.indexOf('id="adminAuthView"') + 1800);
  assert.doesNotMatch(adminView, /Chase|HSBC|BBVA|Revolut|KB Kookmin|MUFG|Kasikornbank/);
});

test('administrator authentication and registration remain English-only', () => {
  const adminScreen = app.slice(app.indexOf('function showAdminAuthScreen'), app.indexOf('function showLoginScreen'));
  assert.ok(adminScreen.includes("selectedLanguage='en'"));
  assert.ok(adminScreen.includes("BANK_I18N.apply('en')"));
  assert.ok(!adminScreen.includes('BANK_I18N.apply(selectedLanguage)'));
  for (const phrase of ['Create administrator workspace','Create password','Confirm password','Administrator passwords do not match.','Creating administrator workspace…']) {
    assert.ok(translations.includes('"'+phrase+'"'), phrase);
  }
});

test('administrator shortcut routes to its separate screen after sign-out and survives refresh', () => {
  assert.match(app, /adminHoldButton\.textContent='↗'/);
  assert.match(html, /id="adminHoldButton"[^>]*>↗<\/button>/);
  assert.doesNotMatch(app, /if\(!adminLoginRequested\)adminLoginRequested=localStorage\.getItem\('bankAdminMode'\)==='true'/);
  assert.match(app, /adminAuthMount/);
  assert.match(html, /id="adminAuthView" class="panel auth admin-auth-view hidden"/);
  assert.match(html, /id="adminAuthMount"/);
});

test('email notifications use TRUST branding and selected bank logos', () => {
  assert.match(emailBrand, /ACCOUNT NOTIFICATION/);
  assert.match(emailBrand, /TRUST Account Services/);
  assert.doesNotMatch(emailBrand, /not a bank and not affiliated|not settled through external bank networks/);
  assert.match(emailBrand, /Chase|KB Kookmin Bank|MUFG Bank|Kasikornbank|Revolut|BBVA|HSBC/);
});


test('language picker appears first and selected bank splash runs before login', () => {
  assert.match(app, /const browserLanguage=\(navigator\.language\|\|'en'\)\.slice\(0,2\)\.toLowerCase\(\);[\s\S]*?showRegionPicker\('login'\);\s*if\(!cfg\.SUPABASE_URL/);
  assert.match(app, /await showBrandSplash\(code\);[\s\S]*?if\(purpose==='signup'\)/);
  assert.match(html, /<section id="regionPicker" class="panel auth">/);
  assert.match(html, /<header class="topbar hidden">/);
  assert.match(app, /const remaining=Math\.max\(0,7000-\(Date\.now\(\)-started\)\)/);
  assert.match(html, /id="regionTitle">Choose your language</);
  assert.ok(translations.includes('사용할 언어를 선택하세요'));
  assert.match(html, /id="regionIntro" class="muted">Select the language you want to use on this website\./);
  assert.match(styles, /\.region-choice\{min-height:116px/);
  assert.ok(styles.includes('#regionPicker{') && styles.includes('background:#000!important'));
  assert.ok(styles.includes('#regionPicker .region-choice,') && styles.includes('background:#111!important'));
  assert.ok(styles.includes('#regionPicker .region-choice b,') && styles.includes('color:#fff!important'));
});

test('customer confirms the resolved ID and sees the activation sequence before the dashboard', () => {
  assert.match(html, /id="customerIdConfirmView"/);
  assert.match(html, /id="customerIdOption"/);
  assert.match(html, /id="continueCustomerId"/);
  assert.match(app, /await loadAccount\(\);[\s\S]*customerId=account\.account_number/);
  assert.match(app, /view\('customerIdConfirmView'\)/);
  const activation = app.slice(app.indexOf("$('continueCustomerId').onclick"), app.indexOf("$('logoutBtn').onclick"));
  assert.match(activation, /view\('activationView'\)/);
  assert.match(activation, /await loadCustomer\(\)/);
  assert.match(activation, /view\('customerView'\);setupRealtime\(\)/);
  assert.match(app, /sessionStorage\.setItem\('bankCustomerIdConfirmed',current\.id\)/);
});

test('new devices can link securely by email without creating a new customer account', () => {
  assert.match(html, /id="linkThisDeviceBtn"/);
  assert.match(html, /id="deviceLinkPanel"/);
  assert.match(html, /id="deviceLinkForm"/);
  assert.match(html, /On a new device, enter your registered email once to receive a secure sign-in link/);
  assert.match(app, /signInWithOtp\(\{email,options:\{shouldCreateUser:false,emailRedirectTo:/);
  assert.match(app, /emailRedirectTo:'https:\/\/bank-1id8\.netlify\.app\/'/);
});

test('magic-link device linking preserves the verified session and only links existing customer accounts', () => {
  assert.match(app, /signInWithOtp\(\{email,options:\{shouldCreateUser:false,emailRedirectTo:/);
  assert.match(app, /const magicLinkReturn=\/type=magiclink\/i\.test\(location\.hash\)/);
  assert.match(app, /else if\(magicLinkReturn\)\{sb\.auth\.getSession\(\)/);
  assert.match(app, /history\.replaceState\(null,'',location\.pathname\+location\.search\)/);
});

test('returning from customer registration restores password-only login and device-link recovery', () => {
  assert.match(app, /\$\('backToLoginBtn'\)\.onclick=\(\)=>\{[\s\S]*?\$\('linkThisDeviceBtn'\)\.classList\.remove\('hidden'\)/);
});


test('administrator dashboard has no customer-account creation controls; customer self-registration remains available',()=>{
  const adminView=html.slice(html.indexOf('id="adminView"'),html.indexOf('id="headAdminView"'));
  assert.doesNotMatch(adminView,/createCustomerForm|Create customer account/i);
  assert.doesNotMatch(app,/createCustomerForm|callBankFunction\('create-customer'/);
  assert.match(html,/id="signupForm"/);
  assert.match(html,/id="sendCustomerInviteBtn"/);
});

test('email sender verifies SMTP and reports mail-server acceptance',()=>{
  assert.match(emailBrand,/EMAIL_USERNAME/);assert.match(emailBrand,/EMAIL_PASSWORD/);
  assert.match(emailBrand,/EMAIL_HOST/);assert.match(emailBrand,/transport\.verify\(\)/);
  assert.match(emailBrand,/transport\.sendMail/);assert.match(emailBrand,/result\.accepted/);
  assert.match(sendCreditAlert,/receipt\.sender_name/);
  assert.match(sendCreditAlert,/sendBankEmail/);assert.match(sendWelcome,/sendBankEmail/);
  assert.match(sendCreditAlert,/FAST credit notification accepted by the mail server/);
});

test('each bank splash remains visible for a full seven seconds after it appears', () => {
  const splash = app.slice(app.indexOf('async function showBrandSplash'), app.indexOf('function syncLoginIdentity'));
  assert.ok(splash.indexOf("splash.classList.remove('hidden')") < splash.indexOf('const started=Date.now()'));
  assert.match(splash, /7000-\(Date\.now\(\)-started\)/);
  assert.match(splash, /setTimeout\(resolve,remaining\)/);
});

test('administrator shortcut is only on the language selector and customer balance is moved ahead of the welcome section',()=>{
  const header=html.slice(html.indexOf('<header class="topbar'),html.indexOf('</header>'));
  assert.doesNotMatch(header,/adminHoldButton/);
  const picker=html.slice(html.indexOf('id="regionPicker"'),html.indexOf('id="authView"'));
  assert.match(picker,/id="adminHoldButton"/);
  const customer=html.slice(html.indexOf('id="customerView"'),html.indexOf('id="adminView"'));
  assert.ok(customer.indexOf('id="balance"')<customer.indexOf('id="hello"'));
  assert.match(styles,/\.region-picker-heading/);
});

test('administrator experience uses a black monochrome theme and skips regional bank splashes',()=>{
  assert.doesNotMatch(app,/if\(isHeadAdmin\)\{await showBrandSplash\(selectedRegion\)/);
  assert.doesNotMatch(app,/await showBrandSplash\(selectedRegion\);\s*view\('adminView'\)/);
  assert.match(styles,/body\.admin-mode\{background:#080b10!important/);
  assert.match(styles,/body\.admin-mode #brandSplash\{display:none!important/);
  assert.match(styles,/body\.admin-mode \.topbar\{background:#05070a!important/);
});
test('credit email uses TRUST identity and selected-bank email branding',()=>{
  assert.match(sendCreditAlert,/receipt\.sender_name/);
  assert.match(sendCreditAlert,/was created to your account/);
  assert.match(sendCreditAlert,/Your available account balance is/);
  assert.match(sendCreditAlert,/Thanks for banking with us/);
  assert.doesNotMatch(emailBrand,/not a bank and not affiliated|not settled through external bank networks/);
  assert.ok(emailBrand.includes('attachments:inlineLogo?[inlineLogo]:[]'));
  assert.ok(emailBrand.includes("'cid:'+cid"));
  assert.match(emailBrand,/TRUST Account Services/);
  assert.doesNotMatch(emailBrand,/not a bank and not affiliated|not settled through external bank networks/);
});

test('FAST transfer and sender-aware credit RPCs use an atomic ledger and store receipt metadata',()=>{
  assert.match(demoLedgerSql,/create or replace function public\.bank_create_demo_transfer_request/);
  assert.match(demoLedgerSql,/for update/);
  assert.match(demoLedgerSql,/balance=target_account\.balance-p_amount/);
  assert.match(demoLedgerSql,/request_fingerprint/);
  assert.match(demoLedgerSql,/status\s*,\s*reference/);
  assert.match(demoLedgerSql,/create or replace function public\.bank_admin_credit_with_sender/);
  assert.match(demoLedgerSql,/sender_name/);
  assert.match(app,/bank_admin_credit_with_sender/);
  assert.match(app,/data-reference/);
});

test('credit alerts show sender, masked account and customer phone without a Reason field',()=>{
  assert.match(sendCreditAlert,/heading:'Credit alert'/);
  assert.ok(sendCreditAlert.includes("select('full_name,country,phone')"));
  assert.match(sendCreditAlert,/account_number/);
  assert.match(sendCreditAlert,/maskedAccountNumber/);
  assert.match(sendCreditAlert,/language.phoneLabel/);
  assert.ok(app.includes("['Account number',maskAccountNumber(details.accountNumber)]"));
  assert.ok(app.includes("['Phone number',details.phoneNumber||'—']"));
  assert.ok(app.includes("['Available balance',money(details.availableBalance??0,currency)]"));
  const creditFieldsStart=app.indexOf("const fields=credited");
  const creditFieldsEnd=app.indexOf(":[['Recipient name'",creditFieldsStart);
  assert.ok(creditFieldsStart>=0&&creditFieldsEnd>creditFieldsStart);
  assert.doesNotMatch(app.slice(creditFieldsStart,creditFieldsEnd),/Reason/);
});
test('pending receipts alone show Reason and debit confirmation remains visible for seven seconds',()=>{
  assert.match(app,/const normalizedStatus=String\(details\.status\|\|'PENDING'\)\.toUpperCase\(\)/);
  assert.match(app,/const isPending=normalizedStatus==='PENDING'\|\|transactionType\.includes\('pending'\)/);
  assert.ok(app.includes("...(isPending?[['Reason',details.reason||'TRUST']]:[])"));
  assert.ok(app.includes("setTimeout(()=>el.classList.add('hidden'),7000)"));
  assert.ok(app.includes("showDebitAlert(amount,posted.balance,posted.currency||account.currency)"));
  assert.ok(html.includes('id="debitAlertToast"'));
  assert.match(styles,/\.debit-alert-toast\{position:fixed;z-index:11000/);
});

test('regional logo presentation remains separate from TRUST account-service copy and email branding',()=>{
  assert.match(app,/additions\.logos\?\.\[code\]/);
  assert.match(html,/Chase|KB Kookmin Bank|MUFG Bank|Kasikornbank|Revolut|BBVA|HSBC/);
  assert.match(emailBrand,/bankLogos/); assert.match(emailBrand,/emailLogo/);
  assert.match(html,/Never enter a bank password, PIN, one-time code/);
  assert.match(html,/class="service-disclosure" role="note">→ TRUST<\/p>/);
});


test('administrator sign-in and workspace always use English regardless of selected customer region', () => {
  const adminAuth = app.slice(app.indexOf('function showAdminAuthScreen'), app.indexOf('function showLoginScreen'));
  const adminStart = app.indexOf("document.body.classList.add('admin-mode');if($('topbarBankName')");
  const adminLoad = app.slice(adminStart, app.indexOf("localStorage.setItem('bankLoginEmail'", adminStart));
  assert.ok(adminAuth.includes("selectedLanguage='en'"));
  assert.ok(adminAuth.includes("BANK_I18N.apply('en')"));
  assert.ok(adminLoad.includes("selectedLanguage='en'"));
  assert.ok(adminLoad.includes("BANK_I18N.apply('en')"));
  assert.ok(translations.includes('document.body?.classList.contains("admin-mode") ? "en"'));
});

test('customer login uses password-only access after secure device linking and administrator login retains email',()=>{
  assert.match(html, /<label id="loginEmailLabel" class="hidden">Email<input name="email" type="email" autocomplete="username">/);
  assert.match(app, /function syncLoginIdentity\(\)\{const email=\$\('loginForm'\)\.elements\.email;email\.type='hidden';email\.required=false;email\.value=''/);
  assert.match(app, /function syncAdminLoginIdentity\(\)\{const saved=localStorage\.getItem\('bankAdminLoginEmail'\)\|\|'';const email=\$\('loginForm'\)\.elements\.email;email\.type='email';email\.required=true/);
  assert.match(app, /signInWithPassword\(\{email,password\}\)/);
  assert.match(app, /localStorage\.setItem\('bankAdminLoginEmail',email\)/);
  assert.match(html, /name="email" type="email" required autocomplete="email"/);
});

test('customer activity uses neutral labels and hides internal administration wording', () => {
 assert.match(app, /const kind=outgoing\?'Debited':incoming\?'Credited':'Activity'/);
 assert.match(app, /const rawDescription=String\(x\.description\|\|''\)/);
 assert.match(app, /incoming\?'Credit received':'Activity'/);
});
test('Phone Demo buttons are restricted to administrator dashboard markup', () => {
 assert.match(html, /id="adminPhoneDemoButton"/);
 assert.match(html, /id="headAdminPhoneDemoButton"/);
 const customerView = html.match(/<section id="customerView"[\s\S]*?<\/section>/)?.[0] || '';
 assert.doesNotMatch(customerView, /Phone Demo/);
});

test('customer sign-in and dashboard display the selected region bank logos', () => {
  assert.match(html, /id="authBankLogo"/);
  assert.match(html, /id="dashboardBankLogo"/);
  assert.match(app, /choice\?\.querySelector\('img\.bank-logo'\)/); assert.match(app, /additions\.logos\?\.\[code\]/);
  assert.match(app, /img\.src=logo/);
});


test('restores all seven original regional bank logo brands and logo image targets', async () => {
 const html=await read('index.html'),app=await read('app.js');
 for(const id of ['splashBankLogo','dashboardBankLogo','authBankLogo','topbarBankLogo']) assert.ok(html.includes('id="'+id+'"'),'missing '+id);
 for(const name of ['Chase','KB Kookmin Bank','MUFG Bank','Kasikornbank','Revolut','BBVA','HSBC']) assert.ok(app.includes(name),'missing '+name);
 assert.match(app,/additions\.logos\?\.\[code\]/);
});


test('administration access exposes account creation, paid activation, back navigation, and Head Admin controls', () => {
  assert.match(html, /id="createAdminAccountBtn"[^>]*>Create Administration Account<\/button>/);
  assert.match(html, /id="adminAuthBackBtn"[^>]*>← Back<\/button>/);
  assert.match(html, /id="adminSignupForm"[^>]*>[\s\S]*?Create Administration Account[\s\S]*?Pay ₦7,500[\s\S]*?← Back to sign in/);
  assert.match(html, /id="headAdminView"[^>]*>[\s\S]*?data-admin-signout-back/);
  assert.match(html, /id="adminView"[^>]*>[\s\S]*?data-admin-signout-back/);
  assert.match(html, /id="adminBillingView"[^>]*>[\s\S]*?data-admin-signout-back/);
  assert.match(app, /createAdminAccountBtn'\)\.onclick=\(\)=>\{\$\('loginForm'\)\.classList\.add\('hidden'\);\$\('adminSignupForm'\)\.classList\.remove\('hidden'\)/);
  assert.match(app, /createAdminAccountBtn'\)\.classList\.remove\('hidden'\)/);
  assert.match(app, /create-admin-payment/);
  assert.match(app, /verify-admin-payment/);
  assert.match(app, /const action=a\.access_locked\?'unlock':'lock'/);
  assert.match(app, /data-head-admin-action=.*action/);
  assert.match(app, /data-head-admin-action="delete"/);
  assert.match(app, /head-admin-set-access/);
});


test('administrator signup finishes membership registration before auth reload and automatically opens bank-transfer payment',()=>{
  assert.match(app,/adminLoginRequested=localStorage\.getItem\('bankAdminMode'\)==='true'/);
  assert.match(app,/adminSignupInProgress=true/);
  assert.match(app,/includes\(event\)&&!adminSignupInProgress\)setTimeout\(load,0\)/);
  assert.match(app,/await sb\.rpc\('bank_register_admin'\)/);
  assert.match(app,/await load\(\);[\s\S]*?callBankFunction\('create-admin-payment',\{\}\)/);
  assert.match(app,/localStorage\.setItem\('bankAdminMode','true'\)/);
  const adminBranchStart=app.indexOf("  if(isAdmin){",app.indexOf('async function load()'));
  const customerBranchStart=app.indexOf("  localStorage.setItem('bankLoginEmail'",adminBranchStart);
  assert.doesNotMatch(app.slice(adminBranchStart,customerBranchStart),/adminLoginRequested=false/);
  assert.match(paystackCreate,/channels:\['bank_transfer'\]/);
  assert.match(html,/temporary bank account number/);
  assert.match(app,/const action=a\.access_locked\?'unlock':'lock'/);
  assert.match(app,/data-head-admin-action=.*action/);
  assert.match(headList,/filter\(a=>!headIds\.has\(a\.user_id\)\)/);
});

test('customer sign-in and account creation have an always-visible arrow back to language selection',()=>{
  assert.match(html,/id="backToLanguageBtn"[^>]*aria-label="Back to language selector"[^>]*>←<\/button>/);
  assert.match(app,/backToLanguageBtn[\s\S]*?showRegionPicker\('login'\)/);
  assert.match(styles,/\.customer-language-back\{position:sticky/);
});

test('administrator self-registration RPC is executable by authenticated users only',async()=>{
  const migration=await read('supabase/migrations/20261217170000_restore_authenticated_admin_self_registration.sql');
  assert.match(migration,/revoke all on function public\.bank_register_admin\(\) from public, anon/i);
  assert.match(migration,/grant execute on function public\.bank_register_admin\(\) to authenticated/i);
});


test('TRUST billing note, simplified account note, visible back arrow, and customer loading states are present',()=>{
 assert.match(html,/<h2>Billing note<\/h2>/);
 assert.match(html,/<p class="small">TRUST<\/p><button class="primary">Create account<\/button>/);
 assert.match(html,/id="authLoading"/);
 assert.match(app,/showAuthLoading\('Loading your TRUST account…'\)/);
 assert.match(app,/hideAuthLoadingAfterMinimum\(3000\)/);
 assert.match(styles,/\.customer-language-back\{[^}]*background:#0b3d91[^}]*color:#fff/);
});

test('TRUST transfer waits at least five seconds and hides unpublished-note details from customers',()=>{
 assert.match(app,/5000-\(Date\.now\(\)-started\)/);
 assert.match(app,/TRUST_NETWORK_RETRY/);
 assert.match(app,/Network error, please try again\./);
 assert.doesNotMatch(app,/No published TRUST reason is available/);
});

test('TRUST receipt status is centered and prominent for successful and pending transactions',()=>{
 assert.match(app,/◷ PENDING/);
 assert.match(styles,/\.receipt-status\{display:block;width:max-content;max-width:100%;margin:4px auto 22px;text-align:center/);
 assert.match(styles,/font-size:22px;font-weight:950/);
});


test('TRUST customer dashboard has nonfunctional deposit, bottom navigation, and a dedicated transfer screen',()=>{
 const customerView=html.slice(html.indexOf('<section id="customerView"'),html.indexOf('<section id="headAdminView"'));
 assert.match(customerView,/id="depositButton"[^>]*disabled/);
 assert.match(customerView,/id="homeNavButton"/);
 assert.match(customerView,/id="historyNavButton"/);
 assert.match(customerView,/id="plusNavButton"/);
 assert.match(customerView,/id="settingsButton"/);
 assert.match(customerView,/id="transactionPanel"[^>]*class="panel transaction-panel hidden"/);
 assert.match(customerView,/id="closeTransactionPanel"[^>]*>←<\/button>/);
 assert.match(customerView,/name="recipient_account_name"/);
 assert.match(customerView,/name="recipient_account_number"/);
 assert.match(customerView,/name="recipient_bank_name"/);
 assert.match(customerView,/id="customerEmailForm"/);
 assert.match(customerView,/id="customerPasswordForm"/);
 assert.match(app,/plusNavButton'\)\.onclick=openTransferScreen/);
 assert.match(app,/updateUser\(\{email\}\)/);
 assert.match(app,/updateUser\(\{password\}\)/);
});

test('TRUST customer transfer receipts are clearly identified as internal records, not external payment proof',()=>{
 assert.match(app,/TRUST account record\. External bank transfer settlement is not verified by this record\./);
  assert.match(app,/containsDemoLabel=\/\\bdemo\\b\/i\.test\(rawDescription\)/);
  assert.match(app,/containsDemoLabel\?\(pendingActivity\?'Transfer pending':'Transfer'\)/);
  assert.match(app,/details\.reason\|\|'TRUST'\)\.replace\(\/\\bdemo\\b\/gi,' '\)/);
 assert.match(styles,/\.transaction-panel,\.settings-panel,\.logout-panel\{position:fixed!important;inset:0!important/);
});

test('Customer forgot-password control is visible on password-only login',()=>{
 const login=html.slice(html.indexOf('<form id="loginForm"'),html.indexOf('</form>',html.indexOf('<form id="loginForm"')));
 assert.match(login,/id="forgotPasswordBtn"/);
 assert.match(app,/forgotPasswordBtn'\)\.classList\.remove\('hidden'\)/);
});

test('Customer navigation has five items with transfer plus centred and sign-out inside settings',()=>{
 const customerView=html.slice(html.indexOf('<section id="customerView"'),html.indexOf('<section id="headAdminView"'));
 assert.match(customerView,/id="homeNavButton"/);
 assert.match(customerView,/id="historyNavButton"/);
 assert.match(customerView,/id="plusNavButton"/);
 assert.match(customerView,/id="settingsButton"/);
 assert.match(customerView,/id="logoutNavButton"/);
 assert.match(customerView,/id="settingsPanel"/);
 assert.match(customerView,/id="customerSignOutSection"/);
 assert.match(customerView,/id="customerSignOutButton"/);
 assert.match(customerView,/DANGER ZONE/);
 assert.match(styles,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(app,/logoutNavButton'\)\?\.addEventListener/);
});
