"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { services } from "@/data/services";

/** Representação visual de cada serviço, em SVG e CSS com acabamento translúcido. */
function ServiceVisual({ index }: { index: number }) {
  if (index === 0) {
    // Janelas de navegador em perspectiva, sobrepostas.
    return (
      <div className="relative h-full w-full" style={{ perspective: "1000px" }}>
        {[
          { x: "6%", y: "16%", w: "62%", h: "58%", rx: -14, ry: 16, o: 0.5 },
          { x: "30%", y: "36%", w: "60%", h: "52%", rx: -8, ry: -10, o: 0.8 },
        ].map((win, i) => (
          <div
            key={i}
            className="absolute rounded-xl border border-ivory/25 bg-ivory/[0.07] shadow-[0_18px_40px_rgb(60_50_30/.12)] backdrop-blur-sm"
            style={{
              left: win.x,
              top: win.y,
              width: win.w,
              height: win.h,
              opacity: win.o,
              transform: `rotateX(${win.rx}deg) rotateY(${win.ry}deg)`,
            }}
          >
            <div className="flex items-center gap-1.5 border-b border-ivory/20 px-3 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-sage/70" />
              <span className="h-1.5 w-1.5 rounded-full bg-ivory/30" />
              <span className="h-1.5 w-1.5 rounded-full bg-ivory/30" />
            </div>
            <div className="space-y-2.5 p-4">
              <div className="h-2 w-2/3 rounded-full bg-ivory/25" />
              <div className="h-2 w-1/2 rounded-full bg-ivory/15" />
              <div className="mt-4 h-12 rounded-lg bg-gradient-to-br from-sage/40 to-olive/30" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (index === 1) {
    // Blocos geométricos modulares, conectados.
    const cells = [
      [0, 0, 1], [1, 0, 0], [2, 0, 1],
      [0, 1, 0], [1, 1, 1], [2, 1, 0],
      [0, 2, 1], [1, 2, 0], [2, 2, 1],
    ];
    const ox = 50;
    const oy = 30;
    return (
      <svg viewBox="0 0 320 340" className="h-full w-full" aria-hidden="true">
        <g stroke="#a4aa91" strokeOpacity="0.35" strokeWidth="1">
          {[0, 1, 2, 3].map((k) => (
            <line key={`h${k}`} x1={ox} y1={oy + k * 90} x2={ox + 270} y2={oy + k * 90} />
          ))}
          {[0, 1, 2, 3].map((k) => (
            <line key={`v${k}`} x1={ox + k * 90} y1={oy} x2={ox + k * 90} y2={oy + 270} />
          ))}
        </g>
        {cells.map(([c, r, filled]) => (
          <rect
            key={`${c}-${r}`}
            x={ox + c * 90 + 8}
            y={oy + r * 90 + 8}
            width={74}
            height={74}
            rx={14}
            fill={filled ? "#7d8a50" : "none"}
            fillOpacity={filled ? 0.45 : 0}
            stroke="#b4c09a"
            strokeOpacity={filled ? 0.55 : 0.3}
          />
        ))}
        <circle cx={ox + 135} cy={oy + 135} r="5" fill="#b4c09a" />
      </svg>
    );
  }

  // Formas orgânicas interconectadas, translúcidas.
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="orgA" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#e6ead4" stopOpacity="0.8" />
          <stop offset="60%" stopColor="#7d8a50" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#3a4426" stopOpacity="0.6" />
        </radialGradient>
        <radialGradient id="orgB" cx="60%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#c6d3a4" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#505A3D" stopOpacity="0.4" />
        </radialGradient>
      </defs>
      <path d="M70 150 C 110 90, 190 90, 230 150" fill="none" stroke="#b4c09a" strokeOpacity="0.4" strokeWidth="1" />
      <path d="M90 200 C 130 240, 180 240, 210 190" fill="none" stroke="#b4c09a" strokeOpacity="0.4" strokeWidth="1" />
      <ellipse cx="120" cy="140" rx="62" ry="52" fill="url(#orgA)" />
      <ellipse cx="185" cy="175" rx="50" ry="60" fill="url(#orgB)" />
      <circle cx="210" cy="100" r="24" fill="url(#orgA)" opacity="0.8" />
      <circle cx="95" cy="222" r="14" fill="#b4c09a" fillOpacity="0.5" />
    </svg>
  );
}

export default function Services() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const visualIndex = openIndex ?? 0;
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section id="servicos" className="relative overflow-hidden bg-graphite py-28 text-ivory md:py-40">
      <div aria-hidden="true" className="services-orb" />
      <div className="relative mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <SectionHeading eyebrow="" title="Boas ideias merecem crescer." description="Do primeiro esboço à experiência final, construímos cada etapa com intenção." />

            <div className="relative mt-12 aspect-[4/3] w-full overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={visualIndex}
                  className="absolute inset-0"
                  initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35, ease }}
                >
                  <ServiceVisual index={visualIndex} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="md:col-span-6 md:col-start-7">
            <ul className="border-t border-ivory/20">
              {services.map((service, index) => {
                const isOpen = openIndex === index;
                const panelId = `servico-painel-${index}`;
                return (
                  <li
                    key={service.title}
                    className={`border-b transition-colors duration-300 ${isOpen ? "border-sage" : "border-ivory/20"}`}
                  >
                    <Reveal delay={index * 100}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenIndex(isOpen ? null : index)}
                        className="group flex w-full items-start justify-between gap-6 py-7 text-left"
                      >
                        <div>
                          <div className="mb-3 font-label text-[10px] tracking-[.2em] text-sage">0{index + 1}</div>
                          <h3 className={`text-2xl tracking-tight transition-colors duration-300 ${isOpen ? "text-sage" : "text-ivory"}`}>
                            {service.title}
                          </h3>
                          <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory/50">{service.items.join(" · ")}</p>
                        </div>
                        <ArrowUpRight
                          aria-hidden="true"
                          className={`mt-2 h-5 w-5 shrink-0 transition-all duration-300 ${
                            isOpen ? "rotate-90 text-sage" : "text-ivory/40 group-hover:text-sage"
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={panelId}
                            key="panel"
                            initial={reduce ? false : { height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={reduce ? undefined : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease }}
                            className="overflow-hidden"
                          >
                            <p className="max-w-md pb-7 text-base leading-relaxed text-ivory/75">{service.detail}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Reveal>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
