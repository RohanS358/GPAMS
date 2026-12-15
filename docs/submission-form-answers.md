# Agent of Change: Buildathon, project submission answers (AushadhiLens)

Paste each answer into the matching field. Items in [square brackets] are things only the team can supply.

## Email, Organization, Representative, Category

- **Email:** [the address you want the copy of responses sent to]
- **Organization:** [your team, school or company name]
- **Full Name of Team Representative:** [full name]
- **Email Address of the Representative:** [email]
- **Which category are you?** Developer (the application is hand-coded in TypeScript with an AI coding assistant, not assembled in a no-code tool). Check the handbook's definition of "Builder" before choosing.
- **AI Studio Project Link or Deployed App Link:** https://gpams.vercel.app
  (Source code: https://github.com/RohanS358/GPAMS, branch `main`. A plain-language tour with working links is at https://gpams.vercel.app/about.)

## Description of the Problem Statement

Public medicine purchasing in Nepal is audited after the money has been spent, so losses are found when nothing can be recovered. The Auditor General's 63rd report (FY 2081/82), as reported by Kantipur and Onlinekhabar in May 2026, found medicines worth about Rs 9.07 crore expired unused in five public health bodies, led by the Department of Health Services (Rs 4.72 crore) and Bir Hospital (Rs 1.44 crore). The same report records vaccines wasted because demand was not forecast, with BCG wastage at 82 percent. Each loss was counted in an annual audit, long after the purchase decision that caused it.

The structural cause is that the evidence for a single purchase is scattered. Under the DoHS Procurement Handbook 2079, the annual plan and contract sit with the procurement unit, orders and store entries in PAMS, stock levels in eLMIS and payment with the accounts unit, and no step is checked against the others. A reviewer holding a supplier's bill therefore cannot see whether the goods arrived, were inspected and entered the store before payment. Nor can the reviewer tell that Rs 3 for a tablet the Health Insurance Board lists at Rs 1 is abnormal, because the 1,289-item HIB 2081 reference list is a separate PDF. The reference values needed to judge a bill, such as HIB rates and DDA recall notices, are public but unusable at the speed at which bills arrive.

The failure is not only overpayment. In December 2026 the Kathmandu Post reported patients queueing at Bir Hospital for medicines the pharmacy could not supply, with stalled tenders and long-unpaid suppliers among the causes cited. A shortage can be a symptom of a blocked procurement chain rather than of misconduct, and a tool that only hunts for fraud would blame the wrong people and discourage honest officials further.

Patients and families sit at the end of this chain. They pay the overcharge and receive the near-expiry strip, yet have no way to check a price, a recall notice or a free-medicine entitlement at the counter, in Nepali, on a phone.

This matters because a rupee lost on a bad purchase is a medicine a patient does not receive. The rules already exist in the Public Procurement Act 2063, the 2079 handbook, the 2081 Ministry of Health procurement guidance and the 2078 pharmacy service directive. What is missing is an inexpensive, explainable way to apply them to every bill and every purchase while the stock is still in the store, with a named person accountable for each decision.

## Description of the Solution

AushadhiLens is a bilingual (English and Nepali) web application, live at https://gpams.vercel.app, that serves three groups from one interface: citizens, bill reviewers and officers, and ministry monitors. Its design rule is that Gemini reads and drafts, while plain, testable code decides every flag and a named person makes every judgement.

Reading a bill. A user photographs or uploads a supplier bill (JPEG, PNG, WebP, HEIC or PDF, up to 10 MB). A server-side Gemini call with a JSON schema extracts, for every line, the printed name, generic name, strength, form, pack, quantity, unit price, batch and manufacture and expiry dates, together with the supplier, buyer, bill number and date, each with a confidence. Product names are matched to the 1,289-medicine HIB 2081 list by trigram similarity and a strength-and-form check in code. A field read with low confidence is shown beside a crop of the bill line, and no rule runs on it until a person confirms or corrects it. Identical uploads share one model call, concurrent calls are capped, and the API keys are stored encrypted, replaceable from a settings page, and never sent to the browser.

Deciding flags. Nineteen rules and two supply signals, written in TypeScript with each source cited, decide every flag. On a bill they check price above the HIB 2081 rate (1.25 times) and suspiciously below it (0.7 times), short shelf life, missing batch or expiry, purchases split to stay under the direct-purchase limit, brands absent from the DDA registered list, and batches named in DDA recall notices. On the joined purchase records they check payment without a store-entry report, store entry without inspection, quantity beyond the 15 percent award band, late delivery, less than three-quarters of shelf life on delivery, emergency buying without the required basis, stock-outs while stock exists, a price above the maximum retail price or above what peer facilities pay, purchases outside the annual plan, invoice arithmetic and a missing supplier PAN. Overdue supplier payments and stalled tenders are reported separately as supply risk, because they call for help, not scrutiny. Every flag carries the numbers it was decided on, and its reason, built from those numbers alone, is written in English and Nepali. The wording is "worth checking", never an accusation, and a code check rejects accusing words.

Reviewing and monitoring. Reviewers mark each flag valid, explained or wrong, and every decision is stored with an audit entry. The dashboard shows money at risk against the previous period, flags by type and review state, and a needs-attention list. The monitoring desk joins one purchase's plan, contract, order, delivery, inspection, store entry, payment and stock records into a purchase file in process order and answers "ready to recommend payment?" with the missing or contradictory step and its citation. Facilities are ranked by risk, weighted by evidence strength, over 7, 30 or 90 days. Further views cover supplier scorecards (lateness, price gap against HIB, flags), rising prices, regional risk, a facility price index against peers, repeat direct buying across fiscal years and a data-quality score. A case-file workflow turns open flags into a request for explanation: code gathers the evidence and the documents to request, Gemini drafts a brief and a letter in both languages from that evidence only, a verifier rejects any draft containing a number or accusing word absent from the evidence and substitutes a code-written letter, and the monitor approves, sends and tracks the reply against a 15-day deadline. Nothing is sent automatically.

Serving citizens. Without signing in, anyone can compare a price they were asked to pay with the HIB rate and hear the verdict read aloud in Nepali, look up a brand or batch against recall notices with source links (with barcode scanning where the browser supports it), see the government free-medicine list once the ministry loads it, and file an anonymous report with an optional photo. Bills checked by a citizen are kept only on that person's phone, and a photo taken offline is read when connectivity returns.

Data and integration. Offices bring their existing records by CSV or JSON import (facilities, contracts and e-GP awards, orders, deliveries, inspections, store entries, payments and eLMIS stock levels). A dry run validates every row and reports records that point to missing parents before anything is saved. HIB rates, DDA lists and the free-medicine list are replaceable reference lists. Access is role-based, facilities see only their own records, every consequential action is written to an audit log, and a read-only API serves totals to researchers and journalists without naming any facility or supplier.

Technology. Next.js 16 and React 19 in TypeScript, hosted on Vercel; the Gemini API for reading and drafting; Cloud Firestore (Firebase, in a Google Cloud project) for storage, reached only from the server; Firebase Authentication for staff accounts, with demo roles for evaluation; a progressive web app with an offline queue; browser speech synthesis for Nepali read-out; and dependency-free SVG charts. Fourteen runnable checks cover the rules, import, ranking and analytics. They find all 14 planted flags across 18 synthetic bills, drawn in seven real-world layouts (tax invoices, thermal receipts, dot-matrix challans, Nepali bilingual invoices, cash memos) and captured as clean PDFs, scans and phone photos, and all 26 planted cases in synthetic purchase records, with no false extras.

Current state and next step. The prototype uses public reference data and synthetic test data only and holds no patient data. To try bill reading, an evaluator adds a Gemini key under Dashboard, Admin, AI keys and presses "Sample bills" on the Check a bill page. Real purchase records, the DDA registered-brand list and the free-medicine list are loaded by the ministry through the import screens; until then those checks stay off or empty rather than guess. The next step is a pilot with one hospital procurement unit: import twelve months of records and measure the share of flags that reviewers mark valid and the time taken to review, using the marks the application already records as ground truth.

## Uniqueness of the Solution

Explainable by construction. Most automated audit tools return a model-generated risk score. Here the model never decides: it reads and drafts, and nineteen inspectable rules decide. Every flag therefore shows who decided it, the rule, the reference price, the bill line and its documentary source, so a pharmacist can check or contest it in minutes.

The whole purchase, not only the bill. The same engine follows a purchase through the real steps (plan, contract, order, delivery, inspection, store entry, payment, stock) and surfaces what a bill alone cannot show: payment before a store entry, a stock-out while stock exists, a price above what peer facilities pay. To our knowledge no existing Nepali system joins these records.

System failure is separated from misconduct. Overdue supplier payments and stalled tenders are reported as supply risk and routed to help, reflecting the Bir Hospital reporting. A price more than 30 percent below the estimate is flagged too, because very low bids carry a quality risk.

Verified AI output. A case-file draft is accepted only if every number and technical term traces to the evidence, no accusing word appears and no part is empty; otherwise a code-written letter is used. Reasons are assembled from each rule's own output, so they can never say more than the rule found.

Built for Nepal. It is grounded in HIB 2081 rates, DDA recall notices, the 2079 procurement handbook and a real tender document, shows Bikram Sambat dates on its test invoices, and explains every flag in Nepali and English, with voice read-out, offline capture and installation on a phone.

One product for the whole chain. Citizens check a price or recall without signing in, anonymous reports reach the monitors' inbox, and reviewers and monitors work from the same evidence, while citizens' own bills never leave their phones.

Ready to adopt. Offices keep their current systems and import CSV or JSON. Keys, data and roles are managed inside the application, and it runs on free tiers of Vercel and Firebase. Eighteen realistic test bills and a built-in sample-bill panel let anyone evaluate it end to end in minutes.

## Which Google developer technologies were primarily used?

Tick: **Gemini API**, **Firebase** (Cloud Firestore for storage; Firebase Authentication for staff accounts), **Google Cloud Platform** (the Firestore database and API run in a Google Cloud project).
Do not tick AI Studio or Antigravity unless the team used them (the Gemini keys are AI Studio keys, but the application was not built in AI Studio).
**Other:** Vercel (hosting), Next.js.

## Team member

[Names of every team member, one per line, as the handbook requires.]

## Before you submit

1. The deadline printed on the form is 15 December. Submit today.
2. Remove any claim the research notes in this repository mark as unverified. The draft currently saved in the form says the CIAA charged eight Civil Service Hospital staff over Rs 2.91 crore, that one province enforces an 18-month shelf-life rule, that the case agent uses "function calling", that Gemini runs "via Vertex AI", and that the sample data shows "the same pattern as the Civil Service Hospital case". The reference notes (docs/reference/README.md) record the Civil Service Hospital story as not found, the application no longer uses Vertex AI, and the case draft uses structured JSON output with the evidence gathered in code. The answers above avoid all four.
3. Open https://gpams.vercel.app in a private window, open the profile menu at the bottom of the sidebar, choose a demo role, add a Gemini key, and run sample bill S01 yourself so you have seen exactly what a judge will see.
4. The demo login is open to anyone: an evaluator can choose the Ministry monitor role. That is intended for judging; switch it off (`DEMO_LOGIN=0`) afterwards.
