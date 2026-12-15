"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import SignIn from "@/app/login/sign-in";
import SignOut from "@/app/sign-out";
import Icon from "./icons";

export type RoleInfo = { key: string; name: string; where: string };

/** The profile button at the bottom of the sidebar: who you are, the roles to switch to, and Sign out. */
export default function Account({ current, roles, demo, email }: { current: string | null; roles: RoleInfo[]; demo: boolean; email: boolean }) {
  const router = useRouter();
  const wantsIn = useSearchParams().get("signin") === "1" && !current;
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const me = roles.find((r) => r.key === current);

  async function pick(key: string) {
    if (key === current) return;
    setBusy(key); setErr("");
    const r = await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: key }) }).catch(() => null);
    setBusy(null);
    if (!r?.ok) return setErr("Could not sign in. Try again.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <details className="dx-menu dx-user" open={wantsIn || undefined}>
      <summary>
        <span className="dx-avatar">{me ? me.name.split(" ").map((w) => w[0]).join("").slice(0, 2) : <Icon name="user" />}</span>
        <span className="dx-user-t"><b>{me ? me.name : "Sign in"}</b><small>{me ? me.where : "Choose a role to open the dashboard"}</small></span>
      </summary>
      <div className="dx-user-pop" role="menu">
        {demo && (
          <>
            <p className="dx-pop-h">{me ? "Switch role" : "Demo roles"}</p>
            {roles.map((r) => (
              <button key={r.key} type="button" role="menuitemradio" aria-checked={r.key === current} className="dx-role" disabled={busy !== null} onClick={() => pick(r.key)}>
                <span><b>{r.name}</b><small>{r.where}</small></span>
                {r.key === current ? <Icon name="check" size={16} /> : busy === r.key ? <small>…</small> : null}
              </button>
            ))}
          </>
        )}
        {email && !current && (
          <details className="dx-email"><summary>Sign in with email</summary><SignIn /></details>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        {!demo && !email && !current && <p className="dx-muted">Staff sign-in is not set up on this site yet.</p>}
        {current && <SignOut button />}
      </div>
    </details>
  );
}
