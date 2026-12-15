# Zara GCE Academy — release checklist

## Supabase
- [ ] Create production Supabase project and store URL/public key in hosting environment.
- [ ] Keep service-role key server-only; rotate it if ever exposed.
- [ ] Run migrations 001 and 002 in order.
- [ ] Create first founder account, verify its email, then promote it to admin in SQL Editor.
- [ ] Set Auth Site URL, redirect allow-list, email templates and rate limits.
- [ ] Test signup, email verification, login, signout, student role protection and admin-only pages.
- [ ] Test RLS using separate student, tutor and administrator accounts.

## Payments and payouts
- [ ] Complete Flutterwave business KYC and activate the merchant account.
- [ ] Enable XAF collections for MTN/Orange Money and Transfers via API.
- [ ] Configure `/api/webhooks/flutterwave` and a strong webhook secret; enable retries.
- [ ] Test exact amount/currency/reference verification and duplicate webhook delivery.
- [ ] Test failed checkout, cancelled checkout, delayed mobile-money payment and failed transfer.
- [ ] Verify tutor payout destination independently before the first live transfer.
- [ ] Reconcile transfer statuses and account balance daily; implement an operational dispute/refund process.
- [ ] Do not use live keys until all sandbox tests pass.

## Security and safeguarding
- [ ] Enforce admin MFA and add an immutable admin audit log.
- [ ] Add rate limiting and bot/abuse protection to signup, application and payment endpoints.
- [ ] Run dependency vulnerability scanning and an independent penetration/security review.
- [ ] Add guardian consent, child-safety, tutor background/qualification checks and incident reporting for minors.
- [ ] Publish Terms, Privacy, Refund/Cancellation and Tutor Payout policies.
- [ ] Add backups, monitoring, alerting, error tracking and incident response.

## Hosting
- [ ] Import repository into Vercel (or another supported Next.js host).
- [ ] Configure all environment variables in hosting dashboard, not in Git.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the production HTTPS domain.
- [ ] Add production domain to Supabase Auth redirect allow-list and Flutterwave webhook settings.
- [ ] Deploy preview and complete end-to-end acceptance tests before production.
- [ ] Confirm live payment and payout permissions with Flutterwave before enabling live keys.
