# ADR-001: Run on Vercel + Firebase, with replaceable Gemini keys

**Status:** Accepted · **Date:** 2026-12-15 · **Deciders:** Rohan

## Context
The app was built for Cloud Run: ambient Google credentials for Firestore and Vertex, demo role picker for login,
two routes (`/api/read-bill`, `/api/reviews`) and `/dashboard` open to anyone. None of that works or is safe on Vercel.

## Decision
| Concern | Choice |
|---|---|
| Hosting | Vercel (Next.js 16, serverless functions) |
| Data | Firestore via `FIREBASE_SERVICE_ACCOUNT` (server only; rules deny browsers) |
| Login | Firebase Auth email/password, checked server-side through the REST API; role from Firestore `users/{uid}`; same signed cookie as before |
| AI | Gemini AI Studio only. `GEMINI_API_KEYS` (comma list) tried in order, then models in order. Replace a key = edit the env var in Vercel, redeploy |
| Open routes | `read-bill`, `reviews`, `/dashboard` now need a signed-in role |
| Demo login | Off. `DEMO_LOGIN=1` turns the role picker back on for demos |

Dropped: Vertex path (needs Google ambient credentials, not available on Vercel).

## Env vars (Vercel → Settings → Environment Variables)
`GEMINI_API_KEYS`, `GEMINI_MODELS` (optional), `FIREBASE_SERVICE_ACCOUNT` (whole JSON key), `FIREBASE_WEB_API_KEY`
(Firebase → Project settings → Web API key), `SESSION_SECRET` (32+ random chars), `DEMO_LOGIN` (optional).

## One-time setup
1. Firebase: create project, Firestore (default DB), Authentication → enable Email/Password.
2. Add users in Authentication; for each, create Firestore doc `users/<uid>` = `{ role: "procurement_officer" | "pharmacy_head" | "ministry_monitor" }`.
3. Project settings → Service accounts → generate key → paste JSON into `FIREBASE_SERVICE_ACCOUNT`.
4. Import repo in Vercel, set the env vars, deploy.

## Consequences
- Easier: one platform to deploy, keys rotate with no code change, a leaked key is replaced in a minute.
- Harder: the rate limiter is an in-memory map per serverless instance (a brake, not a wall). Move it to Firestore or Vercel Firewall if abused.
- Known gap: one role/facility per user is fixed by role (H1). Per-user facility needs `users/{uid}.facilityId` and a session change.
