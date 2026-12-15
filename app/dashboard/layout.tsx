import Nav from "@/app/nav";
import Tabs from "./tabs";

export const metadata = { title: "Dashboard · AushadhiLens" };

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <main className="shell">
      <header>
        <Nav here="/dashboard" />
        <h1>Dashboard</h1>
        <p className="lede">Every bill that was checked and saved, the flags on it, and what reviewers decided.</p>
      </header>
      <Tabs />
      {children}
    </main>
  );
}
