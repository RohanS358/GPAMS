# Sprint 1 board: hackathon MVP, 11 to 15 Dec 2026

**Goal:** photo of a bill in, ranked flags with reasons out, on a public link, submitted before the evening of 15 Dec.
Item details and "done when" are in [PRODUCT_BACKLOG.md](PRODUCT_BACKLOG.md).

To take an item, put your name in Owner and move its row to **In progress**. Move it to **Done** with the date.

## In progress

| ID | Task | Owner | Due |
|---|---|---|---|
| B-80 | Attach step documents | Sabin | Tue 15 |
| B-82 | Escalation | Sabin | Tue 15 |
| B-68 | Judge-day min instances (flag added; check on the judging-day deploy) | Sabin | Tue 15 |
| B-21 | Polish, camera, errors (first pass merged; needs the stranger test) | Sabin | Mon 14 |
| B-23 | README done (Rohan, 13 Dec); demo video and submission still to do | Rohan | Tue 15 |

## Blocked

| ID | Task | Owner | Waiting on |
|---|---|---|---|
| B-27 | Bill vs stock reconciliation for real | | real stock ledger or eLMIS export (sample check exists: B-37, B-39) |
| B-28 | HIB claim anomaly reviewer | | claim data; none in the repo |
| B-30 | Real login and roles | | choice of identity provider and who the users are (demo login exists: B-41) |
| B-31 | Citizen reports | | decision on a public intake and its abuse and privacy rules (product rule 4) |
| B-32 | Pilot on one closed fiscal year | | a closed year of real records from a partner |

## To do

| ID | Task | Owner | Due |
|---|---|---|---|

## Done

| ID | Task | Owner | Date |
|---|---|---|---|
| B-78 | Budget check | Sabin | Tue 15 |
| B-79 | Case agent with tools | Sabin | Tue 15 |
| B-81 | Language switch | Sabin | Tue 15 |
| B-70 | Layout fixes (sidebar, buttons, KPIs) | Sabin | Tue 15 |
| B-71 | Desk dashboard layout | Sabin | Tue 15 |
| B-72 | Facility page two columns | Sabin | Tue 15 |
| B-73 | Check a bill: sample run and steps | Sabin | Tue 15 |
| B-74 | Stock-out: how it's decided | Sabin | Tue 15 |
| B-75 | Dashboard summary and charts | Sabin | Tue 15 |
| B-76 | Pipeline strip | Sabin | Tue 15 |
| B-77 | UI check pass | Sabin | Tue 15 |
| B-59 | Records brief: invoice and PAN rules (`invoice_arithmetic`, `supplier_without_pan`), reference note | Claude | Sun 13 |
| B-29 | Peer-price rule covers the rest of B-29 (the other two were B-37 rules) | Claude | Sun 13 |
| B-26 | Peer median price (rule `price_above_peers`, median on /paid, planted case in sample data) | Claude | Sun 13 |
| B-25 | What we paid page (/paid, 75 contract lines vs HIB rate, sample data) | Claude | Sun 13 |
| B-58 | Sidebar nav on inner pages | Rohan | Sun 13 |
| B-69 | 360 px, dark, keyboard, audit pass | Sabin | Tue 15 |
| B-67 | /about: different + built with | Sabin | Tue 15 |
| B-66 | "Who decided" on flags and case file | Sabin | Tue 15 |
| B-65 | National strip on the desk | Sabin | Tue 15 |
| B-64 | Problem section on insights | Sabin | Tue 15 |
| B-63 | Dashboard never empty (sample bills) | Sabin | Tue 15 |
| B-62 | Guest entry, no login wall | Sabin | Tue 15 |
| B-61 | Move-project script (scripts/move-project.sh) | Sabin | Mon 14 |
| B-60 | Move to gdp-event-5skgod + redeploy | Sabin | Mon 14 |
| B-57 | Theme: white and #085946 in shades | Rohan | Sun 13 |
| B-56 | Hero dashboard mock, bigger logo, nav centred top to bottom | Rohan | Sun 13 |
| B-55 | Feature demos in "What it does" | Rohan | Sun 13 |
| B-54 | Motion pass across the app | Rohan | Sun 13 |
| B-53 | Logo in nav, white image holders | Rohan | Sun 13 |
| B-52 | Landing page tidy (table, rounded images, removals) | Rohan | Sun 13 |
| B-51 | Real bills as examples on the landing page | Rohan | Sun 13 |
| B-50 | Remove eyebrows site-wide | Rohan | Sun 13 |
| B-49 | Restyle all pages like the landing page (shared tokens and footer) | Rohan | Sun 13 |
| B-48 | Landing page v2 from the design brief (halftone images, original nav kept) | Rohan | Sun 13 |
| B-47 | Rework public landing page (/ ; light and dark, three fonts) | Rohan | Sun 13 |
| B-46 | Walkthrough slides (docs/walkthrough/) | Sabin | Sat 12 |
| B-45 | Move to gdp-event-yedzi6 + live fixes | Sabin | Sat 12 |
| B-00 | Agent kit, first-run manual, boards | Claude | Fri 11 |
| B-02 | HIB reference table (1,289 medicines) | Sabin | Fri 11 |
| B-03 | Sample bills (18, PDF and PNG, `data/sample-bills/`) | Sabin | Fri 11 |
| B-05 | Upload | Sabin | Fri 11 |
| B-06 | Extract bill lines (54/54 sample lines read correctly) | Sabin | Fri 11 |
| B-07 | Brand to generic matching (54/54 matched, none wrong at high confidence) | Sabin | Fri 11 |
| B-34 | Google Cloud setup guide | Sabin | Fri 11 |
| B-04 | DDA recalls (4 real notices) and registered brands | Sabin | Fri 11 |
| B-08 | Confidence and confirm (rules skip unconfirmed values, tested) | Sabin | Fri 11 |
| B-09 | Rule: price above reference (1.25x HIB rate per unit) | Sabin | Fri 11 |
| B-10 | Rule: price too low (under 0.7x) | Sabin | Fri 11 |
| B-11 | Rule: short shelf life (setting, default 12 months) | Sabin | Fri 11 |
| B-12 | Rule: missing batch or expiry | Sabin | Fri 11 |
| B-13 | Rule: split purchases (Rs 5 lakh limit assumed) | Sabin | Fri 11 |
| B-14 | Rule: unregistered or recalled | Sabin | Fri 11 |
| B-15 | Ranking: money at risk x strength of evidence | Sabin | Fri 11 |
| B-33 | Research PDF in docs/ | Sabin | Fri 11 |
| B-01 | Scaffold Next.js app | Sabin | Fri 11 |
| B-17 | Nepali and English reasons (built from flag evidence) | Sabin | Fri 11 |
| B-16 | Results table: flag cards with reasons, crops, money at risk | Sabin | Fri 11 |
| B-19 | OAG insights page (table and chart of real OAG figures, sourced) | Sabin | Fri 11 |
| B-20 | Protect key and endpoint (server-only, bundle check, rate-limit fix) | Sabin | Fri 11 |
| B-18 | Dashboard and review buttons (marks persist; accuracy figure) | Sabin | Fri 11 |
| B-22 | Public deploy: aushadhilens-539198476639.asia-south1.run.app | Sabin | Fri 11 |
| B-35 | Reference documents in docs/reference/ | Sabin | Sat 12 |
| B-36 | Sample connected records (PoAHS items, 13 fictional facilities, 22 planted cases) | Sabin | Sat 12 |
| B-37 | Rules v2 at the real steps (10 rules + 2 supply signals, each cited) | Sabin | Sat 12 |
| B-41 | Demo role login (signed cookie, 3 roles) | Sabin | Sat 12 |
| B-38 | Payment check (purchase file + ready to recommend payment) | Sabin | Sat 12 |
| B-39 | Stock-out check (stock exists / supply problem / order now) | Sabin | Sat 12 |
| B-40 | Monitoring desk (ranking, facility page, answers and verdicts) | Sabin | Sat 12 |
| B-42 | Story-mode home (Bir, OAG, live bill, desk) | Sabin | Sat 12 |
| B-43 | Case file agent (draft checked in code, monitor approves) | Sabin | Sat 12 |
| B-44 | Uploaded bills join a facility | Sabin | Sat 12 |

## Log

One line per change of plan: date, who, what and why.

- 13 Dec, Rohan: B-48 replaces the B-47 landing page; FAQ dropped (not in the brief); social links left out (no accounts exist); logos replaced by source names set as type (no logos or customers).
- 13 Dec, Rohan: B-51 uses four publicly circulated real bills as the landing page pictures, with patient names, contact numbers and staff names covered before they were committed (originals are not in the repo). The hero card note is a reading, not rule output; asked: who may publish these. Unused sample halftones and scripts/make_halftone.py removed.
- 12 Dec, Sabin: B-37 limits now Rs 10 lakh direct / Rs 50 lakh quotation (handbook Ch.1 §11); stock-out rule fires only above the emergency order point, so a real shortage is not flagged.
- 12 Dec, Sabin: pivot to a monitoring desk, grounded in docs/reference/ (plan approved by Yaman). Limits now Rs 10 lakh direct / Rs 50 lakh quotation per DoHS handbook 2079 Ch.1 §11; ±15% award band per PoAHS BDS ITB 40.1; Civil Service Hospital CIAA case dropped (not found). B-24 folded into B-38.
- 11 Dec, Sabin: B-22 live on Cloud Run (asia-south1) as aushadhilens-run (Vertex AI User + Datastore User only), max 2 instances, no API key. Redeploy command in docs/setup-google-cloud.md.
- 11 Dec, Sabin: Firestore database is ID "default" in asia-south1; set FIRESTORE_DATABASE=default (also on Cloud Run, B-22).
- 11 Dec, Sabin: B-20 found the rate limit read the caller-supplied x-forwarded-for entry; now the last (Cloud Run's). B-22: deploy with --max-instances 2, no GEMINI_API_KEY.
- 11 Dec, Sabin: B-17 Nepali wording is mine; a native speaker should read lib/reasons.ts once.
- 11 Dec, Sabin: stopping here so teammates can take B-16 onwards. Removed stale To do rows for B-01 to B-03 (done; left behind by merge conflicts).
- 11 Dec, Sabin: B-04 recall batches are real (news reports of DDA notices, linked per entry); the registered-brand list is hand-made for the sample bills and not checked in DAMS. The recall is planted on S12 line 1 (dates fit), not S01.
- 11 Dec, Sabin: Gemini now runs through Vertex AI on gdp-event-db2bid, signed in as the account (gcloud locally, service account on Cloud Run), so no key is needed and calls bill to the daily $5 credit. Credit ends 15 Dec: add a card if the link must outlive judging. Org policy blocks Vertex for the AI Studio key.
- 11 Dec, Sabin: one Gemini call per bill; HIB matching moved into code (`lib/hib.ts`, check in `scripts/check_matching.ts`). The AI Studio key stays on the free tier (about 20 calls a day per model) even with billing linked; the plan is Vertex AI on project gdp-event-db2bid, paid by the $5 daily event credit until 15 Dec.
- 11 Dec, Sabin: B-05 to B-07 built on one branch (one flow). B-05 has a basic per-IP limit (10 bills per 10 minutes); B-20 still owns the rest of key and endpoint protection.
- 11 Dec, Sabin: B-03 plants every rule except the recall: B-04 adds a real recalled batch to S01 line 7 and reruns `scripts/make_sample_bills.py`. Split purchases assume a Rs 5 lakh quotation limit until the real one is known.
- 11 Dec, Sabin: B-02 took the whole HIB list (1,289 medicines): the parser handles it all, and B-07 matches better against the full list. hib.gov.np link is 404; we use the Wayback copy, hash pinned in the script.
- 11 Dec, Sabin: stack changed to Next.js + Firestore on Cloud Run (DevFest credits, no card). AI Studio Build put the Gemini key in the browser, against B-20.
- 11 Dec, Sabin: B-18 now also shows the share of flags marked valid (accuracy figure for the pitch, per the research doc).
- 11 Dec, Claude: sprint created from the research document. Day 1 (10 Dec) work had not started, so it moved to today.
- 15 Dec, Sabin: B-62 to B-69 live on gdp-event-5skgod (revision 00003, from PR #35's branch). Checked live: every link 200 for all roles, a mark on a sample bill saves and clears, unknown bill 404, Gemini case draft for H2 in 27 s (left as a draft). .gcloudignore now uploads data/sample-bills/bills.json only.
- 15 Dec, Sabin: B-62 to B-69 judge-ready pass (plan approved 15 Dec). One-click entry with the monitor first; dashboard always shows the 18 sample bills; problem cards on /insights (CIAA Civil Service case left out, unverified); national strip; "who decided" on every flag; /about with differences and Built with. Checked locally: all links 200 for every role, 360 px light and dark, check scripts pass. The logo image reads "AausadiLens" (Rohan's asset).
- 14 Dec, Sabin: B-61 credits on 5skgod run out by the morning of 15 Dec. Next move: claim a project, `gcloud auth login`, `scripts/move-project.sh <id>`, then update the URL in the docs. Checked by re-running it on 5skgod (revision 00002, all pass).
- 14 Dec, Sabin: B-60 live on gdp-event-5skgod (aushadhilens-906077521245.asia-south1.run.app) with main at 5497dc2. Checked live: all pages 200, sign-in cookie and desk, Gemini reads S01 (24 s). New Firestore starts empty; new SESSION_SECRET.
- 12 Dec, Sabin: live on gdp-event-yedzi6 (aushadhilens-781054460856.asia-south1.run.app). Checked live: all pages, secure sign-in cookie, guards 403, Gemini reads S01 (20-52 s) with both flags, story plays live, Gemini case drafts pass the code check, stock-out log, officer answer, payment check; test data removed.
