# Banking Portal

A multi-region banking portal with customer and administrator workspaces. It supports regional language and currency settings for the United States, South Korea, Japan, Thailand, the European Union, Mexico and the United Kingdom.

## Customer workspace
- Account registration, sign-in, password recovery and profile photo.
- Account overview, balance and activity history.
- Transfer to another registered account using the recipient's account number, registered name and email.
- Account notes and email notifications.

The Deposit control is currently disabled. Transfers use the account database function and require end-to-end verification with two separately registered accounts before release.

## Administrator workspace
- Private administrator workspaces and customer access codes.
- Customer directory scoped to the administrator's workspace.
- Balance adjustments, customer emails and private account notes.
- Transfer history and customer account management.

## Infrastructure
The website uses Supabase Auth, Postgres and Realtime, with Netlify hosting and serverless functions. Payment-provider processing must be verified against the provider's actual integration and credentials before describing deposits or transfers as externally settled.

Keep all private credentials in server-side environment variables. Never place service-role keys or provider secrets in browser code or Git.

## Weekly administrator access and Paystack

- Administrator registration remains open to multiple independent administrators.
- Administrator access is activated for seven days after Paystack confirms a payment of NGN 10,000.
- Expired administrators are sent to the renewal screen. Their customer workspaces and records are retained while access is suspended.
- Renewal payments extend from the later of the current expiry or the confirmed payment time, preventing overlapping renewals from shortening access.
- The server initializes Paystack Redirect Checkout and verifies the transaction reference, successful status, exact amount (1,000,000 kobo), and NGN currency before activating access.
- Paystack webhook endpoint after deployment: `/.netlify/functions/paystack-webhook`.

Required Netlify environment variables:
- `PAYSTACK_SECRET_KEY` — the live secret key; server-side only.
- `PAYSTACK_WEBHOOK_SECRET` — the webhook signing secret from Paystack Developers settings. The webhook also supports Paystack's legacy `x-paystack-signature` while that header is available.
- Existing `SUPABASE_URL` and `BANK_SUPABASE_SERVICE_ROLE_KEY` server settings.

The current hosted-redirect checkout does not require the Paystack public key. Never commit provider keys to Git or place the secret key in browser code.
