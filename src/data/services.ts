import { PenTool, Code2, Sparkles, type LucideIcon } from "lucide-react";

export type Service = {
  title: string;
  icon: LucideIcon;
  items: string[];
};

export const services: Service[] = [
  {
    title: "Web Design",
    icon: PenTool,
    items: [
      "UX/UI Design",
      "Design de interfaces",
      "Prototipação",
      "Design responsivo",
    ],
  },
  {
    title: "Desenvolvimento Web",
    icon: Code2,
    items: [
      "Sites institucionais",
      "Landing pages",
      "Aplicações web",
      "Interfaces responsivas",
    ],
  },
  {
    title: "Experiências Digitais",
    icon: Sparkles,
    items: [
      "Design systems",
      "Experiências interativas",
      "Otimização visual e funcional",
    ],
  },
];
