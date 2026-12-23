"use client";

import { useState } from "react";
import BrandMark from "@/components/ui/BrandMark";
import LiquidGlassFilter from "@/components/ui/LiquidGlassFilter";
import { site } from "@/data/site";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-4 z-50 px-4 text-ivory">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-full focus:bg-sage focus:px-4 focus:py-2 focus:text-graphite"
      >
        Pular para o conteúdo
      </a>

      <LiquidGlassFilter />

      {/* Barra flutuante em vidro líquido */}
      <nav
        aria-label="Principal"
        className="liquid-glass mx-auto flex h-16 max-w-[var(--container-width)] items-center justify-between rounded-full pl-5 pr-2 md:pl-6"
      >
        <a href="#topo" className="flex items-center gap-3 font-medium">
          <BrandMark className="h-7 w-7 text-sage" />
          <span className="font-primary text-[0.9375rem] font-medium">{site.brandName}</span>
        </a>

        <ul className="hidden items-center gap-8 text-[var(--text-small)] md:flex">
          {site.nav.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="text-ivory/80 transition-colors hover:text-ivory"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden md:block">
          <a
            href={site.contactUrl}
            className="rounded-full bg-ivory/15 px-5 py-2 text-[var(--text-small)] font-medium text-ivory shadow-[inset_0_1px_0_rgb(241_238_229/0.25)] transition-colors hover:bg-sage hover:text-graphite"
          >
            Iniciar uma conversa
          </a>
        </div>

        <button
          type="button"
          className="mr-2 flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-ivory/10 md:hidden"
          aria-expanded={open}
          aria-controls="menu-mobile"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="relative block h-3 w-6">
            <span
              className={`absolute left-0 right-0 top-0 h-px bg-ivory transition-transform duration-[350ms] ${open ? "translate-y-1.5 rotate-45" : ""}`}
            />
            <span
              className={`absolute bottom-0 left-0 right-0 h-px bg-ivory transition-transform duration-[350ms] ${open ? "-translate-y-1.5 -rotate-45" : ""}`}
            />
          </span>
        </button>
      </nav>

      <div
        id="menu-mobile"
        hidden={!open}
        className="acrylic mx-auto mt-3 max-w-[var(--container-width)] rounded-[var(--radius-lg)] px-6 py-6 md:hidden"
      >
        <ul className="flex flex-col gap-5 text-lg">
          {site.nav.map((item) => (
            <li key={item.href}>
              <a href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href={site.contactUrl}
          onClick={() => setOpen(false)}
          className="mt-6 inline-flex rounded-full bg-sage px-6 py-3 font-medium text-graphite"
        >
          Iniciar uma conversa
        </a>
      </div>
    </header>
  );
}
