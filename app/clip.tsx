"use client";

import { useEffect, useState } from "react";

/** A short GIF of the app at work. Visitors who ask their device for less motion get a still frame instead. */
export default function Clip({ name, alt, width, height }: { name: string; alt: string; width: number; height: number }) {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)"), f = () => setStill(m.matches);
    f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/clips/${name}${still ? "-poster.png" : ".gif"}`} width={width} height={height} alt={alt} loading="lazy" decoding="async" className="clip" />;
}
