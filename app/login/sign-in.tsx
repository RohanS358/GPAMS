"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignIn({ role }: { role: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function go() {
    setState("busy");
    const res = await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role }) }).catch(() => null);
    if (!res?.ok) return setState("failed");
    router.push("/desk");
    router.refresh();
  }
  return (
    <>
      <button type="button" className="pill" disabled={state === "busy"} onClick={go}>{state === "busy" ? "Signing in…" : "Sign in"}</button>
      {state === "failed" && <span className="error" role="alert">Sign-in failed. Try again.</span>}
    </>
  );
}
