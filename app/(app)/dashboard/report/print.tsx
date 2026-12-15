"use client";

export default function Print() {
  return <button type="button" className="pill" onClick={() => window.print()}>Print or save as PDF</button>;
}
