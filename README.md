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
