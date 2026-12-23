"use client";

import { useEffect, useRef } from "react";

const LEAF_COUNT = 14;

// Valores fixos (sem Math.random) para servidor e cliente gerarem o mesmo HTML.
const leaves = Array.from({ length: LEAF_COUNT }, (_, i) => {
  const seed = ((i + 1) * 9301) % 233280;
  const r = (k: number) => ((seed * (k + 3)) % 1000) / 1000;
  return {
    left: r(1) * 100,
    size: 14 + r(2) * 16,
    // Profundidade: folhas maiores/mais próximas se movem mais rápido.
    depth: 0.3 + r(3) * 0.7,
    phase: r(4) * 1000,
    rotate: r(5) * 360,
    startTop: r(6) * 100,
    tone: r(7) > 0.5 ? "text-sage" : "text-mineral",
  };
});

/**
 * Folhas que caem conforme a página rola, em camadas de profundidade.
 * Com prefers-reduced-motion, as folhas ficam fora da tela.
 */
export default function FallingLeaves() {
  const refs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      const travel = window.innerHeight + 120;
      const y = window.scrollY;

      leaves.forEach((leaf, i) => {
        const el = refs.current[i];
        if (!el) return;

        const fall = (leaf.startTop / 100) * travel + y * leaf.depth * 0.6;
        const top = (fall % travel) - 60;
        const drift = Math.sin(y * 0.002 + leaf.phase) * 24;
        const angle = leaf.rotate + y * 0.08 * leaf.depth;

        el.style.transform = `translate3d(${drift.toFixed(1)}px, ${top.toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;
      });
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {leaves.map((leaf, i) => (
        <span
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`absolute left-0 top-0 opacity-[0.28] will-change-transform ${leaf.tone}`}
          style={{
            left: `${leaf.left}%`,
            width: leaf.size,
            height: leaf.size,
            transform: "translate3d(0, -200px, 0)",
          }}
        >
          <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
            <path d="M20.5 3.5C12 3 6 7 4.5 14.5c-.3 1.6-.2 3 .1 4.2 1.2.3 2.6.4 4.2.1C16.8 17.5 21 11.5 20.5 3.5Z" />
            <path
              d="M3 21c3-5 6-8 10-11"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        </span>
      ))}
    </div>
  );
}
