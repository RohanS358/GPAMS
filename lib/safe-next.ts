// B-62: where to land after picking a role. Only desk paths, so a link can say where to go next but never send anyone
// off the site or anywhere unexpected (open redirect). Check: `npx tsx scripts/check_safe_next.ts`.
export const safeNext = (n: unknown) => (typeof n === "string" && /^\/desk(\/[A-Za-z0-9-]{1,40}){0,2}$/.test(n) ? n : "/desk");
