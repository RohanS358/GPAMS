import { Suspense } from "react";
import Nav from "@/app/nav";
import { getSession } from "@/lib/session";
import Rail from "./rail";

export const metadata = { title: "Dashboard · AushadhiLens" };

async function RailForRole() {
  const s = await getSession();
  return <Rail monitor={s?.role === "ministry_monitor"} />;
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <main className="shell">
      <header><Nav here="/dashboard" /></header>
      <div className="dash">
        <Suspense fallback={<nav className="rail" aria-hidden />}><RailForRole /></Suspense>
        <div className="dash-main">{children}</div>
      </div>
    </main>
  );
}
