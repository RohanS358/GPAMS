import "server-only";
import { cookies } from "next/headers";

export type Lang = "en" | "ne";
/** The reader's language, from the `lang` cookie the toggle sets. Read inside Suspense: it makes the page dynamic. */
export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "ne" ? "ne" : "en";
}
/** Pick the English or Nepali text. */
export const L = (lang: Lang, en: string, ne: string) => (lang === "ne" ? ne : en);
