// B-36: the records a medicine purchase leaves behind, one type per real step (docs/reference/procurement-handbook-2079.md,
// Ch.1 §6-§16 and Ch.2 §4-§7; poahs-tender-package-1.md). Today they sit in different places: the annual plan and contract
// with the procurement unit (e-GP for big tenders), order and store entry in PAMS, stock levels in eLMIS, payment with
// the accounts unit. Nothing joins them. The demo data in data/sample-monitor.json is SAMPLE data shaped like them.
import data from "@/data/sample-monitor.json";
import budgets from "@/data/sample-budgets.json";

export type Method = "open_bid" | "quotation" | "direct" | "emergency";

export type Facility = { id: string; name: string; tier: "hospital" | "palika"; sample: true };
/** pan: the supplier's PAN, which a tax invoice must show (Nepal Accounting Directory 2073; invoice schema in docs/reference/hospital-records-requirements.md). */
export type Supplier = { id: string; name: string; pan?: string; sample: true };

/** Step 1: the budget head the purchase is charged to, as LMBIS/PLMBIS or SuTRA holds it (MoHP guideline 2081 (ग)3:
 * no procurement without budget; handbook Annex 1). Sample amounts in data/sample-budgets.json. */
export type Budget = { facilityId: string; head: string; fiscalYear: string; amount: number; system: string };

/** Step 2: the approved annual procurement plan (H Ch.1 §6). */
export type Plan = { facilityId: string; items: { item: string; quantity: number }[] };

/** Step 5-6: the contract or purchase agreement. lifeMonths: the product's full shelf life (T TS 5 needs 3/4 left). */
export type Contract = {
  id: string; facilityId: string; supplierId: string; method: Method; source: string; signed: string;
  status: "active" | "re-tender pending";
  /** Contract terms where a tender sets them (T Schedule of Requirements 2: deliver in 7 days; SCC GCC 15.1: pay in 30). */
  deliveryDays?: number; paymentDays?: number;
  items: { item: string; unit: string; quantity: number; unitPrice: number; mrp: number; lifeMonths: number; hibCode?: string }[];
  /** H Ch.3: only for emergency ("special circumstance") buys. */
  emergency?: { writeUp: boolean; approvedBy: string | null; approvedOn: string | null; noticeOn: string | null };
};

/** Step 6: one order against a contract. Its id is the purchase id the other records point to. */
export type Order = { id: string; contractId: string; date: string; lines: { item: string; quantity: number }[] };

/** Step 7: what the supplier delivered and billed (T SCC GCC 11.1). */
export type Delivery = {
  id: string; orderId: string; invoiceNo: string; date: string;
  /** The amounts printed on the invoice: net before VAT, VAT, and total. */
  stated?: { net: number; vat: number; total: number };
  lines: { item: string; quantity: number; unitPrice: number; batch: string; mfg: string; expiry: string }[];
};

/** Step 8: inspection report (H Ch.1 §13). */
export type Inspection = { id: string; deliveryId: string; date: string; result: "accepted" | "rejected" };
/** Step 9: store entry report, दाखिला प्रतिवेदन (H Ch.1 §13). */
export type StoreEntry = { id: string; deliveryId: string; date: string };
/** Step 10: payment voucher. ldDeducted: liquidated damages taken off for late delivery (T SCC GCC 26.1). */
export type Payment = { id: string; deliveryId: string; voucherNo: string; date: string; amount: number; ldDeducted: number };
/** Stock levels as eLMIS keeps them (H Ch.2 §3): on hand, minimum, maximum and emergency order point, on a given day. */
export type Stock = { facilityId: string; item: string; onHand: number; min: number; max: number; eop: number; asOf: string };
/** Step 11: a pharmacy's "out of stock" report. */
export type StockOut = { id: string; facilityId: string; item: string; date: string };

export type Records = {
  about: string; asOf: string; fiscalYear: string; fyStart: string;
  facilities: Facility[]; suppliers: Supplier[]; budgets?: Budget[]; plans: Plan[]; contracts: Contract[]; orders: Order[];
  deliveries: Delivery[]; inspections: Inspection[]; storeEntries: StoreEntry[]; payments: Payment[];
  stock: Stock[]; stockouts: StockOut[];
  /** What the generator planted, so scripts/check_monitor.ts can prove each rule finds it. */
  planted: { rule: string; facilityId: string; ref: string }[];
};

// B-78: budgets live in their own file so the generated records stay as they are.
export const RECORDS = { ...data, budgets: budgets.budgets, planted: [...data.planted, ...budgets.planted] } as Records;
