// The 18 synthetic test bills in public/samples (made-up supplier and buyer). `flags` is what the rules should find on each.
export type Sample = { id: string; lines: number; flags: string[]; photo: boolean };
export const SAMPLES: Sample[] = [
 {
  "id": "S01",
  "lines": 12,
  "flags": [
   "price_above_reference",
   "short_shelf_life"
  ],
  "photo": true
 },
 {
  "id": "S02",
  "lines": 4,
  "flags": [
   "price_below_estimate"
  ],
  "photo": false
 },
 {
  "id": "S03",
  "lines": 3,
  "flags": [
   "missing_batch_or_expiry"
  ],
  "photo": false
 },
 {
  "id": "S04",
  "lines": 3,
  "flags": [
   "missing_batch_or_expiry"
  ],
  "photo": true
 },
 {
  "id": "S05",
  "lines": 2,
  "flags": [
   "short_shelf_life"
  ],
  "photo": false
 },
 {
  "id": "S06",
  "lines": 1,
  "flags": [
   "split_purchase"
  ],
  "photo": false
 },
 {
  "id": "S07",
  "lines": 1,
  "flags": [
   "split_purchase"
  ],
  "photo": false
 },
 {
  "id": "S08",
  "lines": 1,
  "flags": [
   "split_purchase"
  ],
  "photo": true
 },
 {
  "id": "S09",
  "lines": 2,
  "flags": [
   "not_registered"
  ],
  "photo": false
 },
 {
  "id": "S10",
  "lines": 2,
  "flags": [
   "price_above_reference"
  ],
  "photo": false
 },
 {
  "id": "S11",
  "lines": 3,
  "flags": [
   "missing_batch_or_expiry",
   "price_above_reference"
  ],
  "photo": false
 },
 {
  "id": "S12",
  "lines": 3,
  "flags": [
   "recalled_batch"
  ],
  "photo": false
 },
 {
  "id": "S13",
  "lines": 3,
  "flags": [],
  "photo": true
 },
 {
  "id": "S14",
  "lines": 4,
  "flags": [],
  "photo": false
 },
 {
  "id": "S15",
  "lines": 2,
  "flags": [],
  "photo": false
 },
 {
  "id": "S16",
  "lines": 3,
  "flags": [],
  "photo": false
 },
 {
  "id": "S17",
  "lines": 3,
  "flags": [],
  "photo": false
 },
 {
  "id": "S18",
  "lines": 2,
  "flags": [],
  "photo": true
 }
];
