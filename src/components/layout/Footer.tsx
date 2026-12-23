import BrandMark from "@/components/ui/BrandMark";
import { site } from "@/data/site";

export default async function Footer() {
  "use cache";
  const year = new Date().getFullYear();

  return (
    <footer className="bg-graphite text-ivory">
      <div className="mx-auto flex max-w-[var(--container-width)] flex-col gap-10 px-[var(--page-padding)] py-16 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-7 w-7 text-sage" />
            <span className="font-medium">{site.brandName}</span>
          </div>
          <p className="font-editorial text-[1.25rem] italic text-sage">
            {site.signature}
          </p>
        </div>

        <nav aria-label="Secundária">
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[var(--text-small)] text-ivory/75">
            {site.nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="hover:text-ivory">
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <a href={site.contactUrl} className="hover:text-ivory">
                Contato
              </a>
            </li>
          </ul>
        </nav>

        {site.socials.length > 0 && (
          <ul className="flex gap-6 text-[var(--text-small)] text-ivory/75">
            {site.socials.map((social) => (
              <li key={social.href}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-ivory"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-ivory/10">
        <p className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)] py-6 font-label text-[var(--text-micro)] text-mineral">
          © {year} {site.brandName}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
