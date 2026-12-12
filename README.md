# FAST Banking Platform

FAST is a multi-region banking platform with customer and administrator experiences for seven selected regions: United States, South Korea, Japan, Thailand, European Union, Mexico and United Kingdom.

## Customer experience
- Region and language selection with regional currency formatting.
- Customer registration, sign-in, password recovery and profile management.
- FAST account dashboard with available balance and account activity.
- Transfer request submission and customer email notifications.
- Customer access linked to the administrator workspace that issued the six-digit join code.

## Administrator experience
- Administrator workspaces with customer separation.
- Customer directory, account balance adjustments, customer announcements and email tools.
- Customer and transfer-history management through authenticated server functions.

## Banking and payment connections
FAST is designed to connect to authorized banking and payment providers. The current transfer submission function creates a pending request in the FAST database; it does not yet call a bank payment endpoint or receive a provider settlement callback. A provider integration must be configured before transfers can be marked completed or refunds can be issued. Provider credentials belong in secure server-side environment variables, never in browser code or Git.

## Supabase
The connected Supabase project manages authentication, customer profiles, accounts, workspace membership and activity. Review the migrations before applying them to another project. Do not rerun old migrations blindly.

## Netlify environment variables
Set these in Netlify Site configuration > Environment variables:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `BANK_SUPABASE_SERVICE_ROLE_KEY` (private server-side key)
- `EMAIL_USERNAME` (Gmail address)
- `EMAIL_PASSWORD` (Google App Password)

Never place the service-role key, Gmail password or administrator password in public website files or GitHub. Configure the deployed Netlify URL in Supabase Authentication URL Configuration.

## Build and deploy
Netlify publishes the project root and uses `netlify/functions` for serverless functions. The configured build command runs `npm run build`, which syntax-checks the browser JavaScript and serverless function modules before deployment.

A successful build does not replace end-to-end checks. Registration, login, password recovery, photo upload, administrator access separation, email delivery and provider settlement callbacks require testing in the connected environments.
