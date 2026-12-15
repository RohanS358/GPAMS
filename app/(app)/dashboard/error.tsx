"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <p className="card empty error" role="alert">
      The dashboard could not load its data. <button type="button" className="textlink" onClick={reset}>Try again</button>
    </p>
  );
}
