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
          Pick a role to look around, or sign in with your own account. Each role sees the screens for its own step. The
          purchase records behind the desk are sample data; bills you upload are real.
        </p>
      </header>
      {process.env.FIREBASE_WEB_API_KEY && <SignIn />}
      {process.env.DEMO_LOGIN !== "0" && <ul className="roles">
        {Object.entries(ROLES).map(([role, r]) => (
          <li key={role} className="card role">
            <h2>{r.name}</h2>
            <p className="meta">{r.where}</p>
            <p>{r.does}</p>
            <SignIn role={role} />
          </li>
        ))}
      </ul>}
    </main>
  );
}
