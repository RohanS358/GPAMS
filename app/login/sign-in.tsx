"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignIn({ role, label = "Sign in", next = "/desk" }: { role: string; label?: string; next?: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function go() {
    setState("busy");
    const res = await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role }) }).catch(() => null);
    if (!res?.ok) return setState("failed");
    router.push(next);
    router.refresh();
  }
  return (
    <>
      <button type="button" className="pill" disabled={state === "busy"} onClick={go}>{state === "busy" ? "Opening…" : label}</button>
      {state === "failed" && <span className="error" role="alert">That didn&apos;t work. Try again.</span>}
    </>
  );
}
