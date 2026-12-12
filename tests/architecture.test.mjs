import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const app = read('app.js');
const styles = read('styles.css');
const translations = read('i18n.js');
const auth = read('netlify/functions/lib/auth.mjs');
const paystackCreate = read('netlify/functions/create-admin-payment.mjs');
const paystackVerify = read('netlify/functions/verify-admin-payment.mjs');
const headList = read('netlify/functions/head-admin-list.mjs');
const headAccess = read('netlify/functions/head-admin-set-access.mjs');
const deletion = read('netlify/functions/delete-customer.mjs');
const transferSql = read('supabase/migrations/20261212190000_transfer_ledger_and_access_hardening.sql');
const subscriptionSql = read('supabase/migrations/20261212210000_admin_weekly_subscription_paystack.sql');
const headSql = read('supabase/migrations/20261212223000_head_admin_controls.sql');
const accountSql = read('supabase/migrations/20261212235000_clean_customer_account_creation.sql');
const retiredRpcSql = read('supabase/migrations/20261212234000_remove_legacy_customer_money_rpcs.sql');
const truncateSql = read('supabase/migrations/20261213001000_revoke_api_table_truncate.sql');

test('customer home exposes only the disabled deposit and transfer actions', () => {
  assert.match(html, /id="depositButton"[^>]*disabled[^>]*aria-disabled="true"/);
  assert.match(html, /id="transferButton"/);
  assert.doesNotMatch(html, /\bRefund\b/i);
});

test('customer transfer uses the single internal ledger RPC and a retry identifier', () => {
  assert.match(app, /sb\.rpc\('bank_internal_transfer',payload\)/);
  assert.match(app, /crypto\.randomUUID\(\)/);
  assert.match(transferSql, /bank_transfer_idempotency/);
  assert.match(transferSql, /for update/);
  assert.match(transferSql, /Insufficient available balance/);
  assert.match(transferSql, /transfer_sent/);
  assert.match(transferSql, /transfer_received/);
});

test('Live Sales waits fifteen seconds before fetching the latest note', () => {
  assert.match(app, /setTimeout\(resolve,15000\)/);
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


test('retired label is absent from customer-facing assets', () => {
  const retiredLabel = String.fromCharCode(70, 65, 83, 84).toLowerCase();
  for (const [name, source] of [['index.html', html], ['app.js', app], ['styles.css', styles], ['i18n.js', translations]]) {
    assert.equal(source.toLowerCase().includes(retiredLabel), false, name + ' still contains the retired label');
  }
  assert.doesNotMatch(html, /\b(?:practice|demo|simulated)\b/i);
});


test('API roles cannot truncate exposed public tables', () => {
  assert.match(truncateSql, /revoke truncate on all tables in schema public from public, anon, authenticated/i);
  assert.match(truncateSql, /alter default privileges for role postgres in schema public/i);
  assert.match(truncateSql, /revoke truncate on tables from public, anon, authenticated/i);
});
