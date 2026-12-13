# Banking Portal

A multi-region banking portal with customer and administrator workspaces. It supports regional language and currency settings for the United States, South Korea, Japan, Thailand, the European Union, Mexico and the United Kingdom.

## Customer workspace
- Account registration, sign-in, password recovery and profile photo.
- Account overview, balance and activity history.
- Submit a FAST transfer between active accounts registered on this platform, after the recipient's bank, account name, account number, email and currency are validated. The transfer updates the two internal account ledgers; it does not settle through external bank networks. After the transfer, the customer sees the latest published workspace notice, or a clear transfer result if no notice is available.
- Private account notes, administrator group notices scoped to each administrator's registered customers, and FAST-branded email notifications. Group notices can be published, edited and deleted from the administrator workspace.

The Deposit control is currently disabled. Customer-to-customer money transfers are not enabled. Administrator credits are the only balance-increasing action and remain restricted to customers in that administrator's workspace.

## Administrator workspace
- Private administrator workspaces and customer access codes.
- Customer directory scoped to the administrator's workspace.
- Balance adjustments, customer emails and private account notes.
- Transfer history and customer account management.

## Infrastructure
The website uses Supabase Auth, Postgres and Realtime, with Netlify hosting and serverless functions. FAST-branded email messages identify the internal account network and do not use external bank logos. Payment-provider processing must be verified against the provider's actual integration and credentials before describing deposits or transfers as externally settled.

Keep all private credentials in server-side environment variables. Never place service-role keys or provider secrets in browser code or Git.

## Weekly administrator access and Paystack

- Administrator registration remains open to multiple independent administrators.
- Administrator access is activated for seven days after Paystack confirms a payment of NGN 7,500.
- Expired administrators are sent to the renewal screen. Their customer workspaces and records are retained while access is suspended.
- Each successful payment grants exactly seven days from Paystack's verified `paid_at` timestamp; renewals do not stack from an older expiry.
- The server initializes Paystack Redirect Checkout and verifies the transaction reference, successful status, exact amount (750,000 kobo), and NGN currency before activating access.
- Paystack webhook endpoint after deployment: `/.netlify/functions/paystack-webhook`.

Required Netlify environment variables:
- `PAYSTACK_SECRET_KEY` — the live secret key; server-side only.
- `PAYSTACK_WEBHOOK_SECRET` — optional; only add this if using the separate timestamped webhook-signature mode. Standard Paystack `x-paystack-signature` verification uses `PAYSTACK_SECRET_KEY`.
- Existing `SUPABASE_URL` and `BANK_SUPABASE_SERVICE_ROLE_KEY` server settings.

The current hosted-redirect checkout does not require the Paystack public key. Never commit provider keys to Git or place the secret key in browser code.
