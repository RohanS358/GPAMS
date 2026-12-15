# Agent of Change: Buildathon, project submission answers (AushadhiLens)

Items in [square brackets] are for the team to fill in.

**Email / Organization / Representative name / Representative email:** [team to fill in]
**Category:** Developer (check the handbook's definition of "Builder" first)
**Deployed App Link:** https://gpams.vercel.app

## Description of the Problem Statement

Somewhere in Nepal today, a hospital may be paying Rs 3 for a tablet that the Health Insurance Board prices at Rs 1, and nobody will notice for a year. The Auditor General's latest report found medicines worth about Rs 9.07 crore expired unused in just five public bodies, from the Department of Health Services to Bir Hospital, and the loss was counted long after the stock had been bought and wasted. The money is not lost for want of rules, because Nepal's procurement law and handbook are detailed. It is lost because the evidence for one purchase lives in five places: a bill here, a store entry in PAMS, stock in eLMIS, a payment in the accounts office, and a reference price inside a PDF of 1,289 items that no reviewer can search at the speed bills arrive. Bir Hospital's shortages, reportedly tied to unpaid suppliers and stalled tenders, show that a gap in the system is not always a crime. And the patient at the counter, who pays for every mistake, has no way to check a price on a phone, in Nepali. A rupee lost on a bad purchase is a medicine a patient never receives.

## Description of the Solution

AushadhiLens is a bilingual web app, live at gpams.vercel.app, built on one principle: Gemini reads, code decides, people judge. Photograph a supplier bill and Gemini lifts every line into structured data with a confidence for each field; anything it is unsure of waits for a human before a single rule runs. Then 19 plain TypeScript rules, each citing its source, check the line against HIB 2081 prices, shelf life, batches, recall notices and the buying limits, and explain any flag in Nepali and English as "worth checking", never "fraud". For officers and ministry monitors, the same engine follows a whole purchase from plan to payment, answers "is it safe to pay?", ranks facilities by risk, and helps draft a request for explanation that is thrown away unless every number in it traces back to evidence. Citizens get a no-login price check with a Nepali read-aloud, a recall lookup and anonymous reporting. It is built with Next.js on Vercel, Gemini for reading and drafting, and Cloud Firestore for storage. Offices bring their own records by CSV, and 18 realistic test bills let anyone try it in a minute. Today it runs on public and synthetic data only; the next step is a one-hospital pilot that measures how many flags reviewers confirm.

## Uniqueness of the Solution

Most AI audit tools hand back a risk score and ask you to trust it. AushadhiLens does the opposite: the model never accuses anyone. It reads and drafts while nineteen visible rules decide, so every flag arrives with its rule, its reference price, the bill line and its source, something a pharmacist can check and contest in minutes. It also looks beyond the bill, following a purchase through its real steps to catch what no single document shows, such as payment before the goods reached the store. It tells misconduct from system failure, labelling unpaid suppliers and stalled tenders as supply risk that needs help, and it refuses to overreach: an AI-drafted letter is discarded unless every figure can be traced. And it was built for Nepal, with HIB 2081, DDA recalls and the procurement handbook as ground truth, Nepali explanations and voice, offline capture, and a phone-first design that gives a citizen the same engine the ministry uses.

## Which Google developer technologies were primarily used?

Tick: Gemini API, Firebase (Cloud Firestore; Firebase Authentication for staff accounts), Google Cloud Platform (the Firestore database runs in a Google Cloud project). Other: Vercel, Next.js.
Do not tick AI Studio or Antigravity unless the team actually used them.

## Team member

[Names of every team member]

## Before you submit

- The deadline on the form is 15 December.
- Replace the draft saved in the form. It contains claims our research notes mark as unverified (a Civil Service Hospital CIAA case of Rs 2.91 crore, a province enforcing an 18-month shelf-life rule) and describes technology the app no longer uses (Vertex AI, Gemini function calling).
- Try the live link yourself first: choose a demo role from the profile menu, add a Gemini key, and run sample bill S01.
