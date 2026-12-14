#!/usr/bin/env bash
# B-61: set up a fresh Cloud project for AushadhiLens and deploy main to it, the same steps as B-45 and B-60.
# Usage, from an up-to-date main, signed in with `gcloud auth login`:  scripts/move-project.sh gdp-event-xxxxxx
# Judging day: MIN_INSTANCES=1 scripts/move-project.sh <id> keeps one instance warm (no cold start; costs an idle instance).
# Safe to run again on the same project: existing pieces are kept and a redeploy keeps the stored SESSION_SECRET.
set -euo pipefail

P=${1:?usage: scripts/move-project.sh <project-id>}
R=asia-south1
SA=aushadhilens-run@$P.iam.gserviceaccount.com
G=$(command -v gcloud || echo "$HOME/google-cloud-sdk/bin/gcloud")
cd "$(dirname "$0")/.."

[ "$($G billing projects describe "$P" --format='value(billingEnabled)')" = True ] || { echo "Billing is off on $P." >&2; exit 1; }

echo "1/5 APIs"
$G services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  aiplatform.googleapis.com firestore.googleapis.com iam.googleapis.com --project "$P"

echo "2/5 Firestore (default, $R)"
$G firestore databases describe --database=default --project "$P" >/dev/null 2>&1 ||
  $G firestore databases create --database=default --location=$R --type=firestore-native --project "$P"

echo "3/5 Service account with Vertex AI User and Datastore User only"
$G iam service-accounts describe "$SA" --project "$P" >/dev/null 2>&1 ||
  { $G iam service-accounts create aushadhilens-run --display-name="AushadhiLens Cloud Run" --project "$P"; sleep 10; }
for role in roles/aiplatform.user roles/datastore.user; do
  $G projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role=$role --condition=None --format=none
done

echo "4/5 Deploy"
ENV=(--update-env-vars "GOOGLE_CLOUD_PROJECT=$P,FIRESTORE_DATABASE=default")
# A new service gets a new SESSION_SECRET (sign-ins reset); a redeploy keeps the one it has.
$G run services describe aushadhilens --region $R --project "$P" >/dev/null 2>&1 ||
  ENV=(--set-env-vars "GOOGLE_CLOUD_PROJECT=$P,FIRESTORE_DATABASE=default,SESSION_SECRET=$(openssl rand -base64 48 | tr -d '\n/+=')")
$G run deploy aushadhilens --source . --region $R --project "$P" --service-account "$SA" --allow-unauthenticated \
  --min-instances "${MIN_INSTANCES:-0}" --max-instances 2 --concurrency 20 --timeout 120 --memory 1Gi "${ENV[@]}" --quiet

echo "5/5 Check"
U=https://aushadhilens-$($G projects describe "$P" --format='value(projectNumber)').$R.run.app
fail=0
for p in / /login /dashboard /desk /desk/stockout /insights; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$U$p"); echo "  $code $p"; [ "$code" = 200 ] || fail=1
done
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$U/api/session" -H "Origin: $U" \
  -H 'content-type: application/json' -d '{"role":"procurement_officer"}'); echo "  $code sign-in"; [ "$code" = 200 ] || fail=1
echo "Live: $U"
echo "Next: put $P and $U in docs/setup-google-cloud.md and GOOGLE_CLOUD_PROJECT in .env.local."
exit $fail
