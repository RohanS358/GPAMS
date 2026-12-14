# Records a Nepal government hospital must keep (summary of the brief supplied by the team, 13 Dec 2026)

Source: a research note on what OAG, DTCO, MoHP and DoHS expect (Lekha Nirdeshika 2073, Public Procurement Act 2063 Sec. 72,
DoHS HMIS 2078). It is secondary: check each rule against the law before relying on it. The note says VAT and retention
details vary; we assume nothing about the VAT rate (sample invoices carry VAT 0).

| Record in the brief | In AushadhiLens | Where |
|---|---|---|
| Invoice (no., date, vendor PAN, net, VAT, total) | Yes, partly | `Delivery.stated`, `Supplier.pan`; rules `invoice_arithmetic`, `supplier_without_pan` |
| Payment voucher | Yes | `Payment` (voucher no., amount, damages deducted) |
| Purchase order, contract | Yes | `Order`, `Contract` |
| Goods receipt (GRN), inspection | Yes | `StoreEntry`, `Inspection` |
| Stock ledger: levels | Levels only | `Stock` (on hand, min, max, emergency point); no in/out entries yet |
| Vendor registry | Yes | `Supplier` |
| Annual procurement plan | Yes | `Plan` |
| Patient, visit, HMIS, payroll, licences, audit reports | No | Outside the product: it checks medicine purchases, and product rule 4 bars patient data |
| Audit trail of changes | Partly | Review marks and case files are stored with a time; no full change log |

Not built, and why: stock-ledger in/out entries need a real eLMIS or PAMS export to be more than invented numbers (B-27);
payroll, HMIS and licences are other products.
