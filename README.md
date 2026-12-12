# FAST

FAST is a multi-region account platform with customer and administrator workspaces. It supports seven regional themes: United States, South Korea, Japan, Thailand, European Union, Mexico and United Kingdom.

## Customer features
- Regional selection, language display and currency formatting.
- Customer registration, sign-in, password recovery and profile photo.
- Account dashboard with current balance and activity history.
- Deposit balance to a FAST account.
- Transfer balance to another FAST customer using the recipient's FAST account number, registered name and email.
- Account notes and email notifications.

## Administrator features
- Private administrator workspaces and six-digit customer access codes.
- Customer directory scoped to each administrator.
- Post FAST balance credits.
- Send customer emails and private account notes.
- Review transfer history and manage customer accounts.

## Account operations
Deposits and transfers are recorded in the FAST account ledger in Supabase. Transfers update the sender and recipient balances together in a single database transaction. The current transaction engine is the FAST ledger; third-party bank settlement connections are not configured.

## Supabase and Netlify
The app uses Supabase Auth, database functions and Realtime for account sign-in, customer workspaces, balances, transaction history and cross-browser updates. Netlify hosts the website and serverless email functions.

Keep the Supabase service-role secret and email credentials in Netlify server-side environment variables only. Never put private keys or passwords in browser code or Git.

## Build and deployment
Netlify publishes the repository root and uses `netlify/functions` for serverless functions. The configured build command runs `npm run build`. Authenticated flows, account actions, email delivery and administrator separation still require end-to-end testing in the deployed preview.
