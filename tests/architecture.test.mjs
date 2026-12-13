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

test('customer home exposes FAST network limits and only the disabled deposit and transfer actions', () => {
  assert.match(html, /id="fastNetworkNotice" class="notice" role="note">FAST<\/div>/);
  assert.match(html, /id="depositButton"[^>]*disabled[^>]*aria-disabled="true"/);
  assert.match(html, /id="transferButton"/);
  assert.doesNotMatch(html, /\bRefund\b/i);
});

test('customer transfer debits the account and creates a pending FAST receipt after 15 seconds',()=>{
  const form=html.slice(html.indexOf('id="transferForm"'),html.indexOf('</form>',html.indexOf('id="transferForm"')));
  assert.match(form,/name="recipient_account_name" type="text" required/);
  const handler=app.slice(app.indexOf("let transferBusy=false;"),app.indexOf("$('creditForm').onsubmit"));
  assert.match(handler,/bank_create_demo_transfer_request/);
  assert.match(handler,/p_request_id:requestId/);
  assert.match(handler,/p_reason:String\(latestAnnouncement\.message\)/);
  assert.match(handler,/setTimeout\(resolve,Math\.max\(0,15000-/);
  assert.match(handler,/showPendingTransferReceipt\(receiptDetails\)/);
  assert.match(app,/receipt-disclaimer[^<]*|receipt-disclaimer/);
  assert.match(app,/FAST/);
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

test('FAST email uses the selected region bank mark, region palette and FAST footer', () => {
  assert.match(emailBrand, /regionalBrand/);
  for (const name of ['Chase','KB Kookmin Bank','MUFG Bank','Kasikornbank','Revolut','BBVA','HSBC']) assert.ok(emailBrand.includes(name));
  assert.match(emailBrand, /brand\.logo/);
  assert.match(emailBrand, /footer:'FAST'/);
  assert.match(emailBrand, /disclosure:'FAST'/);
});

test('transfer form debits once, stores a pending FAST ledger receipt and waits 15 seconds',()=>{
  const form=html.slice(html.indexOf('id="transferForm"'),html.indexOf('</form>',html.indexOf('id="transferForm"')));
  assert.match(form,/name="recipient_account_name" type="text" required/);
  assert.match(form,/name="recipient_account_number" type="text" required/);
  assert.match(form,/name="recipient_email" type="text" required/);
  const handler=app.slice(app.indexOf("let transferBusy=false;"),app.indexOf("$('creditForm').onsubmit"));
  assert.match(handler,/bank_create_demo_transfer_request/);
  assert.match(handler,/p_request_id:requestId/);
  assert.match(handler,/p_reason:String\(latestAnnouncement\.message\)/);
  assert.match(handler,/setTimeout\(resolve,Math\.max\(0,15000-/);
  assert.match(handler,/showPendingTransferReceipt\(receiptDetails\)/);
  assert.match(handler,/loadCustomer\(\)/);
  assert.doesNotMatch(handler,/bank_internal_transfer/);
  assert.match(app,/Pending transfer receipt/);
  assert.match(app,/receipt-disclaimer/);
  assert.match(app,/FAST/);
  assert.match(app,/activity-receipt-trigger/);
  assert.match(app,/receipt-watermark/);
  assert.match(app,/card\.classList\.remove\('pending-receipt-card'\)/);
});

test('recipient accounts refresh from realtime updates with a ten-second fallback', () => {
  assert.match(app, /table:'bank_accounts',filter:'id=eq.'\+account\.id/);
  assert.match(app, /user_id\.eq\.'\+current\.id\+',customer_id\.eq\.'/);
  assert.match(app, /table:'bank_activity',filter:'account_id=eq.'\+account\.id/);
  assert.match(app, /setInterval\(refreshCurrentView,10000\)/);
  assert.match(app, /Processing FAST transfer/);
  assert.match(translations, /Processing FAST transfer…/);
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


test('KBank and Revolut use official brand-hosted logo assets and Revolut black', () => {
  assert.ok(app.includes('https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg'));
  assert.ok(app.includes('https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif'));
  assert.ok(app.includes('https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif'));
  assert.match(app, /storage\.googleapis\.com\/revolut-prod-apps_cdn\/Brand\/Retail\/Logos\/Wordmark\/Revolut_Black\.svg/);
  assert.match(styles, /body\[data-region="EU"\]\{--region-accent:#161618/);
});

test('every region keeps the same BANK dashboard and varies only the approved identity colors', () => {
  assert.match(styles, /All regions use the same BANK dashboard structure/);
  assert.match(styles, /\.region-dashboard\{display:flex;flex-direction:column;gap:18px\}/);
  assert.doesNotMatch(styles, /body\[data-region="(?:KR|JP|TH|US|EU|MX|GB)"\] \.region-dashboard/);
  assert.doesNotMatch(app, /regionServiceMenus|previewServiceGrid/);
  for (const color of ['#FFBC00','#E60000','#00A950','#005EB8','#161618','#001391','#DB0011']) assert.ok(styles.includes(color), color);
});

test('FAST customer-facing copy uses FAST branding for the debit workflow', () => {
  assert.doesNotMatch(app, /FAST transfer successful|account-to-account transfer .* was posted/);
  assert.match(app, /Debited/);
  assert.match(app, /Credited/);
  assert.match(translations, /FAST transfer successful/);
  assert.match(app,/FAST/);
});


test('API roles cannot truncate exposed public tables', () => {
  assert.match(truncateSql, /revoke truncate on all tables in schema public from public, anon, authenticated/i);
  assert.match(truncateSql, /alter default privileges for role postgres in schema public/i);
  assert.match(truncateSql, /revoke truncate on tables from public, anon, authenticated/i);
});


test('customer and administrator entry points are separated', () => {
  assert.ok(html.includes('id="adminHoldButton" class="admin-hold-button" type="button" aria-label="Open separate sign-in" title="Separate sign-in">↗</button>'));
  assert.ok(html.includes('id="createAccountBtn" class="text-button" type="button">Create New Account</button>'));
  assert.match(html, /id="createAdminAccountBtn" class="text-button hidden"/);
  assert.match(html, /id="adminSignupForm" class="hidden"/);
  assert.match(app, /if\(isAdmin&&!adminLoginRequested\)/);
  assert.match(app, /if\(!adminLoginRequested\)return/);
  assert.match(app, /Return to login/);
});

test('customer registration starts with readable language and bank selection, then collects required details in order', () => {
  assert.match(html, /id="regionPicker"/);
  assert.match(html, /class="region-choice" data-region="KR"/);
  assert.match(html, /class="region-mark"[^>]*><img src="https:\/\/oimg1\.kbstar\.com\/img\/about\/2020\/img_ci_about_02\.gif"/);
  for (const logo of [
    'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chase_logo_2007.svg',
    'https://oimg1.kbstar.com/img/about/2020/img_ci_about_02.gif',
    'https://www.mufg.jp/dam/profile/philosophy/index_img_003_en.gif',
    'https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg',
    'https://storage.googleapis.com/revolut-prod-apps_cdn/Brand/Retail/Logos/Wordmark/Revolut_Black.svg',
    'https://upload.wikimedia.org/wikipedia/commons/0/05/BBVA_2019.svg',
    'https://upload.wikimedia.org/wikipedia/commons/a/aa/HSBC_logo_%282018%29.svg'
  ]) assert.ok(html.includes(logo), 'missing bank logo: ' + logo);
  const form = html.slice(html.indexOf('id="signupForm"'), html.indexOf('</form>', html.indexOf('id="signupForm"')));
  const fields = ['name="full_name"', 'name="email"', 'name="phone"', 'name="dob"', 'name="address"', 'name="admin_code"', 'name="avatar"', 'name="password"'];
  const positions = fields.map(field => form.indexOf(field));
  assert.ok(positions.every(position => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a,b) => a-b));
});

test('cross-device login asks for the registered email once, then supports password-only return login and keeps the seven-second splash', () => {
  assert.match(app, /localStorage\.getItem\('bankLoginEmail'\)/);
  assert.match(app, /email\.type=saved\?'hidden':'email';email\.required=!saved;email\.value=saved/);
  assert.match(app, /7000-\(Date\.now\(\)-started\)/);
  assert.match(app.slice(app.indexOf('async function chooseRegion'), app.indexOf("document.querySelectorAll('.region-choice'")), /await showBrandSplash\(code\)/);
  assert.match(app, /if\(data\?\.session\)await sb\.auth\.signOut\(\{scope:'local'\}\);localStorage\.removeItem\('bankAdminMode'\);adminLoginRequested=false;showRegionPicker\('login'\)/);
  assert.match(app, /function showRegionPicker\(purpose='login'\)/ );
  assert.match(app, /if\(!user\)\{current=null;localStorage\.removeItem\('bankAdminMode'\);adminLoginRequested=false;showRegionPicker\('login'\);return\}/);
  assert.match(html, /<input name="email" type="email" autocomplete="username" required>/);
  assert.match(app, /\$\('createAccountBtn'\)\.onclick=\(\)=>\{accountCreationRequested=true;showCustomerSignup\(\)\}/);
  assert.match(app, /function showCustomerSignup\(\)/);
});

test('email regional accents match the approved website regional colors', () => {
  for (const color of ['#FFBC00','#E60000','#00A950','#005EB8','#161618','#001391','#DB0011']) assert.ok(emailBrand.includes(color), color);
});

test('account emails use FAST branding and the correct production website', () => {
  assert.match(emailBrand, /FAST ACCOUNT UPDATE/);
  assert.match(emailBrand, /const dashboard='https:\/\/bank-m261\.netlify\.app\/'/);
  assert.doesNotMatch(emailBrand, /bank-god9\.netlify\.app/i);
  assert.match(emailBrand, /disclosure:'FAST'/);
});

test('administrator and customer remembered logins remain separate on the same device', () => {
  assert.match(html, /id="backToCustomerLogin" class="text-button hidden"/);
  assert.match(app, /localStorage\.setItem\('bankAdminLoginEmail'/);
  assert.match(app, /localStorage\.setItem\('bankLoginEmail'/);
  assert.match(app, /localStorage\.getItem\('bankAdminMode'\)==='true'/);
  assert.match(app, /localStorage\.removeItem\('bankAdminMode'\)/);
  assert.match(app, /resetPasswordForEmail\(email,\{redirectTo:'https:\/\/bank-m261\.netlify\.app\/'\}\)/);
});


test('administrator sign-in uses a separate FAST design without a regional bank logo', () => {
  assert.match(html, /id="adminAuthView"/);
  assert.match(html, /fast-admin-mark/);
  assert.match(html, /id="announcementForm"/);
  assert.match(html, /id="announcementDelete"/);
  assert.match(html, /id="announcementStatus"/);
  assert.ok(app.includes('function showAdminAuthScreen()'));
  assert.ok(app.includes("document.body.classList.add('admin-mode')"));
  assert.ok(app.includes("moveAdminControls('adminAuthMount')"));
  assert.match(emailBrand, /FAST ACCOUNT UPDATE/);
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

test('email notifications use FAST branding and the concise FAST label', () => {
  assert.match(emailBrand, /FAST ACCOUNT UPDATE/);
  assert.match(emailBrand, /FAST Account Services/);
  assert.match(emailBrand, /disclosure:'FAST'/);
  for (const name of ['Chase','KB Kookmin Bank','MUFG Bank','Kasikornbank','Revolut','BBVA','HSBC']) assert.ok(emailBrand.includes(name));
});


test('language and country picker appears first; selected bank splash runs seven seconds before login and again after customer ID confirmation', () => {
  assert.match(app, /const browserLanguage=\(navigator.language\|\|'en'\)\.slice\(0,2\)\.toLowerCase\(\);[\s\S]*?showRegionPicker\('login'\);\s*if\(!cfg\.SUPABASE_URL/);
  assert.match(app, /await showBrandSplash\(code\);[\s\S]*?showLoginScreen\(\)/);
  assert.match(html, /<section id="regionPicker" class="panel auth">/);
  assert.match(html, /<header class="topbar hidden">/);
  assert.match(app, /const remaining=Math\.max\(0,7000-\(Date\.now\(\)-started\)\)/);
  assert.match(app, /\$\('continueCustomerId'\)\.onclick=async\(\)=>\{[\s\S]*?await showBrandSplash\(selectedRegion\);[\s\S]*?document\.documentElement\.lang=selectedLanguage/);
  assert.match(html, /id="regionTitle">Choose your language</);
  assert.ok(translations.includes('사용할 언어를 선택하세요'));
  assert.match(html, /id="regionIntro" class="muted">Select the language you want to use on this website\./);
  assert.match(styles, /\.region-choice\{min-height:116px/);
  for (const phrase of ['이 웹사이트에서 사용할 언어를 선택하세요.','このウェブサイトで使用する言語を選択してください。','เลือกภาษาที่คุณต้องการใช้บนเว็บไซต์นี้','Selecciona el idioma que deseas usar en este sitio web.']) assert.ok(translations.includes(phrase));
});

test('customer selects the resolved ID after password authentication and continues through the second splash', () => {
  assert.match(html, /id="customerIdConfirmView"/);
  assert.match(html, /id="customerIdOption"/);
  assert.match(html, /id="continueCustomerId"/);
  assert.match(app, /await loadAccount\(\);[\s\S]*customerId=account\.account_number/);
  assert.match(app, /view\('customerIdConfirmView'\)/);
  assert.match(app, /\$\('continueCustomerId'\)\.onclick=async\(\)=>\{[\s\S]*?await showBrandSplash\(selectedRegion\);[\s\S]*?view\('customerView'\)/);
  assert.match(app, /sessionStorage\.setItem\('bankCustomerIdConfirmed',current\.id\)/);
});

test('new devices can sign in with registered email and password; optional secure email linking remains available', () => {
  assert.match(html, /id="linkThisDeviceBtn"/);
  assert.match(html, /id="deviceLinkPanel"/);
  assert.match(html, /id="deviceLinkForm"/);
  assert.match(app, /signInWithOtp\(\{email,options:\{shouldCreateUser:false,emailRedirectTo:/);
  assert.match(app, /Enter your registered customer email and password on a new device/);
  assert.match(app, /localStorage\.setItem\('bankLoginEmail',String\(user\.email\|\|''\)\)/);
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
test('credit email uses the requested wording and sender identity with FAST label and regional branding',()=>{
  assert.match(sendCreditAlert,/receipt\.sender_name/);
  assert.match(sendCreditAlert,/was created to your account/);
  assert.match(sendCreditAlert,/Your available account balance is/);
  assert.match(sendCreditAlert,/Thanks for banking with us/);
  assert.match(emailBrand,/disclosure:'FAST'/);
  assert.match(emailBrand,/linear-gradient\(135deg,#eef2f7 0%,#e7edf5 100%\)/);
  assert.match(emailBrand,/brand\.logo/);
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
test('only pending receipts render Reason and debit confirmation remains visible for seven seconds',()=>{
  assert.ok(app.includes("const isPending=!credited&&String(details.status||'').toUpperCase()==='PENDING'"));
  assert.ok(app.includes("...(isPending?[['Reason',details.reason||'FAST']]:[])"));
  assert.ok(app.includes("setTimeout(()=>el.classList.add('hidden'),7000)"));
  assert.ok(app.includes("showDebitAlert(amount,posted.balance,posted.currency||account.currency)"));
  assert.ok(html.includes('id="debitAlertToast"'));
  assert.match(styles,/\.debit-alert-toast\{position:fixed;z-index:11000/);
});
test('Kasikornbank uses the official current logo asset consistently',()=>{
  const official='https://upload.wikimedia.org/wikipedia/commons/9/97/Kasikornbank_Logo.svg';
  assert.ok(app.includes(official));assert.ok(html.includes(official));assert.ok(emailBrand.includes(official));
  assert.doesNotMatch(app,/kasikornbank\.com\/SiteCollectionDocuments\/about\/img\/logo\/master-brand\.png/);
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

test('customer and administrator accounts can authenticate from a fresh browser without relying on device-local saved email',()=>{
  assert.match(html, /<label id="loginEmailLabel">Email<input name="email" type="email" autocomplete="username" required><\/label>/);
  assert.match(app, /function syncLoginIdentity\(\)\{const saved=localStorage\.getItem\('bankLoginEmail'\)\|\|'';const email=\$\('loginForm'\)\.elements\.email;email\.type=saved\?'hidden':'email';email\.required=!saved/);
  assert.match(app, /function syncAdminLoginIdentity\(\)\{const saved=localStorage\.getItem\('bankAdminLoginEmail'\)\|\|'';const email=\$\('loginForm'\)\.elements\.email;email\.type=saved\?'hidden':'email';email\.required=!saved/);
  assert.match(app, /signInWithPassword\(\{email,password:f\.get\('password'\)\}\)/);
  assert.match(app, /localStorage\.setItem\(adminLoginRequested\?'bankAdminLoginEmail':'bankLoginEmail',email\)/);
  assert.match(app, /Enter your administrator email and password on this device/);
});
