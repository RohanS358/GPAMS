// "My bills": checked bills kept only in this browser (localStorage). Nothing is sent to a server, so a patient's bills
// stay private. Client-side only.
import type { ReadBill } from "@/lib/read-bill";

export type VaultBill = { id: string; at: number; bill: ReadBill };
const KEY = "al-vault";
export const readVault = (): VaultBill[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };
const write = (v: VaultBill[]) => localStorage.setItem(KEY, JSON.stringify(v.slice(0, 200)));
export function addToVault(bill: ReadBill) {
  const id = Math.random().toString(36).slice(2, 10);
  write([{ id, at: Date.now(), bill }, ...readVault()]);
  return id;
}
export const removeFromVault = (id: string) => write(readVault().filter((b) => b.id !== id));
