# ADR-001: Vercel + Firebase, replaceable Gemini keys, and the community feature set

**Status:** Accepted · **Date:** 2026-12-15

## Decision
| Concern | Choice |
|---|---|
| Hosting | Vercel (Next.js 16, Cache Components). Two crons in `vercel.json`: daily reference refresh, weekly digest |
| Data | Firestore via `FIREBASE_SERVICE_ACCOUNT`. With no Firebase set, a local JSON file (`.data/`, or `/tmp` on Vercel) so demos run with zero setup |
| Login | Demo role picker (default on; `DEMO_LOGIN=0` turns it off) and Firebase Auth email/password; profile in `users/<uid>` = `{role, facilityId}`; signed cookie |
| Gemini keys | Dashboard → Admin → AI keys (encrypted in Firestore, tried in order), env `GEMINI_API_KEYS` as fallback. No redeploy to change |
| Records | Dashboard → Data → Import records (CSV/JSON, dry run, merge or replace). Desk reads imported records; sample data only until then |
| Reference data | HIB rates, DDA registered brands, DDA recalls, government free-medicine list: upload or refresh daily from an https address |

## Env vars
`FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_WEB_API_KEY`, `SESSION_SECRET` (32+ chars, also encrypts stored keys), `CRON_SECRET`,
`ALERT_WEBHOOK_URL` (receives `{to, text}` for recall alerts and the digest; any SMS/email bridge), `NEXT_PUBLIC_SITE_URL`,
`GEMINI_API_KEYS` (optional), `DEMO_LOGIN` (optional).

## The 30 features
Done: 1 import · 2 stock import (CSV `stock`) · 3 e-GP awards (CSV `contract_items`) · 4/5 reference refresh · 6 price check · 7 offline queue + PWA ·
8 Nepali toggle · 9 Nepali voice · 10 lookup (+ barcode where the browser can read it) · 11 other strengths and forms · 12 stock finder · 13 anonymous reports ·
14 free-medicine list · 15 shortage board · 16 recall alerts · 17 My bills (on-device) · 18 district risk grid · 19 supplier scorecard · 20 price trends ·
21 case tracker · 22 transparency · 23 repeat direct buying · 24 peer price index · 25 audit log · 26 facility users · 27 weekly digest · 28 case pack (print to PDF) ·
29 read-only API keys · 30 data-quality score.

Limits worth knowing: translation covers the navigation and the public pages, not every staff screen. Alerts and the digest need a webhook to actually reach a phone.
Brand-to-generic matching is not built, so “alternatives” are other strengths and forms of the same medicine. The case pack lists documents to ask for but does not store attachments.
The rate limiter is per serverless instance; add Vercel Firewall rate limiting for abuse. Rules run over the newest 500 bills. A records table is capped near 900 KB (one Firestore document).
