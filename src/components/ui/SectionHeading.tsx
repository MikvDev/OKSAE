type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
};

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
}: SectionHeadingProps) {
  const alignment = align === "center" ? "text-center items-center" : "items-start";

  return (
    <header className={`flex flex-col gap-5 ${alignment}`}>
      <p className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral">
        {eyebrow}
      </p>
      <h2 className="text-[length:var(--text-h2)]">{title}</h2>
      {description && (
        <p className="max-w-xl text-mineral md:text-[1.0625rem]">{description}</p>
      )}
    </header>
  );
}
