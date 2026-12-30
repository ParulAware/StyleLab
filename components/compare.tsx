"use client";
import { ChevronsLeftRight } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/** The finished picture sweeps in over the original. Drag to see either one. */
export function Compare({ before, children }: { before: ReactNode; children: ReactNode }) {
  const [split, setSplit] = useState(100);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (touched) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setSplit(0); return; }
    let frame = 0, start = 0;
    const tick = (t: number) => {
      start ||= t;
      const p = Math.min(1, Math.max(0, (t - start - 250) / 1500));
      setSplit(100 * (1 - p) ** 3);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [touched]);
  return (
    <div className="compare" style={{ "--split": `${split}%` } as CSSProperties}>
      {before}
      <div className="compare-after">{children}</div>
      <span className="compare-line" aria-hidden="true"><ChevronsLeftRight size={18} strokeWidth={1.6} /></span>
      <input type="range" min={0} max={100} value={Math.round(split)} aria-label="Compare the original with the try-on"
        aria-valuetext={split < 5 ? "Try-on" : split > 95 ? "Original" : `${Math.round(split)}% original`}
        onChange={(e) => { setTouched(true); setSplit(Number(e.target.value)); }} />
    </div>
  );
}
