# Run AushadhiLens on your own event credit

Each of us gets a Google Cloud credit from the event: **$5 a day, until 15 Dec 2026**. These steps make the app's
Gemini calls bill to *your* credit, through Vertex AI, with no API key. About 15 minutes.

## 1. Find your project

1. Claim the credit with the link from the organisers, signed in with your own Google account.
2. Open [console.cloud.google.com](https://console.cloud.google.com) → **Billing** → **Credits**. You should see a
   "GDP" credit of $5. Note its end date.
3. **Billing** → **Account management** → "Projects linked to this billing account". Note the **project ID**
   (it looks like `gdp-event-xxxxxx`). If no project is listed, create one and link it here.
4. Optional, recommended: **Billing** → **Budgets & alerts** → a $2 budget with email alerts.

## 2. Turn on Vertex AI

Open this link with your project ID in place of `YOUR_PROJECT_ID`, and click **Enable**:

`https://console.developers.google.com/apis/api/aiplatform.googleapis.com/overview?project=YOUR_PROJECT_ID`

Google may call it **Agent Platform API**. It is the same thing.

## 2b. Create the Firestore database (for the dashboard)

The dashboard (B-18) keeps saved bills and review marks in Firestore.

1. Open <https://console.cloud.google.com/firestore> with your project selected and press **Create database**.
2. Pick **Standard Edition**, **Native mode**, database ID `(default)` (if you type another ID, set
   `FIRESTORE_DATABASE=<that id>` in `.env.local`), location `asia-south1` (Mumbai, nearest), and the **production** rules
   (deny all). Only our server reads and writes it, signed in through Google; no browser touches it.

Without it, checking a bill still works; only "Save to dashboard" and the dashboard page fail.

## 3. Sign in from your computer

Install the Google Cloud CLI (no `sudo` needed; Linux shown, see Google's install page for macOS or Windows):

```bash
cd ~ && curl -sO https://dl.google.com/dl/cloudsdk/channels/rapid/downloads/google-cloud-cli-linux-x86_64.tar.gz \
  && tar -xf google-cloud-cli-linux-x86_64.tar.gz && ./google-cloud-sdk/install.sh --quiet
```

Then sign in (a browser opens) and point the login at your project:

```bash
~/google-cloud-sdk/bin/gcloud auth application-default login
~/google-cloud-sdk/bin/gcloud auth application-default set-quota-project YOUR_PROJECT_ID
```

## 4. Run the app

```bash
cp .env.example .env.local      # then set GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID in .env.local
npm install
npm run dev
```

Open http://localhost:3000 and upload `data/sample-bills/S01.png`. You should see 12 lines, each matched to an HIB
item, in under a minute.

To score all 18 sample bills: `node scripts/eval_extraction.mjs` while `npm run dev` runs. The upload route allows
10 bills per 10 minutes, so restart `npm run dev` halfway, or pass bill IDs: `node scripts/eval_extraction.mjs
http://localhost:3000 S01 S02`.

## Limits for the public deploy (B-22)

What keeps a stranger from spending the credit (B-20):

- **No key in the app.** On Cloud Run, Gemini runs through Vertex AI as the service account. Do not set
  `GEMINI_API_KEY` there. `lib/read-bill.ts` is marked `server-only`, so the build fails if a browser
  component ever imports it, and `bash scripts/check_bundle.sh` after `npm run build` checks the bundle holds
  no key, credential or server SDK.
- **Per-caller limits:** 10 bills per 10 minutes, files up to 10 MB, real images or PDFs only, same site only.
  The limit is kept per instance, so also cap the instances:
  `gcloud run deploy ... --max-instances 2 --concurrency 20 --timeout 120`. Worst case, 2 instances × 10 bills
  per caller still costs cents.
- **A budget alert** on the billing account (Billing → Budgets & alerts) at $4 a day tells us before the
  credit runs out.

## Deploy (B-22)

Live: <https://aushadhilens-906077521245.asia-south1.run.app> (service `aushadhilens`, project `gdp-event-5skgod`,
region `asia-south1`). To ship a new version, from an up-to-date `main`:

```sh
gcloud run deploy aushadhilens --source . --region asia-south1 --project gdp-event-5skgod \
  --service-account aushadhilens-run@gdp-event-5skgod.iam.gserviceaccount.com --allow-unauthenticated \
  --max-instances 2 --concurrency 20 --timeout 120 --memory 1Gi \
  --set-env-vars GOOGLE_CLOUD_PROJECT=gdp-event-5skgod,FIRESTORE_DATABASE=default,SESSION_SECRET=<secret>
```

Moved from `gdp-event-yedzi6` on 14 Dec 2026 (B-60), and before that from `gdp-event-db2bid` on 12 Dec (billing off). The new project was set up with the
Cloud Run, Cloud Build, Artifact Registry, Vertex AI, Firestore and IAM APIs; a Firestore Native database named
`default` in asia-south1; and the service account `aushadhilens-run` with only Vertex AI User and Cloud Datastore User.
For later deploys, use `--update-env-vars` (or leave env vars out) so the stored `SESSION_SECRET` is kept.

`SESSION_SECRET` signs the demo sign-in cookie (B-41): at least 32 random characters (`openssl rand -base64 48`).
Generate it once, keep it out of git, and pass the same value on every deploy (or sign-ins reset). Without it, sign-in
answers "not available" and the desk stays closed.

- It builds from source with Google's buildpacks (`npm run build`, then `npm start`); no Dockerfile.
- `.gcloudignore` keeps `.env*`, docs, scripts and the sample bills out of the upload. Check with
  `gcloud meta list-files-for-upload` before the first deploy from a new machine.
- It runs as `aushadhilens-run`, which may only call Vertex AI and use Firestore, not the default account
  (that one is an Editor of the whole project).
- Deploying needs your gcloud sign-in (`gcloud auth login`) and a role that can deploy on the project.

## If something goes wrong

| You see | It means | Do |
|---|---|---|
| "Agent Platform API has not been used in project … or it is disabled" | Step 2 not done | Enable it, wait a minute |
| The upload says "We couldn't read this bill" and the terminal shows "Could not load the default credentials" | Step 3 not done, or in another terminal user | Run the two `gcloud auth application-default` commands again |
| AI Studio shows your API key on the **Free** tier even though billing is linked | The event credit does not upgrade AI Studio keys | Expected. Use Vertex AI as above; you don't need the key |
| "Operation denied by org policy … disableServiceAccountApiKeyCreation" when editing the key | The event's policy stops keys from calling Vertex AI | Expected. Don't use the key for Vertex AI; the `gcloud` login replaces it |
| "high demand" or 503 in the terminal | Google is busy | The app already tries the next model; try again in a minute |

## Good to know

- Each bill is one Gemini call, a fraction of a cent. $5 a day is far more than we need.
- The credit ends on **15 Dec**. Anything still running on it after that stops.
- `.env.local` is ignored by git. Never commit a key or a credentials file.
- The public deploy (B-22) runs on one project, the deploy owner's. On Cloud Run the service account signs in
  by itself; nothing from this guide is copied there.
