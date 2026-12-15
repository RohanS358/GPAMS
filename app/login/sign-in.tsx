"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignIn({ role }: { role?: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function go(e?: React.FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    setState("busy");
    const f = e ? Object.fromEntries(new FormData(e.currentTarget)) : { role };
    const res = await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) }).catch(() => null);
    if (!res?.ok) return setState("failed");
    router.push("/dashboard");
    router.refresh();
  }
  if (!role) return (
    <form onSubmit={go} className="card role">
      <input name="email" type="email" placeholder="Email" autoComplete="username" required />
      <input name="password" type="password" placeholder="Password" autoComplete="current-password" required />
      <button className="pill" disabled={state === "busy"}>{state === "busy" ? "Signing in…" : "Sign in"}</button>
      {state === "failed" && <span className="error" role="alert">Sign-in failed. Check your email and password.</span>}
    </form>
  );
  return (
    <>
      <button type="button" className="pill" disabled={state === "busy"} onClick={() => go()}>{state === "busy" ? "Signing in…" : "Sign in"}</button>
      {state === "failed" && <span className="error" role="alert">Sign-in failed. Try again.</span>}
    </>
  );
}
