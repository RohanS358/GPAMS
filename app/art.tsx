// The small illustrations (public/art/*.webp), cut from one sheet. Decorative: the words beside them carry the meaning.
export type ArtName = "upload" | "scan" | "price" | "flag" | "hib" | "overpriced" | "audit" | "free" | "expired" | "report" | "team" | "verified";

export default function Art({ name, size = 140, className = "" }: { name: ArtName; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/art/${name}.webp`} alt="" aria-hidden="true" width={size} height={Math.round(size * 0.88)} loading="lazy" decoding="async" className={`art ${className}`} />;
}
