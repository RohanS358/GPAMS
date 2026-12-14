/** B-82: where an approved case with a confirmed flag can go next. Only the department's joint role is written in the
 * guideline; the other two are our reading of who acts on a confirmed finding (inferred). */
export const ESCALATE = {
  dohs: { en: "Department of Health Services", why: "Joint monitoring with the ministry (MoHP guideline 2081 (ञ))" },
  province: { en: "Provincial health ministry", why: "Line ministry for provincial and local facilities (our reading)" },
  oag: { en: "Office of the Auditor General", why: "For its audit of the facility's accounts (our reading)" },
} as const;
export type EscalateTo = keyof typeof ESCALATE;
