"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { processSteps } from "@/data/process";

const stages = [
  { label: "Semente", stage: 0 },
  { label: "Raízes", stage: 1 },
  { label: "Crescimento", stage: 2 },
  { label: "Florescimento", stage: 3 },
] as const;

/** Planta em quatro estágios: a mesma planta, crescendo. */
function PlantStage({ stage }: { stage: number }) {
  const glass = `url(#leafGlass-${stage})`;
  return (
    <svg viewBox="0 0 200 240" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`leafGlass-${stage}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b4c09a" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#7d8a50" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#3a4426" stopOpacity="0.9" />
        </linearGradient>
        <radialGradient id="seedGlass" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#e6ead4" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#7d8a50" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#1f2416" stopOpacity="0.95" />
        </radialGradient>
      </defs>

      {/* Solo */}
      <ellipse cx="100" cy="222" rx="70" ry="6" fill="#a4aa91" opacity="0.12" />

      {/* Semente */}
      {stage === 0 && (
        <g>
          <ellipse cx="100" cy="200" rx="18" ry="24" fill="url(#seedGlass)" stroke="#b4c09a" strokeOpacity="0.5" />
          <ellipse cx="94" cy="190" rx="5" ry="8" fill="#ffffff" opacity="0.25" />
        </g>
      )}

      {/* Raízes: semente germinando */}
      {stage === 1 && (
        <g>
          <ellipse cx="100" cy="182" rx="14" ry="19" fill="url(#seedGlass)" stroke="#b4c09a" strokeOpacity="0.5" />
          <path d="M100 196 C 98 206, 92 214, 84 226" fill="none" stroke="#a4aa91" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M100 198 C 102 208, 108 216, 118 228" fill="none" stroke="#a4aa91" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M99 204 C 96 212, 94 220, 96 232" fill="none" stroke="#a4aa91" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
        </g>
      )}

      {/* Crescimento: broto com caule e duas folhas */}
      {stage === 2 && (
        <g>
          <path d="M100 216 L100 150" fill="none" stroke="#a4aa91" strokeWidth="2" strokeLinecap="round" />
          <path d="M100 160 C 84 150, 70 140, 66 122 C 86 122, 98 138, 100 160 Z" fill={glass} stroke="#b4c09a" strokeOpacity="0.45" />
          <path d="M100 150 C 116 140, 130 130, 134 112 C 114 112, 102 128, 100 150 Z" fill={glass} stroke="#b4c09a" strokeOpacity="0.45" />
        </g>
      )}

      {/* Florescimento: planta desenvolvida, folhas abertas */}
      {stage === 3 && (
        <g>
          <path d="M100 216 L100 98" fill="none" stroke="#a4aa91" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M100 190 C 76 184, 60 170, 56 150 C 80 152, 96 166, 100 190 Z" fill={glass} stroke="#b4c09a" strokeOpacity="0.45" />
          <path d="M100 190 C 124 184, 140 170, 144 150 C 120 152, 104 166, 100 190 Z" fill={glass} stroke="#b4c09a" strokeOpacity="0.45" />
          <path d="M100 160 C 80 150, 74 132, 78 110 C 96 120, 102 140, 100 160 Z" fill={glass} stroke="#b4c09a" strokeOpacity="0.45" />
          <path d="M100 150 C 120 140, 126 122, 122 100 C 104 110, 98 130, 100 150 Z" fill={glass} stroke="#b4c09a" strokeOpacity="0.45" />
          <circle cx="100" cy="88" r="9" fill="url(#seedGlass)" stroke="#b4c09a" strokeOpacity="0.5" />
        </g>
      )}
    </svg>
  );
}

export default function ProcessGrowth() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);

  // Progresso acompanha o scroll do visitante (sem loop automático).
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.75", "end 0.6"],
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    setActive(Math.min(3, Math.floor(value * 4)));
  });

  const shown = reduce ? 3 : active;

  return (
    <section
      id="processo"
      ref={ref}
      className="relative overflow-hidden bg-graphite py-28 text-ivory md:py-36"
    >
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-5">
            <p className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral">
              Do briefing ao ar
            </p>
            <h2 className="text-[length:var(--text-h2)] uppercase tracking-[0.02em]">
              Nosso processo
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-ivory/50">
            Um caminho colaborativo, transparente e pensado para chegar ao que realmente importa.
          </p>
        </div>

        <div className="relative mt-16">
          {/* Linha horizontal (desktop) com marcadores em cada etapa */}
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-ivory/15 md:block" aria-hidden="true">
            <motion.div
              className="h-px origin-left bg-sage"
              style={{ scaleX: reduce ? 1 : scrollYProgress }}
            />
          </div>
          <div className="pointer-events-none absolute left-0 right-0 top-6 hidden -translate-y-1/2 grid-cols-4 gap-6 md:grid" aria-hidden="true">
            {processSteps.map((step, index) => (
              <span
                key={step.number}
                className={`mx-auto block h-[15px] w-[15px] rounded-full border transition-colors duration-500 ${
                  index <= shown ? "border-sage bg-sage" : "border-ivory/30 bg-graphite"
                }`}
              />
            ))}
          </div>

          {/* Linha vertical (mobile) */}
          <div className="absolute bottom-0 left-[7px] top-0 w-px bg-ivory/15 md:hidden" aria-hidden="true">
            <motion.div
              className="w-px origin-top bg-sage"
              style={{ scaleY: reduce ? 1 : scrollYProgress }}
            />
          </div>

          <ol className="relative grid gap-14 pl-8 md:grid-cols-4 md:gap-6 md:pl-0">
            {processSteps.map((step, index) => {
              const isActive = index === shown;
              const isPast = index < shown;
              const offset = index % 2 === 1 ? "md:mt-14" : "";
              return (
                <li key={step.number} className={`relative ${offset}`}>
                  {/* Marcador na linha (mobile) */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-8 top-1.5 h-[15px] w-[15px] rounded-full border transition-colors duration-500 md:hidden ${
                      isPast || isActive ? "border-sage bg-sage" : "border-ivory/30 bg-graphite"
                    }`}
                  />

                  <motion.article
                    initial={false}
                    animate={{
                      opacity: isActive ? 1 : isPast ? 0.7 : 0.35,
                    }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col"
                  >
                    <span className="font-label text-xs text-sage">
                      {step.number} <span className="text-ivory/25">/ 04</span>
                    </span>
                    <span className="mt-3 font-label text-[10px] uppercase tracking-[0.2em] text-mineral">
                      {stages[index].label}
                    </span>
                    <h3 className="mt-2 text-2xl">{step.title}</h3>
                    <p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory/55">
                      {step.description}
                    </p>

                    <div className="mx-auto mt-8 h-56 w-44">
                      <motion.div
                        className="h-full w-full"
                        initial={false}
                        animate={{
                          opacity: isActive ? 1 : isPast ? 0.75 : 0.25,
                          scale: reduce ? 1 : isActive ? 1 : 0.94,
                        }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <PlantStage stage={stages[index].stage} />
                      </motion.div>
                    </div>
                  </motion.article>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
