"use client";

import { useEffect, useRef } from "react";

/** The bill line itself, cut from the uploaded photo, so a reviewer sees the evidence (B-16). box: [ymin, xmin, ymax, xmax] 0-1000. */
export default function Crop({ src, box, label }: { src: string; box: number[]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = ref.current;
      if (!c) return;
      const [y0, x0, y1, x1] = box.map((v) => Math.min(1000, Math.max(0, v)) / 1000);
      const pad = 0.012; // a little room above and below, so the row's edges are visible
      const sx = Math.max(0, x0 - pad) * img.naturalWidth, sy = Math.max(0, y0 - pad) * img.naturalHeight;
      const sw = Math.min(1, x1 + pad) * img.naturalWidth - sx, sh = Math.min(1, y1 + pad) * img.naturalHeight - sy;
      c.width = Math.max(1, sw);
      c.height = Math.max(1, sh);
      c.getContext("2d")?.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    };
    img.src = src;
  }, [src, box]);
  return <canvas ref={ref} className="crop" role="img" aria-label={label} />;
}
