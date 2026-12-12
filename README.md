# FAST Fun Bank

FAST Fun Bank is a self-contained, multi-region fun-banking experience with customer and administrator workspaces. It supports seven regional themes: United States, South Korea, Japan, Thailand, European Union, Mexico and United Kingdom.

## Customer features
- Regional selection, language display and currency formatting.
- Customer registration, sign-in, password recovery and profile photo.
- Account dashboard, fun-balance and activity history.
- Add fun-bank funds directly to the signed-in account.
- Transfer fun-bank balance to another FAST customer using their FAST account details.
- Receive account notes and email notifications.

## Administrator features
- Private administrator workspaces and six-digit customer join codes.
- Customer directory scoped to each administrator.
- Post fun-balance credits and refund credits.
- Send customer emails and private account notes.
- Review transfer requests and manage customer accounts.

## Internal fun-bank operations
Deposits and refunds update the FAST fun-bank ledger in Supabase. They are internal game balances and do not send or receive real money. Transfer submissions create internal requests; they do not connect to external payment networks.

## Supabase and Netlify
The app uses Supabase Auth and database functions for sign-in, customer workspaces and the fun-bank ledger. Netlify hosts the website and serverless email functions. No external bank-provider API key is required for the fun-bank features.

Keep the Supabase service-role secret and email credentials in Netlify server-side environment variables only. Never put private keys or passwords in browser code or Git.

## Build and deployment
Netlify publishes the repository root and uses `netlify/functions` for serverless functions. The configured build command runs `npm run build`. Authenticated flows, account actions, email delivery and administrator separation still require end-to-end testing in the deployed preview.
