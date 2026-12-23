"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

type ButtonAnimatedGradientProps = {
  href: string;
  label?: string;
  external?: boolean;
  className?: string;
  compact?: boolean;
};

/**
 * Botão com gradiente deslizando no hover, nas cores da marca (oliva e sálvia).
 */
export default function ButtonAnimatedGradient({
  href,
  label = "Explore",
  external = false,
  className = "",
  compact = false,
}: ButtonAnimatedGradientProps) {
  const externalProps = external
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <motion.div
      initial="rest"
      whileHover="hover"
      whileTap="tap"
      className={`relative inline-block overflow-hidden rounded-full ${className}`}
    >
      <a
        href={href}
        {...externalProps}
        className={`relative inline-flex overflow-hidden rounded-full border border-ivory/25 font-semibold tracking-wider text-ivory transition-all duration-300 hover:border-transparent hover:text-[#f4efe6] ${
          compact ? "px-5 py-2.5 text-[var(--text-small)]" : "px-8 py-4 text-xs"
        }`}
      >
        {/* Gradiente deslizando */}
        <motion.span
          className="absolute inset-0 z-0 rounded-full bg-gradient-to-r from-[#505A3D] to-[#7d8a50]"
          variants={{
            rest: { scaleX: 0 },
            hover: { scaleX: 1 },
          }}
          style={{ originX: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Conteúdo */}
        <span className="relative z-10 flex items-center justify-center gap-2">
          <motion.span
            variants={{
              rest: { x: 4 },
              hover: { x: 0 },
            }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {label}
          </motion.span>

          <motion.span
            variants={{
              rest: { x: 0 },
              hover: { x: 8 },
            }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <ArrowRight className="size-4 shrink-0" />
          </motion.span>
        </span>
      </a>
    </motion.div>
  );
}
