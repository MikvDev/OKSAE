/**
 * Configuração central do site.
 * Atualize os links de contato e redes sociais quando estiverem definidos.
 */
export const site = {
  brandName: "OKSAE",
  description:
    "Estúdio independente de design e desenvolvimento web. Criamos experiências digitais com clareza, personalidade e propósito.",
  signature: "ideias que criam raízes.",
  contactUrl: process.env.NEXT_PUBLIC_CONTACT_URL || "#contato",
  socials: [] as { label: string; href: string }[],
  nav: [
    { label: "Projetos", href: "#projetos" },
    { label: "Estúdio", href: "#sobre" },
    { label: "Serviços", href: "#servicos" },
  ],
};
