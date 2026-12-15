"use client";

import { useRouter } from "next/navigation";

export default function LangToggle({ lang }: { lang: "en" | "ne" }) {
  const router = useRouter();
  return (
    <button type="button" className="link" lang={lang === "en" ? "ne" : "en"} onClick={() => {
      document.cookie = `lang=${lang === "en" ? "ne" : "en"}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    }}>{lang === "en" ? "नेपाली" : "English"}</button>
  );
}
