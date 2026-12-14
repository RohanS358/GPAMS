import { ROLES, type Role } from "@/lib/session";
import SignIn from "./sign-in";

// B-62: one click in, nothing to type. The ministry monitor comes first: it is the only role that sees the national
// ranking and the case agent, so a first-time visitor should start there.
const ORDER: Role[] = ["ministry_monitor", "procurement_officer", "pharmacy_head"];

export default function Roles({ next = "/desk" }: { next?: string }) {
  return (
    <>
      <ul className="roles">
        {ORDER.map((role, i) => {
          const r = ROLES[role];
          return (
            <li key={role} className={i === 0 ? "card role start" : "card role"}>
              {i === 0 && <span className="tag-start">Start here</span>}
              <h2>{r.name}</h2>
              <p className="meta">{r.where}</p>
              <p>{r.does}</p>
              <SignIn role={role} next={i === 0 ? next : "/desk"} label={i === 0 ? "Open the national desk" : `Continue as ${r.name.toLowerCase()}`} />
            </li>
          );
        })}
      </ul>
      <p className="meta">
        No account or password. Picking a role sets a signed, HTTP-only cookie for 8 hours, and every page and route checks it
        on the server. You can switch roles at any time with Sign out.
      </p>
    </>
  );
}
