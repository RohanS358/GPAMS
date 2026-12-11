import type { Field } from "@/lib/read-bill";
import type { Match } from "@/lib/hib";

/** Product rule 3: a value read with low confidence is used only after a person confirms it. */
export const usable = (f: Field<unknown> | Match): boolean => !!f && (f.confidence === "high" || !!f.confirmed);
