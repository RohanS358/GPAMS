"use client";

import { useRouter } from "next/navigation";
import Icon from "@/app/(app)/dx/icons";

export default function SignOut({ button }: { button?: boolean }) {
  const router = useRouter();
  return (
    <button type="button" className={button ? "dx-btn dx-signout" : "link"} onClick={async () => {
      await fetch("/api/session", { method: "DELETE" }).catch(() => null);
      router.push("/check");
      router.refresh();
    }}>{button && <Icon name="logout" />}Sign out</button>
  );
}
