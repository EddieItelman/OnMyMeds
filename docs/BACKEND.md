# Backend (milestone 2)

Supabase project in the EU (Frankfurt) for accounts, cloud backup and support-person SMS.
Written and unit-tested; **not deployed yet** (needs the accounts below).

## What's here

| Path | What it does |
| --- | --- |
| `supabase/migrations/20261221000000_init.sql` | Tables (profiles, meds, dose_events, supporters, alerts_sent), row level security so each patient sees only their own rows, 120-day pruning |
| `supabase/functions/check-missed` | Every 5 min: finds unticked doses past the grace time and texts the support person once per dose per day |
| `supabase/functions/delete-account` | In-app account deletion (Apple 5.1.1(v)); deletes everything via cascade |
| `supabase/functions/_shared/overdue.ts` | Pure logic: overdue detection, SMS text (EN/HE), Israeli phone numbers. Tested in `overdue.test.ts` |
| `supabase/functions/_shared/sms.ts` | SMS provider switch: Twilio, or dry run (logs only) |

## Privacy choices built in

- The support person gets only the names and times of late doses, never the full medicine list.
- Alerts need `patient_consent_at` set (the patient's explicit agreement in the app) as well as `alerts_on`.
- Every SMS ends with an opt-out line. TODO: handle STOP replies (Twilio Advanced Opt-Out or a webhook).
- History kept 120 days; account deletion removes everything.

## Deploy steps (once the Supabase account exists)

1. Create a project in region **eu-central-1 (Frankfurt)**. Enable Phone sign-in (Auth > Providers > Phone) with the SMS provider.
2. `npx supabase link --project-ref <ref>` then `npx supabase db push`.
3. Secrets: `npx supabase secrets set CRON_SECRET=<random> SMS_PROVIDER=dryrun` (switch to `twilio` plus
   `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` when ready).
4. `npx supabase functions deploy check-missed --no-verify-jwt` and `npx supabase functions deploy delete-account`.
5. Enable `pg_cron` and `pg_net`, then run the two `cron.schedule` statements at the end of the migration.

## Still to do in the app (next step of M2)

- Phone-number sign-in screen (one-time SMS code), optional: the app keeps working signed out.
- Sync: push meds, ticks and supporter settings to the tables above; pull on a new phone.
- Consent screen before turning on support-person alerts; "Delete my account" in Support.
