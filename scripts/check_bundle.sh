#!/usr/bin/env bash
# B-20 check: `bash scripts/check_bundle.sh` after `npm run build`. Fails if the browser bundle holds the Gemini key,
# a Google credential, or the Gemini or Firestore SDK. The key's value is read from .env.local and never printed.
set -euo pipefail
dir=.next/static
[ -d "$dir" ] || { echo "run npm run build first"; exit 1; }
bad=0
key=$(grep -s '^GEMINI_API_KEY=' .env.local | cut -d= -f2- | tr -d '"' || true)
if [ -n "$key" ] && grep -rqF -- "$key" "$dir"; then echo "FAIL the Gemini key is in the browser bundle"; bad=1; fi
for pattern in 'AIza[0-9A-Za-z_-]{30,}' 'AQ\.[0-9A-Za-z_-]{30,}' 'private_key' '@google/genai' 'generativelanguage.googleapis' 'aiplatform.googleapis' 'firestore.googleapis' 'GEMINI_API_KEY' 'GOOGLE_CLOUD_PROJECT'; do
  if grep -rqE -- "$pattern" "$dir"; then echo "FAIL browser bundle matches $pattern"; bad=1; fi
done
[ $bad = 0 ] && echo "browser bundle holds no key, credential or server SDK ($(find "$dir" -name '*.js' | wc -l) files checked)"
exit $bad
