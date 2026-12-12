import Nav from "@/app/nav";
import { ROLES } from "@/lib/session";
import SignIn from "./sign-in";

export const metadata = { title: "Sign in · AushadhiLens" };

// B-41: pick a demo role. Each is an official who acts at a real step of the buying process (docs/reference).
export default function Login() {
  return (
    <main className="shell">
      <header>
        <Nav here="/login" />
        <h1>Sign in to the desk</h1>
        <p className="lede">
          Choose who you are for this demo. Each role sees the screens for its own step. Real sign-in comes after the
          hackathon; the records behind the desk are sample data.
        </p>
      </header>
      <ul className="roles">
        {Object.entries(ROLES).map(([role, r]) => (
          <li key={role} className="card role">
            <h2>{r.name}</h2>
            <p className="meta">{r.where}</p>
            <p>{r.does}</p>
            <SignIn role={role} />
          </li>
        ))}
      </ul>
    </main>
  );
}
