# BANK practice portal

BANK is an independent practice environment, not a financial institution. Balances, deposits, transfers, credits and activity are practice records. No real funds are held or moved.

## Included
- Registration and sign-in for seven regions: US, South Korea, Japan, Thailand, EU, Mexico and UK.
- Customer profile, prominent profile photo, regional currency, account reference and activity history.
- Region/language selector before login or account creation, including when returning to the site.
- Original BANK styling, regional dashboard layouts, practice deposits and same-currency practice transfers.
- Customer-to-admin inbox with sender name, email, country, timestamp and read status.
- Admin customer directory, practice balances/credits, announcements and email composer.
- Private profile-photo storage and Supabase Realtime refresh.
- Localized blue BANK-branded welcome and credit-alert emails.
- Netlify Functions for registration, secure admin customer creation, customer email and credit alerts.

## Supabase
The existing Supabase schema was extended by the SQL steps already completed in the project setup. Do not rerun old migrations blindly. The customer-message table and administrator inbox functions were also added separately.

## Netlify environment variables
Set these in Netlify Site configuration > Environment variables:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `BANK_SUPABASE_SERVICE_ROLE_KEY` (private server-side key)
- `EMAIL_USERNAME` (Gmail address)
- `EMAIL_PASSWORD` (Google App Password)

Never place the service-role key, Gmail password or admin password in public website files or GitHub. Set the deployed Netlify URL in Supabase Authentication URL Configuration.

### Secret-scanning exception
The public browser configuration in `config.js` includes the Supabase project URL. Netlify secret scanning is configured in `netlify.toml` to omit only the `SUPABASE_URL` variable name, because the project URL is public by design and is not an authentication secret. Do not add `BANK_SUPABASE_SERVICE_ROLE_KEY`, `EMAIL_PASSWORD`, or any other private credential to `SECRETS_SCAN_OMIT_KEYS`. Those values must remain private and subject to secret scanning.

## Build and deploy
The included `netlify.toml` publishes the project root and uses `netlify/functions` for serverless functions. The project build command is `npm run build`.

## Verification
A successful deployment still requires live testing of registration, login, photo upload, practice transactions, admin inbox, email delivery and cross-device synchronization. BANK is a practice environment; it does not hold or move real money.
