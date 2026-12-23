/**
 * Configuração central do site.
 *
 * - brandName: nome da marca. Troque aqui e tudo se atualiza.
 * - contactUrl: defina NEXT_PUBLIC_CONTACT_URL (ex.: um formulário ou link de agenda).
 *   Enquanto não estiver definido, o botão aponta para a própria seção de contato.
 * - socials: redes sociais. Vazio por padrão; adicione quando existirem.
 */
export const site = {
  brandName: "Huebry",
  description:
    "Design, desenvolvimento e experiências digitais com propósito.",
  signature: "crie. desenvolva. explore.",
  contactUrl: process.env.NEXT_PUBLIC_CONTACT_URL || "#contato",
  socials: [] as { label: string; href: string }[],
  nav: [
    { label: "Sobre", href: "#sobre" },
    { label: "Serviços", href: "#servicos" },
    { label: "Processo", href: "#processo" },
  ],
};
