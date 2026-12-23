import { ArrowUpRight } from "lucide-react";
import BrandMark from "@/components/ui/BrandMark";
import { site } from "@/data/site";

export default async function Footer() {
  "use cache";
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#050605] text-ivory">
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)] pb-10 pt-16">
        <div className="grid gap-12 border-b border-ivory/15 pb-16 md:grid-cols-12">
          <div className="md:col-span-6">
            <a href="#topo" className="inline-flex items-center gap-3">
              <BrandMark className="h-8 w-8 text-sage" />
              <span className="text-lg font-medium tracking-[.16em]">{site.brandName}</span>
            </a>
            <p className="mt-7 max-w-sm font-editorial text-3xl italic leading-tight text-sage">{site.signature}</p>
          </div>
          <div className="md:col-span-3">
            <p className="mb-5 font-label text-[10px] uppercase tracking-[.2em] text-ivory/40">Explore</p>
            <ul className="flex flex-col gap-3 text-sm text-ivory/65">
              {site.nav.map((item) => <li key={item.href}><a href={item.href} className="transition-colors hover:text-sage">{item.label}</a></li>)}
              <li><a href="#contato" className="transition-colors hover:text-sage">Contato</a></li>
            </ul>
          </div>
          <div className="md:col-span-3">
            <p className="mb-5 font-label text-[10px] uppercase tracking-[.2em] text-ivory/40">Vamos conversar?</p>
            <a href={site.contactUrl} className="group inline-flex items-center gap-2 text-sm text-ivory/70 transition-colors hover:text-sage">
              Entre em contato <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
            </a>
          </div>
        </div>
        <div className="flex flex-col gap-3 pt-6 text-[10px] uppercase tracking-[.16em] text-ivory/35 sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} {site.brandName}. Todos os direitos reservados.</span>
          <a href="#topo" className="transition-colors hover:text-ivory">Voltar ao topo ↑</a>
        </div>
      </div>
    </footer>
  );
}
