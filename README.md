# On My Meds

Medication-adherence app for patients after a coronary stent (PCI). Expo (React Native) + TypeScript;
one codebase for iPhone, Android and web.

Status: **Milestone 1** — the patient app works on its own, with data saved on the phone and real
local reminders. Accounts and support-person texts come in milestone 2.

## Try it on your phone (no build needed)

1. Install **Expo Go** from the App Store or Google Play.
2. On a computer with Node 20+: `npm install`, then `npx expo start`.
3. Scan the QR code with the phone camera (iPhone) or the Expo Go app (Android).

Web preview: `npx expo start --web`.

## What's in it

- First-run setup: pick post-PCI medicines (DAPT, beta blocker, ACE/ARB, statin), dose and time chips,
  health fund, hospital, optional support person, notification permission.
- Today: checklist grouped by time; statuses (due / not ticked / missed) using the critical vs other grace times.
- Reminders: one notification per dose time, plus a follow-up 30 min later listing what is still unticked.
  Planned a few days ahead (iOS allows 64 pending), re-planned whenever the app opens or anything changes.
  Ticking a dose cancels its follow-up.
- Why missed: forgot (take now / snooze 30 min), no pills (pharmacies, health fund call centre,
  hospital fallback for critical drugs, snooze 1 h), side effects, other.
- My meds (edit, add, remove, critical flag), Support (support person settings, your details), Get meds.

## Code layout

- `src/domain/` — pure logic, no React or device APIs: catalog, model (statuses, history), schedule (reminder plan).
- `src/device.ts` — storage (AsyncStorage), notifications, phone calls.
- `src/ui/` — screens. `App.tsx` — state, tabs, header.

## Building for the stores

`eas.json` is set up for EAS Build (`npx eas-cli@latest build --profile preview`). Needs an Expo account,
and Apple / Google developer accounts for store builds. Bundle id placeholder: `com.onmymeds.app`.

## Known gaps (tracked in the plan)

- Pharmacies are placeholders; HMO numbers unverified.
- English only; Hebrew/RTL in milestone 3.
- iOS may not dial `*` short codes from a link; the number is shown to dial by hand.
