# GPAMS product backlog (project board)

Everything we will build or have built. Today's work is in [SPRINT.md](SPRINT.md). Anyone may edit this file.

## The product

**AushadhiLens** (working name): a medicine purchase monitoring desk. It lines up each purchase's records (plan,
contract, order, invoice, inspection, store entry, payment, stock), runs rules in code at the real buying steps, and
gives officers a ranked queue of what is **worth checking**, with the evidence. Gemini reads paper bills and drafts
explanation requests; it never decides a flag.

- **Users:** hospital and palika procurement officers (before recommending payment), pharmacy heads (stock-out
  claims), and MoHP / department monitors (ranked queue). Auditors read the same evidence.
- **How the process really works:** [docs/reference/](docs/reference/README.md) (DoHS handbook 2079, PPA 2063, MoHP
  guideline 2081, pharmacy directive 2078, a real PoAHS tender, the Bir Hospital report). Every rule cites one.
- **Deadline:** DevFest 2026, **Tue 15 Dec 2026, 11:59 PM Nepal time**.
- **Judged on:** problem 30%, solution 40%, uniqueness 30%.
- **Source:** ["Medicine procurement fraud: research and Gemini solution for DevFest 2026"](docs/medicine-procurement-research-2026-12-10.pdf) (Yaman, 10 Dec 2026).
- **Stack:** Next.js (TypeScript, one app for UI and server routes), Gemini API (Flash, JSON schema output) called only
  from the server, Firestore for bills and review marks, reference tables as JSON in the repo, one Cloud Run service
  paid by the DevFest Google Cloud credits (budget alert, min instances 0).

## Rules the product must never break

1. Rules in code decide flags. Gemini only reads, matches names and explains.
2. A flag says "worth checking", never "fraud", and shows the rule, the reference price and the bill line.
3. Rules never run on a field read with low confidence until a person confirms it.
4. Hackathon uses public or sample data only. No patient data: strip any that appears.

## Items

Priority: **Must** (needed for 15 Dec) · **Should** · **Later** (after the hackathon).
Status: `Backlog` · `Sprint` · `Done` · `Dropped`.

| ID | Item | Done when | Pri | Status |
|---|---|---|---|---|
| **Setup** | | | | |
| B-00 | Agent kit (rohan-style), first-run manual, these two boards | files in the repo | Must | Done |
| B-33 | Research document in `docs/` | PDF committed and linked from this board | Must | Done |
| B-34 | Guide: run the app on your own event credit (Vertex AI, gcloud login) | `docs/setup-google-cloud.md` | Should | Done |
| B-01 | Scaffold the Next.js app | runs locally | Must | Done |
| **Data** | | | | |
| B-02 | Reference table: HIB 2081 rates (all 1,289 listed medicines, more than the 100 to 150 planned) | JSON in the repo, spot-checked against the HIB PDF | Must | Done |
| B-03 | 15 to 20 sample bills with planted problems (3x price, 6 months shelf life, no batch, split buys) | bills plus a list of expected flags | Must | Done |
| B-04 | DDA registered-product list and recall batches, entered by hand | covers the sample bills | Must | Done |
| **Read the bill** | | | | |
| B-05 | Upload a photo or PDF | both formats accepted; bad type or size refused | Must | Done |
| B-06 | Extract lines: medicine, strength, form, pack, quantity, unit price, batch, manufacture and expiry date, supplier, bill date, confidence per field | 90% of test lines read correctly | Must | Done |
| B-07 | Match brand names to generic and HIB code | low-confidence matches go to a person | Must | Done |
| B-08 | Show confidence; person confirms or corrects weak fields | rules skip unconfirmed fields | Must | Done |
| **Check and rank** | | | | |
| B-09 | Rule: price above reference | planted case flagged | Must | Done |
| B-10 | Rule: price suspiciously low (30% below estimate) | planted case flagged | Must | Done |
| B-11 | Rule: short shelf life (threshold is a setting, default the contract's clause) | planted case flagged | Must | Done |
| B-12 | Rule: missing batch or expiry | planted case flagged | Must | Done |
| B-13 | Rule: split purchases under the quotation limit (limits revised in B-37 to the handbook's Rs 10 lakh direct / Rs 50 lakh quotation) | planted case flagged | Must | Done |
| B-14 | Rule: not on DDA list, or batch recalled | planted case flagged | Must | Done |
| B-15 | Rank flags: money at risk × strength of evidence | highest first | Must | Done |
| **Show and review** | | | | |
| B-16 | Line-item table with flags, evidence, bill crop and money at risk | each flag traceable to its line | Must | Done |
| B-17 | One-line reason in Nepali and English | built from the rule's output only | Must | Done |
| B-18 | Dashboard of all bills ranked by money at risk, with valid / explained / wrong | marking persists after reload; share of flags marked valid shown as an accuracy figure for the pitch | Must | Done |
| B-19 | Insights page: OAG 63rd report health findings, table and one chart | shows real OAG figures | Must | Done |
| **Ship** | | | | |
| B-20 | Protect the Gemini key and endpoint: key on the server, rate and size limits | key absent from the browser bundle | Must | Done |
| B-21 | Polish, phone camera upload, error states | a stranger can use it without help | Must | In progress |
| B-22 | Public deploy | public link works on a phone | Must | Done |
| B-23 | Demo video (3 minutes), README, submission | submitted | Must | In progress |
| B-24 | Mock screen: bill vs stock ledger, synthetic data | folded into B-38 payment check | Should | Dropped |
| B-25 | Light public "what we paid" page | prices per medicine per hospital | Should | Done |
| **Monitoring desk (plan of 12 Dec, grounded in docs/reference)** | | | | |
| B-35 | Reference documents in `docs/reference/` and the second research report | committed and linked from this board | Must | Done |
| B-36 | Sample connected records (plan, contract from the real PoAHS item list, order, invoice, inspection, store entry, payment, stock, stock-out and emergency files), all labelled sample | every record carries `sample: true`; planted cases listed | Must | Done |
| B-37 | Rules v2 at the real steps, each citing its source (store entry, inspection, award band, late delivery, shelf life, split or repeat direct, emergency basis, stock-out while in stock, MRP, outside plan; supply-risk signals kept apart) | check script finds every planted case and no extras | Must | Done |
| B-38 | Payment check: one purchase file in process order with "ready to recommend payment?" | ghost-delivery case shows the gap with its citation | Must | Done |
| B-39 | Stock-out check: stock exists vs real shortage (supply problem or order now) | all three answers on seeded items | Must | Done |
| B-40 | Monitoring desk: facilities ranked by risk this week, drill-down, answer and verdict | ranking and drill-down work; marks persist | Must | Done |
| B-41 | Demo role login (procurement officer, pharmacy head, ministry monitor) | each role sees only its screens; wrong role gets 403 | Must | Done |
| B-42 | Story-mode home: Bir Hospital report and OAG figures, a live bill, then the desk | plays end to end with sources shown | Must | Done |
| B-43 | Case file agent: drafts an explanation request (en/ne) from the evidence; officer approves | draft cites only evidence numbers; approval persists | Should | Done |
| B-44 | Uploaded paper bills join a facility's purchases | a saved bill's flags show on the desk | Should | Done |
| B-45 | Move to Cloud project gdp-event-yedzi6 (old project's billing off); fix story read timeout and case-draft document numbering found live | live app serves all pages, live read and case draft pass | Must | Done |
| B-46 | Walkthrough slides: one sample purchase (PO-P4-033) end to end, with real screenshots and speaker notes, in docs/walkthrough/ | opens from disk, 14 slides, no broken images | Should | Done |
| B-47 | Rework the public landing page: header, hero with one action, sources strip, without/with, features, how it works, proof, who can use it, FAQ, final action, footer; light and dark, three fonts | stranger can say what it is in 5 seconds; one primary action; 360 px, light and dark, keyboard and reduced motion checked | Must | Done |
| B-48 | Landing page v2 from the design brief: header (original nav), hero with halftone bill and live flag, comparison, sources grid, three feature rows, try-it, from-the-reports, closing, footer; teal only in halftone images | stranger can say what it is in 5 seconds; one primary action; 360 px and 1440 px, light and dark, keyboard checked | Must | Done |
| B-49 | Restyle every other page like the landing page: paper ground, ink buttons and links, inset cards, big tight headings, shared footer with theme and font controls | all pages match the landing look in light and dark, no behaviour changed | Must | Done |
| B-50 | Remove eyebrows (small uppercase labels and breadcrumbs above headings) across the site | none left | Must | Done |
| B-51 | Landing page pictures are four real bills (patient details covered), replacing the sample bills | no patient identifiers visible; no separate section | Should | Done |
| B-52 | Landing page tidy: comparison as a table, rounded image holders; remove hero trust line, comparison note and the Try a bill section (and the unused story component) | none of those left | Should | Done |
| B-53 | Logo in the nav (replaces the Home link); landing nav shows only the logo and Sign in; image holders bright white | logo on every page, white in dark mode | Should | Done |
| B-54 | Motion pass: page entrance, hero stagger and flag card landing, scroll reveals, press and hover feedback, chart bars growing, theme crossfade; reduced motion respected | no motion on keyboard actions; transform and opacity only | Should | Done |
| B-55 | "What it does" shows each feature as a looping animation (scan with confidence tags, rule steps to a flag, ranked facilities) instead of bill photos | still and complete under reduced motion | Should | Done |
| B-56 | Hero shows a dashboard mock (Check, Verify, Warn, Automate on desktop, plus a phone card) instead of a bill photo; bigger logo, nav contents centred top to bottom | figures match sample bill S01 | Should | Done |
| B-57 | Theme is white and #085946 in shades, light and dark, across every page, the logo and the bill prints | text pairs at least 4.5:1 | Must | Done |
| B-58 | Inner-page nav becomes a sidebar (logo, links, who is signed in); top bar on phones; landing unchanged; the footer shows on the landing page only | active page filled, keyboard focus visible | Should | Done |
| B-59 | Records brief: invoice arithmetic and supplier PAN rules; reference note on what is and is not in scope | planted cases found, note in docs/reference | Should | Done |
| B-60 | Move to Cloud project gdp-event-5skgod (yedzi6 no longer usable) and redeploy current main | live app serves all pages, sign-in works, live read passes | Must | Done |
| B-61 | One-command move to a new Cloud project (scripts/move-project.sh): APIs, Firestore, least-privilege service account, deploy, live check | re-run on gdp-event-5skgod sets nothing new, redeploys, pages and sign-in pass | Should | Done |
| B-62 | Guest entry: /login is "Try the desk, no account needed", ministry monitor first as "Start here"; signed-out desk shows the picker inline | a judge reaches the national desk in one click, typing nothing | Must | Done |
| B-63 | Dashboard never empty: the 18 sample bills (labelled Sample) under saved bills; empty-state link goes to /check | dashboard shows sample bills on an empty Firestore; marks work on them | Must | Done |
| B-64 | Problem section on /insights: Bir Hospital, late and thin audits, who buys, each figure with its source | every figure cites a source in docs/; the unverified one is labelled | Must | Done |
| B-65 | National strip on the monitor's desk: facilities by tier, open flags, money at risk, supply signals | figures match the ranking table | Must | Done |
| B-66 | "Who decided" on every flag and the case file: rule in code decides, Gemini reads and explains; drafting progress hint | shown on desk, purchase file and case file | Must | Done |
| B-67 | /about: what makes this different (each linked to the screen that shows it) and Built with (only what we use) | every link resolves; nothing listed we don't use | Must | Done |
| B-68 | Judge-day speed: optional min instances in scripts/move-project.sh | first load without a cold start when set | Should | In progress |
| B-69 | Desk, dashboard, insights and about at 360 px, dark mode and keyboard; audit and security pass on changed routes | audit findings fixed or listed | Must | Done |
| B-70 | Layout fixes: sidebar on facility and purchase pages, role buttons on one line, KPI tiles in ink with money in lakh/crore, flag date and verdicts on one row | buttons share a baseline; no KPI wraps at 1024 px | Must | Done |
| B-71 | Desk as a dashboard: ranking with money bars, nothing-open folded, right rail with needs-you-first, supply signals and stock-out check | no empty half-screen at 1440 px | Must | Done |
| B-72 | Facility page: KPI row; flags left, case file and purchases right on wide screens | same data, no empty half-screen | Should | Done |
| B-73 | Check a bill: try sample bill S01 (Gemini's saved reading, no new AI call) and what happens to your bill | sample run shows both planted flags with crops; real upload unchanged | Must | Done |
| B-74 | Stock-out page: how the answer is decided beside the form | the three outcomes match lib/stockout.ts | Should | Done |
| B-75 | Dashboard summarises: period, money at risk by rule and by supplier, one row per bill that opens to its flags | under 1,600 px tall at 1440; marks still save (1,713 px with 12 flagged sample bills) | Must | Done |
| B-76 | Where AushadhiLens sits: the buying steps with owner, system and our check, on /about and the desk | every step cites docs/reference | Must | Done |
| B-77 | UI check pass: 1440, 1024 and 390 px, light and dark, keyboard, links, audit | findings fixed or listed | Must | Done |
| B-78 | Budget check: sample budget head per facility (LMBIS/SuTRA); rule over_budget flags the order that takes the year past it, and later ones | planted cases found, no extras; pipeline step 1 is a real check | Must | Done |
| B-79 | Case agent with function calling: Gemini calls get_open_flags, get_purchase_file, get_documents_on_file, then submit_draft; its steps shown; same number and word check; code letter as fallback | live run passes the check; steps shown on the case | Must | Done |
| B-80 | Facilities attach a step's record (inspection, store entry) on the purchase file: Gemini reads it, code checks it is this purchase's, the rules run again; sample records unchanged; sample documents to try; remove to reset | store entry before payment clears the planted flag, after keeps it; wrong document refused | Must | In progress (filing and remove need a live check after deploy) |
| B-81 | Language switch: English, नेपाली or both, for flags, reasons, case letters and stock-out answers | each mode hides only the other language | Should | Done |
| B-82 | Escalation: after approval and a flag marked valid, the monitor records the case going on to DoHS, the provincial health ministry or OAG (record only) | refused before approval or without a valid flag | Could | In progress (needs a live check after deploy) |
| **After the hackathon** | | | | |
| B-26 | Peer median price across buyers | rule `price_above_peers` finds the planted case; /paid shows the median | Later | Done |
| B-27 | Bill vs stock reconciliation for real | | Later | Backlog |
| B-28 | HIB claim anomaly reviewer | | Later | Backlog |
| B-29 | Rules: same item at different prices, over-buying, outside the contract | same item at different prices = `price_above_peers`; over-buying = `qty_beyond_award_band` (B-37); outside the contract = `outside_annual_plan` (B-37) | Later | Done |
| B-30 | Login and roles | | Later | Backlog |
| B-31 | Citizen reports ("not available", "asked to pay") | | Later | Backlog |
| B-32 | Pilot on one closed fiscal year: recall, precision of top 50, hours saved | | Later | Backlog |

Not in scope for 15 Dec: live hospital data, login, real stock reconciliation, HIB claim analysis, government integration.

## Data sources

HIB benefit package 2081 (reference price) · DDA MRP lists (price ceiling), registration search (DAMS) and recall
notices · National Essential Medicines List · OAG 63rd annual report · municipal tender documents (shelf-life clauses).

## Open questions

- [ ] Flags should be seen only by reviewers, but login is out of scope and the link is public. Sample data only, or add a simple gate?
- [ ] Can the ministry contact share 5 to 10 anonymised real bills?
- [ ] Which price do auditors treat as fair: HIB rate, MRP or tender estimate?
- [ ] Is there a national minimum shelf life at delivery?
- [ ] Who would own the tool after a pilot?
- [ ] Current rupee thresholds for direct purchase, quotation and tender (needed for B-13).
