import Link from "next/link";
import { ROLES } from "@/lib/session";
import SignIn from "./sign-in";

export const metadata = { title: "Sign in · AushadhiLens" };

// B-41: pick a demo role. Each is an official who acts at a real step of the buying process (docs/reference).
export default function Login() {
  return (
    <main className="shell solo">
      <header>
        <Link href="/" className="solo-logo">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/aushadhilens-logo.png" width={720} height={274} alt="AushadhiLens, home" /></Link>
        <h1>Sign in to the desk</h1>
        <p className="lede">
          Pick a role to look around, or sign in with your own account. Each role sees the screens for its own step. The
          demo roles are for looking around; they hold no records of their own.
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
      {!process.env.FIREBASE_WEB_API_KEY && process.env.DEMO_LOGIN === "0" && <p className="card pane">Staff sign-in is not set up on this site yet. The public tools do not need it: <Link href="/check">check a bill</Link>, <Link href="/price">price check</Link>.</p>}
    </main>
  );
}
