"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { processSteps } from "@/data/process";

const stages = [
  { label: "Semente", stage: 0 },
  { label: "Raízes", stage: 1 },
  { label: "Crescimento", stage: 2 },
  { label: "Florescimento", stage: 3 },
] as const;

/** Planta em quatro estágios, desenhada no estilo da referência: folhas
 *  verdes e brilhantes sobre um montinho de terra. */
function PlantStage({ stage }: { stage: number }) {
  const leaf = `url(#leafGlass-${stage})`;
  const stem = "#7d8a50";
  return (
    <svg viewBox="0 0 200 240" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`leafGlass-${stage}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c6d3a4" />
          <stop offset="50%" stopColor="#8fa05c" />
          <stop offset="100%" stopColor="#505A3D" />
        </linearGradient>
      </defs>

      {/* Montinho de terra */}
      <path
        d="M44 226 C 60 210, 82 206, 100 207 C 118 206, 140 210, 156 226 Z"
        fill="#6b5444"
      />

      {/* Estágio 1: broto curvado saindo da terra */}
      {stage === 0 && (
        <path
          d="M100 212 C 100 196, 98 184, 92 178 C 84 170, 74 174, 78 184"
          fill="none"
          stroke={stem}
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}

      {/* Estágio 2: duas folhinhas */}
      {stage === 1 && (
        <g>
          <path d="M100 212 C 100 196, 102 182, 98 170" fill="none" stroke={stem} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M100 176 C 86 164, 74 160, 70 150 C 84 146, 96 156, 100 176 Z" fill={leaf} />
          <path d="M99 170 C 110 158, 120 150, 128 140 C 136 152, 122 168, 99 170 Z" fill={leaf} />
        </g>
      )}

      {/* Estágio 3: caule mais alto e quatro folhas */}
      {stage === 2 && (
        <g>
          <path d="M100 212 L100 150" fill="none" stroke={stem} strokeWidth="4" strokeLinecap="round" />
          <path d="M100 162 C 80 156, 62 140, 58 112 C 84 110, 102 132, 100 162 Z" fill={leaf} />
          <path d="M100 150 C 116 140, 136 124, 142 96 C 118 98, 102 118, 100 150 Z" fill={leaf} />
        </g>
      )}

      {/* Estágio 4: planta desenvolvida, com folhas abertas */}
      {stage === 3 && (
        <g>
          <path d="M100 212 L100 84" fill="none" stroke={stem} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M100 186 C 78 182, 60 168, 56 146 C 80 150, 98 164, 100 186 Z" fill={leaf} />
          <path d="M100 176 C 122 172, 140 158, 144 136 C 120 140, 102 154, 100 176 Z" fill={leaf} />
          <path d="M100 142 C 82 138, 74 122, 76 100 C 94 106, 102 122, 100 142 Z" fill={leaf} />
          <path d="M100 130 C 118 124, 124 108, 126 86 C 108 92, 100 108, 100 130 Z" fill={leaf} />
          <path d="M100 88 C 92 74, 94 60, 102 48 C 108 62, 106 76, 100 88 Z" fill={leaf} />
        </g>
      )}
    </svg>
  );
}

/** Cada planta surge aos poucos conforme o scroll avança por sua faixa. */
function GrowStage({
  progress,
  start,
  reduce,
  children,
}: {
  progress: MotionValue<number>;
  start: number;
  reduce: boolean | null;
  children: React.ReactNode;
}) {
  const grow = useTransform(progress, [start, start + 0.25], [0, 1]);
  const scale = useTransform(grow, [0, 1], [0.55, 1]);
  const y = useTransform(grow, [0, 1], [24, 0]);
  return (
    <motion.div
      className="h-full w-full origin-bottom"
      style={
        reduce
          ? undefined
          : { opacity: grow, scale, y }
      }
    >
      {children}
    </motion.div>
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
                      <GrowStage
                        progress={scrollYProgress}
                        start={index * 0.2}
                        reduce={reduce}
                      >
                        <PlantStage stage={stages[index].stage} />
                      </GrowStage>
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
