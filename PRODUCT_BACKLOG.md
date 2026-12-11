# GPAMS product backlog (project board)

Everything we will build or have built. Today's work is in [SPRINT.md](SPRINT.md). Anyone may edit this file.

## The product

**AushadhiLens** (working name): a web app where a hospital or audit reviewer uploads a medicine bill (photo or PDF),
Gemini reads each line, and plain rules flag what is **worth checking**, with the evidence, ranked by money at risk.

- **Users:** hospital and OAG auditors, Health Insurance Board claim reviewers.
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
| B-04 | DDA registered-product list and recall batches, entered by hand | covers the sample bills | Must | Sprint |
| **Read the bill** | | | | |
| B-05 | Upload a photo or PDF | both formats accepted; bad type or size refused | Must | Done |
| B-06 | Extract lines: medicine, strength, form, pack, quantity, unit price, batch, manufacture and expiry date, supplier, bill date, confidence per field | 90% of test lines read correctly | Must | Done |
| B-07 | Match brand names to generic and HIB code | low-confidence matches go to a person | Must | Done |
| B-08 | Show confidence; person confirms or corrects weak fields | rules skip unconfirmed fields | Must | Sprint |
| **Check and rank** | | | | |
| B-09 | Rule: price above reference | planted case flagged | Must | Sprint |
| B-10 | Rule: price suspiciously low (30% below estimate) | planted case flagged | Must | Sprint |
| B-11 | Rule: short shelf life (threshold is a setting, default the contract's clause) | planted case flagged | Must | Sprint |
| B-12 | Rule: missing batch or expiry | planted case flagged | Must | Sprint |
| B-13 | Rule: split purchases under the quotation limit | planted case flagged | Must | Sprint |
| B-14 | Rule: not on DDA list, or batch recalled | planted case flagged | Must | Sprint |
| B-15 | Rank flags: money at risk × strength of evidence | highest first | Must | Sprint |
| **Show and review** | | | | |
| B-16 | Line-item table with flags, evidence, bill crop and money at risk | each flag traceable to its line | Must | Sprint |
| B-17 | One-line reason in Nepali and English | built from the rule's output only | Must | Sprint |
| B-18 | Dashboard of all bills ranked by money at risk, with valid / explained / wrong | marking persists after reload; share of flags marked valid shown as an accuracy figure for the pitch | Must | Sprint |
| B-19 | Insights page: OAG 63rd report health findings, table and one chart | shows real OAG figures | Must | Sprint |
| **Ship** | | | | |
| B-20 | Protect the Gemini key and endpoint: key on the server, rate and size limits | key absent from the browser bundle | Must | Sprint |
| B-21 | Polish, phone camera upload, error states | a stranger can use it without help | Must | Sprint |
| B-22 | Public deploy | public link works on a phone | Must | Sprint |
| B-23 | Demo video (3 minutes), README, submission | submitted | Must | Sprint |
| B-24 | Mock screen: bill vs stock ledger, synthetic data | shown in the demo | Should | Backlog |
| B-25 | Light public "what we paid" page | prices per medicine per hospital | Should | Backlog |
| **After the hackathon** | | | | |
| B-26 | Peer median price across buyers | | Later | Backlog |
| B-27 | Bill vs stock reconciliation for real | | Later | Backlog |
| B-28 | HIB claim anomaly reviewer | | Later | Backlog |
| B-29 | Rules: same item at different prices, over-buying, outside the contract | | Later | Backlog |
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
