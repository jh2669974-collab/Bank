# BANK practice portal

BANK is an independent practice environment, not a financial institution. Balances, deposits, transfers and credits are practice records. No real funds are held or moved.

## Customer experience
- Registration and sign-in for seven regions: US, South Korea, Japan, Thailand, EU, Mexico and UK.
- Regional language and currency selection.
- Customer name and available practice balance, with a small profile photo in the balance banner.
- One Deposit & Transfer action for practice deposits and international transfer requests.
- Settings for account information.
- Account activity and transfer-request history.
- Private profile-photo storage and Supabase Realtime refresh.

## Administrator experience
- Administrator sign-in and password change using the current password.
- Customer directory, practice balance credits, announcements and email tools.
- Secure Netlify Functions for customer creation, welcome emails, customer emails and credit alerts.
- Transfer-request review.

The customer dashboard does not include a customer-to-administration messaging inbox.

## Supabase
The existing Supabase schema and migrations are managed in the connected project. Do not rerun old migrations blindly.

## Netlify environment variables
Set these in Netlify Site configuration > Environment variables:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `BANK_SUPABASE_SERVICE_ROLE_KEY` (private server-side key)
- `EMAIL_USERNAME` (Gmail address)
- `EMAIL_PASSWORD` (Google App Password)

Never place the service-role key, Gmail password or administrator password in public website files or GitHub. Configure the deployed Netlify URL in Supabase Authentication URL Configuration.

## Secret-scanning exception
The public browser configuration in `config.js` includes the Supabase project URL. Netlify secret scanning omits only the `SUPABASE_URL` variable name because the project URL is public by design and is not an authentication secret. Do not add `BANK_SUPABASE_SERVICE_ROLE_KEY`, `EMAIL_PASSWORD`, or any other private credential to `SECRETS_SCAN_OMIT_KEYS`.

## Build and deploy
Netlify publishes the project root and uses `netlify/functions` for serverless functions. The configured build command runs `npm run build`, which syntax-checks the browser JavaScript and all serverless function modules before deployment.

## Verification limits
A successful build and deployment do not prove that every authenticated customer flow or email provider works. Registration, login, password recovery, photo upload, practice transactions, administrator actions, email delivery and cross-device synchronization require safe end-to-end tests with test accounts. BANK is a practice environment; it does not hold or move real money.
