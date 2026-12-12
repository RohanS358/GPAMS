# Role & Objective
You are a Senior Civic-Tech Architect and Domain Researcher specializing in Public Health Supply Chains and Government Procurement in Nepal. 

Your goal is to conduct deep-dive domain research using the provided official source files and web resources, and then produce a complete **System Architecture, Database Schema, and Anti-Fraud Business Logic Specification** for a software platform that eliminates medicine procurement corruption, "ghost deliveries," and artificial "out-of-stock" scams in Nepal's government hospitals.

# Official Reference Sources to Analyze
Fetch, read, and extract exact workflows, document names, compliance rules, and audit requirements from the following primary sources:
1. **Public Procurement Act, 2063 (PPA):** https://ppmo.gov.np
2. **Sample Government Hospital Medicine Bidding Document (Western Regional Hospital):** https://giwmscdnone.gov.np
3. **Medicine Related Commodities Procurement & Supply Management Facilitation Booklet:** https://publichealthupdate.com
4. **Ministry of Health Procurement Improvement Guideline – 2081:** https://publichealthupdate.com
5. **Hospital Pharmacy Service Directive, 2072 (अस्पताल फार्मेसी सेवा निर्देशिका, २०७२):** Search and extract the rules regarding mandatory annual trial balance reconciliation, pharmacy inventory ledgers, and store-to-dispensary transfers.
6. **eLMIS (electronic Logistics Management Information System) Nepal:** https://undp.org
7. **Real-World Fraud Case Study (Civil Service Hospital CIAA Investigation):** https://thehimalayantimes.com

# Core Research & Deliverable Tasks

### Task 1: Map the Regulatory & Paperwork Lifecycle
Extract the exact lifecycle of a government hospital medicine purchase in Nepal—from demand forecasting to final supplier payment—and list every required document/form:
- Pre-qualification & Bidding (e.g., Manufacturer's Authorization, WHO-GMP, PAN/VAT, Tax Clearance, Bid Security).
- Delivery & Inspection (e.g., VAT Invoice, Delivery Challan, Batch/Expiry Certificates, **Dakhila Pratibedan / Store Entry Report**).
- Dispensing & Reconciliation (e.g., Prescription logs, Store-to-Dispensary transfer vouchers, Trial Balance reports).

### Task 2: Identify Vulnerability Points & Design Automated Fraud Controls
Map each real-world corruption vector in Nepal's hospital pharmacies to a strict software-enforced control:
1. **Ghost Deliveries (Fake Billing without Physical Stock):** Design a Tri-Party Goods Receipt workflow (Storekeeper + Pharmacist + Inspection Committee) requiring batch barcode/QR scans, photo evidence, and cryptographic/OTP sign-offs before generating a *Dakhila Pratibedan* or unlocking payment approval.
2. **Artificial "Out-of-Stock" Scams (Private Pharmacy Kickbacks):** Design a real-time sync between the Central Store, Outpatient Dispensary, and a Patient-Facing Public Stock Lookup. Trigger automatic discrepancy flags if a pharmacist marks a prescribed drug "Out of Stock" while the system shows available batch inventory.
3. **Commission & Price Inflation:** Cross-check tender unit prices against Department of Drug Administration (DDA) Maximum Retail Prices (MRP) and historical Bolpatra e-GP winning bids.
4. **Deliberate Hoarding / Expiry Wastage:** Implement FEFO (First-Expired, First-Out) tracking and automated alerts at 180, 90, and 30 days prior to expiry.
5. **Skipped Physical Audits:** Build a randomized cycle-count / spot-audit module that compares digital ledger balances against physical shelf counts and generates an audit-ready Trial Balance report aligned with the Office of the Auditor General (OAG) format.

### Task 3: Output Technical Specifications
Produce the following artifacts in structured Markdown:
1. **Domain Glossary (English & Nepali Terms):** Map local government terms (e.g., *Dakhila Pratibedan*, *Mag Faram*, *Kharcha Faram*, *Bolpatra*, *Bikram Sambat* fiscal quarters) to system entities.
2. **Entity-Relationship Diagram (ERD) / Database Schema (SQL or Prisma):** Include tables for Tenders, Purchase Orders, Suppliers, Batches (Lot #, Mfg Date, Exp Date, DDA MRP, Tender Price), Goods Receipts (with multi-party approvals & media hashes), Dispensary Transfers, Prescriptions, Stock Discrepancy Alerts, and Citizen Whistleblower Reports.
3. **State Machines:** Define strict status transitions for `PurchaseOrder -> GoodsReceipt -> PaymentApproval` and `Prescription -> DispenseOrStockoutFlag` so no step can be bypassed in code.
4. **Integration & Localization Strategy:** Define CSV/REST API adapters to import/export data with **eLMIS**, plus requirements for **offline-first syncing** and **Bikram Sambat (BS) / Gregorian (AD)** dual-date handling.

# Constraints
- Do not invent Nepali legal provisions; cite the exact section or guideline from the provided sources wherever possible.
- Prioritize tamper-evident audit logs (append-only event logs) so hospital admins or pharmacy staff cannot silently edit historical stock or invoice records.
