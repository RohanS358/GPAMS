"use client";

import { useState } from "react";

type Detector = { detect(src: ImageBitmapSource): Promise<{ rawValue: string }[]> };

/** Fills the search box from a barcode photo, where the browser can read barcodes (Chrome on Android, recent desktop Chrome). */
export default function Scan({ target }: { target: string }) {
  const [note, setNote] = useState<string | null>(null);
  const BD = (globalThis as unknown as { BarcodeDetector?: new () => Detector }).BarcodeDetector;
  if (typeof window !== "undefined" && !BD) return null;
  return (
    <label className="pill ghost">
      Scan a barcode
      <input type="file" accept="image/*" capture="environment" style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f || !BD) return;
        const found = await new BD().detect(await createImageBitmap(f)).catch(() => []);
        if (!found[0]) return setNote("No barcode found. Hold the camera steady and try again.");
        (document.getElementById(target) as HTMLInputElement).value = found[0].rawValue;
        setNote(`Read: ${found[0].rawValue}`);
      }} />
      {note && <span className="hint"> {note}</span>}
    </label>
  );
}
