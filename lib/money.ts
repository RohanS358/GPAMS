// B-70: money for people. `rs` is the exact figure (Indian grouping); `rsShort` fits a KPI tile without wrapping, in the
// lakh and crore words officials use (1 lakh = 1,00,000; 1 crore = 1,00,00,000). Show the exact figure beside or in a title.
export const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;
export const rsShort = (n: number) =>
  n >= 1e7 ? `Rs ${+(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `Rs ${+(n / 1e5).toFixed(1)} lakh` : rs(n);
