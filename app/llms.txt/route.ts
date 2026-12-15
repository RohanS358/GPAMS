// A plain-text summary of the project for AI agents and crawlers. It states facts and limits only.
const TEXT = `# AushadhiLens

> A web app that helps people in Nepal check whether a medicine price or bill is worth questioning, and helps health offices see where purchases do not line up. English and Nepali.

## What it does
- Check a bill: a photo or PDF is read line by line (Gemini reads; it never decides) and rules written in code flag what is worth checking against the HIB 2081 price list, expiry, missing batch, split buys and DDA recalls. Each flag cites its source and says "worth checking", never "wrongdoing".
- Price check, medicine and recall lookup, free-medicine list, stock board, anonymous problem reports, My bills (kept only on the user's phone), transparency totals.
- Staff: a desk joining order, delivery, inspection, store entry and payment; stock-out check; a dashboard with charts, supplier scorecard, regions, case tracker, citizen reports, record import, reference lists, API keys, audit log.

## Try it
- /price?q=amoxicillin+500&price=12  (price against the HIB rate; Nepali toggle in the header)
- /lookup?q=ONDT2901  (a real DDA recall notice with its source link)
- /report  (anonymous report form)
- /dashboard  (open the profile menu at the bottom of the sidebar and pick a demo role)

## Limits (stated plainly)
- Bill reading needs a Gemini API key added in Dashboard > Admin > AI keys. None is bundled.
- No real purchase records are bundled; staff views are empty until records are imported.
- The DDA registered-brand list and the free-medicine list are not bundled; related checks stay off or empty until loaded.
- Only four DDA recall notices are bundled, each with its source link.
- The demo login is open and is for looking around only.
- Flag thresholds are inferred from the cited documents. Nepali covers navigation and public pages, not every staff screen.

## Sources
HIB benefit package 2081; DDA recall notices; Auditor General 63rd report (press coverage); DoHS procurement handbook 2079; MoHP guidance 2081; PoAHS tender package; pharmacy directive 2078. None of these bodies has endorsed the tool.

## Technology
Next.js 16, React 19, Vercel, Firestore, Gemini. Runnable checks for the rules, import, analytics and ranking are in scripts/.

## More
- Human-readable version: /about
`;

export function GET() {
  return new Response(TEXT, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
