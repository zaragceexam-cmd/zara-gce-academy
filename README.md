# Zara GCE Academy — production foundation

Next.js App Router + TypeScript + Supabase starter for the Zara GCE Academy marketplace.

## Included
- Supabase email/password authentication
- Role-aware admin/student/tutor routes
- PostgreSQL schema for profiles, subjects, tutor profiles, bookings, payments, reviews and settings
- Row Level Security (RLS) policies
- Server-side admin authorization helper
- Initial admin provisioning through Supabase SQL (assign role only to a trusted user)
- Multi-currency configuration: XAF, USD, EUR, GBP
- 20% platform commission setting
- 60-minute standard lesson setting

## Not included / still requires credentials and provider setup
- Live payment/payout activation (sandbox-ready integration code is included; merchant approval and live keys are still required)
- Video classroom provider
- Email/SMS delivery
- Production identity verification
- Legal review and safeguarding workflow
- Deployment to a domain

Never expose the Supabase service-role key in browser code. Never trust a client-supplied role or payment amount.

## Setup
1. Install Node.js 20.9+.
2. Create a Supabase project.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable/anon key.
4. In Supabase SQL Editor, run `supabase/migrations/001_initial_schema.sql`.
5. Create your first user through the app's signup page.
6. In Supabase SQL Editor, promote that known user to admin using the SQL shown below.
7. Run `npm install` and `npm run dev`.

### Promote the first administrator
Replace the email with the email address of the account you personally created and verified:

```sql
update public.profiles
set role = 'admin'
where email = 'YOUR-VERIFIED-ADMIN-EMAIL';
```

Do this only for a trusted account. The app does not allow public self-selection of the admin role.

## Environment variables
See `.env.example`. The anon key is designed for browser use when RLS is correctly configured.

## Important production notes
- Payment records are updated only after server-side transaction verification; webhook notifications are signature-checked and independently verified.
- Calculate the 20% commission on the server using the tutor's agreed price and currency. Do not accept a commission amount from the browser.
- The database migration includes a tutor-time exclusion constraint to prevent overlapping active bookings.
- Add guardian consent and safeguarding procedures for minors.
- Configure Supabase Auth email templates, redirect URLs, rate limits and MFA for administrators.
- Review RLS policies and test with separate student, tutor and admin accounts before production.

## Payments and tutor payouts (Flutterwave)

The codebase includes a first-pass Flutterwave hosted-checkout integration, server-side transaction verification, signed webhook handling, validated 60-minute booking creation, tutor application and administrator approval, tutor payout account capture, lesson completion and an admin-only payout initiation endpoint.

### Database update
After running `001_initial_schema.sql`, create and promote your first verified administrator, then run `002_payments_bookings_payouts.sql` in the Supabase SQL Editor. Apply migrations in order on a fresh project. The migration creates the tutor application and review workflow, booking overlap protection, payment references, payout accounts and payout ledger.

### Environment
Copy `.env.example` to `.env.local`. Set the Supabase project URL and public anon/publishable key, plus the server-only service-role key. Add Flutterwave **test** secret key and a long random webhook secret. Never commit `.env.local`, never expose service-role or Flutterwave secret keys in browser code, and never paste them into chat.

### Flutterwave setup
1. Create/verify the academy merchant account and complete KYC.
2. Enable XAF Mobile Money collections for MTN and Orange Money.
3. Enable Transfers via API and confirm Cameroon XAF mobile-money payout capability.
4. Set webhook URL to `https://YOUR_DOMAIN/api/webhooks/flutterwave`, use the same random secret as `FLW_SECRET_HASH`, and enable retries.
5. Test checkout, transaction verification, duplicate webhook delivery, failed payment, and test transfers before switching to live keys.
6. The current payout route supports Cameroon XAF MTN/Orange Money accounts. It deliberately requires admin authorization and only pays completed lessons with successful payment records.

### Booking and payout safeguards
- Booking creation derives the hourly price and currency from the approved tutor record; the client cannot choose an amount.
- PostgreSQL rejects overlapping active lessons for the same tutor.
- Payments are only marked paid after a server-side Flutterwave verification confirms reference, status, currency, and amount.
- The 20% / 80% split is calculated server-side and stored against the payment.
- Payouts are initiated only by an authenticated admin and are reserved uniquely per booking to prevent a duplicate payout request.

### Remaining production gates
This is not a declaration that the service is live. Before launch, add a daily payout reconciliation job; test rollback and idempotency under concurrency; complete admin MFA, audit logging, rate limiting, abuse monitoring, tutor KYC/qualification review, safeguarding and guardian-consent flows for minors, privacy/terms/refund policies, and an independent security review. The current payment-return route is a convenience; webhooks remain the durable payment confirmation path.

### Deploy to Vercel
1. Push this project to a private GitHub repository.
2. In Vercel, import the repository and select the Next.js framework preset.
3. Add every variable from `.env.example` to the Vercel project's Environment Variables. Use your real production values in the Vercel dashboard; never commit them.
4. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS domain. Add the same domain to Supabase Auth's Site URL and allowed redirect URLs.
5. Deploy a preview first. Test registration, email confirmation, login, tutor application and approval, test checkout, verified webhook, completed lesson and test payout.
6. Only after Flutterwave approves the business and the sandbox tests pass should you replace test keys with live keys, enable live collections/transfers and redeploy.

### Current release scope
The initial payout flow sends Cameroon XAF earnings to MTN or Orange Money. The database can store tutor rates in XAF, USD, EUR and GBP, but international tutor payout rails and currency conversion are not included yet. Do not promise cross-border payouts until those rails are implemented and tested.
