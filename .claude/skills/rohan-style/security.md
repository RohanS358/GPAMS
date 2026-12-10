# Security

Lazy code, never lazy security. Read this before writing or changing a route, server action, upload, auth, webhook,
email or anything that takes input; and for every security audit. Only test your own app, locally or on a test copy;
never probe a live site or someone else's service.

## Find every door first

```bash
git ls-files --cached --others --exclude-standard | grep -E '(^|/)(route|middleware|proxy)\.(ts|js)$|(^|/)(api|server|functions)/'
git grep --untracked -nE '"use server"|dangerouslySetInnerHTML|innerHTML|eval\(|exec\(|new Function'
git grep --untracked -nE '(api[_-]?key|secret|password|token)[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"']{8,}'
npm audit --omit=dev
```

List every route and method with who may call it. A route not on the list has not been checked. Server actions are
public endpoints too.

## Ask of every route

| Check | Pass means |
|---|---|
| Who is calling? | authenticated **inside the handler**, not only in middleware or by hiding the button |
| May they? | role **and** ownership checked: change the id or tenant in the request and it fails |
| What came in? | type, length and allowed values checked on the server; only named fields saved (no spreading the body) |
| Injection | parameterised queries; no user text in shell commands, file paths, regexes or HTML |
| Files | size and type limits by content; server picks the name; no `..`; SVG and HTML uploads can't run script |
| Fetching URLs | user-supplied URLs can't reach localhost, private or metadata addresses, including after redirects |
| Rendering | user HTML sanitised; redirects only to known paths; CSV cells starting `= + - @` neutralised |
| Abuse | rate limits on login, codes, sign-up, forms, email and anything that costs money; body size capped |
| Cross-site | state changes are not GET; cookies `HttpOnly`, `Secure`, `SameSite`; origin checked |
| Secrets | from the environment, never in the repo, client bundle, logs or error text; keys and passwords stored hashed; compared in constant time |
| Leaks | responses return only needed fields; errors say nothing about internals or whether an account exists |
| Webhooks and email | signatures verified; no user text in mail headers |
| Races | one-time codes, redemptions and limits can't be used twice by two requests at once |

## Report

Severity (critical, high, medium, low), `file:line`, how it would be abused, the smallest fix at the shared place all
callers pass through, and one runnable check for the fix. Say which routes you did not read. Never say "no security
flaws": say what was checked and what was found. A found secret needs rotating, not just deleting.
