import { Reveal, RiseText } from "./Reveal";

export function ContentPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-16 md:px-10 md:pt-24">
      <header className="border-b border-line pb-12">
        {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
        <h1 className="font-display text-[clamp(3rem,7vw,6.5rem)] leading-[0.95] [html[lang=ar]_&]:leading-[1.3]">
          <RiseText text={title} />
        </h1>
        {intro && (
          <Reveal delay={0.15}>
            <p className="mt-6 max-w-2xl text-xl text-muted">{intro}</p>
          </Reveal>
        )}
      </header>
      <div className="pt-12">{children}</div>
    </div>
  );
}

export function Sections({ sections }: { sections: { h: string; p: string[] }[] }) {
  return (
    <div className="flex flex-col divide-y divide-line">
      {sections.map((s, i) => (
        <Reveal key={s.h} delay={i * 0.05}>
          <section className="grid gap-4 py-10 md:grid-cols-[16rem_1fr] md:gap-12">
            <h2 className="font-display text-3xl">{s.h}</h2>
            <div className="flex flex-col gap-4 text-lg text-ink-2">
              {s.p.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>
          </section>
        </Reveal>
      ))}
    </div>
  );
}
