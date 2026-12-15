"use client";

import { useRouter } from "next/navigation";
import Icon from "@/app/(app)/dx/icons";

export default function LangToggle({ lang, button }: { lang: "en" | "ne"; button?: boolean }) {
  const router = useRouter();
  return (
    <button type="button" className={button ? "dx-btn dx-lang" : "link"} lang={lang === "en" ? "ne" : "en"} onClick={() => {
      document.cookie = `lang=${lang === "en" ? "ne" : "en"}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    }}>{button && <Icon name="globe" />}{lang === "en" ? "नेपाली" : "English"}</button>
  );
}
