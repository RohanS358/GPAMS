"use client";

import { useRouter } from "next/navigation";

export default function SignOut() {
  const router = useRouter();
  return (
    <button type="button" className="link" onClick={async () => {
      await fetch("/api/session", { method: "DELETE" }).catch(() => null);
      router.push("/login");
      router.refresh();
    }}>Sign out</button>
  );
}
