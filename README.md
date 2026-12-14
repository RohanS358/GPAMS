# AushadhiLens

A monitoring desk for medicine purchases in Nepal. A reviewer uploads a medicine bill (photo or PDF); Gemini reads each
line; plain rules in code flag what is **worth checking**, with the rule, the reference price and the bill line, ranked
by money at risk. Built for DevFest 2026.

Live: https://aushadhilens-781054460856.asia-south1.run.app

## What it does

- **Read a bill:** upload or take a photo; Gemini extracts the lines with a confidence per field; weak fields wait for a person.
- **Check it:** 10 rules and 2 supply signals (price vs HIB 2081, shelf life, missing batch, split buys, unregistered or
  recalled, award band, stock-out while in stock...), each citing its source. Flags say "worth checking", never "fraud".
- **Review it:** reasons in Nepali and English, bill crops, valid / explained / wrong marks that persist.
- **Monitor:** a desk ranking facilities by risk, a payment check, a stock-out check and a case-file draft the officer approves.
- **Insights:** OAG 63rd report health findings.

Rules in `lib/rules.ts` and `lib/monitor-rules.ts` decide flags. Gemini only reads, matches names and explains.
Sample data only; no patient data.

## Run it

Needs Node 22 and a Google Cloud project with Vertex AI and Firestore. Setup: [docs/setup-google-cloud.md](docs/setup-google-cloud.md).

```bash
npm install
npm run dev
```

Checks (no network): `npx tsx scripts/check_rules.ts` (also `check_monitor`, `check_reasons`, `check_risk`, `check_case`...).
After `npm run build`, `bash scripts/check_bundle.sh` confirms no secret reaches the browser bundle.

## Layout

`app/` pages and API routes · `lib/` rules, reading, store · `data/` HIB 2081 rates, DDA lists, sample bills ·
`docs/` research, references, walkthrough slides · [PRODUCT_BACKLOG.md](PRODUCT_BACKLOG.md) and [SPRINT.md](SPRINT.md) are the boards.
