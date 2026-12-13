"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useTheme } from "next-themes";
import { useLocale } from "@/components/Providers";
import { useHydrated } from "@/lib/use-hydrated";
import { RiseText } from "./Reveal";

export type HeroScent = {
  slug: string;
  name: string;
  nameEn: string;
  tagline: string;
  color: string;
  image: string;
  detail: string | null;
};

export function Hero({ scents }: { scents: HeroScent[] }) {
  const { locale, t } = useLocale();
  const { resolvedTheme } = useTheme();
  const hydrated = useHydrated();
  const dark = hydrated ? resolvedTheme !== "light" : true;
  const [i, setI] = useState(0);
  const scent = scents[i] ?? {
    slug: "",
    name: t.footer.brand,
    nameEn: "Lumira",
    tagline: "",
    color: "#d9822b",
    image: "/products/amber-studio.webp",
    detail: null,
  };
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start start", "end start"],
  });
  const mainY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const detailY = useTransform(scrollYProgress, [0, 1], ["0%", "-28%"]);
  // Gentle tilt toward the pointer
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [3, -3]), {
    stiffness: 80,
    damping: 20,
  });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), {
    stiffness: 80,
    damping: 20,
  });
  const dx = useSpring(useTransform(mx, [-0.5, 0.5], [18, -18]), {
    stiffness: 60,
    damping: 18,
  });
  const dy = useSpring(useTransform(my, [-0.5, 0.5], [14, -14]), {
    stiffness: 60,
    damping: 18,
  });

  return (
    <section ref={section} className="relative isolate overflow-hidden">
      {/* Coloured glow that follows the chosen scent */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        animate={{
          background: `radial-gradient(60% 55% at ${locale === "ar" ? "30%" : "70%"} 52%, ${scent.color}${dark ? "38" : "40"} 0%, transparent 70%)`,
        }}
        transition={{ duration: 1.2 }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.5] dark:opacity-[0.35]"
        style={{
          background:
            "repeating-radial-gradient(circle at 70% 120%, transparent 0 38px, var(--line) 39px 40px)",
          maskImage: "radial-gradient(70% 60% at 70% 90%, black, transparent)",
        }}
      />

      <div className="mx-auto grid min-h-[calc(100svh-6.5rem)] max-w-[1440px] items-center gap-6 px-5 pb-10 md:grid-cols-[1fr_1.05fr] md:px-10">
        <div className="relative z-10 order-2 flex flex-col gap-7 md:order-1">
          <motion.p
            className="eyebrow"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
          >
            {t.hero.eyebrow}
          </motion.p>
          <h1 className="font-display text-[clamp(3.1rem,7.4vw,7.6rem)] leading-[0.95] [html[lang=ar]_&]:leading-[1.25]">
            <RiseText text={t.hero.title} className="block" />
            <RiseText
              text={t.hero.titleAccent}
              className="block text-accent"
              delay={0.25}
            />
          </h1>
          <motion.p
            className="max-w-md text-lg text-muted"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {t.hero.body}
          </motion.p>

          {scents.length > 0 && (
            <motion.div
              className="flex flex-col gap-4"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.75, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="text-sm text-muted">{t.hero.choose}</span>
              <div
                className="flex flex-wrap gap-2"
                role="radiogroup"
                aria-label={t.hero.choose}
              >
                {scents.map((s, idx) => (
                  <button
                    key={s.slug}
                    type="button"
                    role="radio"
                    aria-checked={idx === i}
                    onClick={() => setI(idx)}
                    className={`group flex h-11 items-center gap-3 rounded-full border ps-1.5 pe-4 transition-all duration-500 ${
                      idx === i
                        ? "border-ink bg-ink text-bg"
                        : "border-line-strong hover:border-ink"
                    }`}
                  >
                    <span
                      className="size-8 rounded-full shadow-[inset_0_-6px_10px_rgba(0,0,0,0.25),inset_0_4px_8px_rgba(255,255,255,0.35)]"
                      style={{ background: s.color }}
                    />
                    <span className="text-[0.95rem]">{s.name}</span>
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={scent.slug}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.45 }}
                  className="font-display text-xl text-ink-2 italic [html[lang=ar]_&]:not-italic"
                >
                  {scent.tagline}
                </motion.p>
              </AnimatePresence>
            </motion.div>
          )}

          <motion.div
            className="flex flex-wrap gap-3 pt-2"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link
              href={
                scent.slug
                  ? `/${locale}/product/${scent.slug}`
                  : `/${locale}/shop`
              }
              className="btn btn-primary"
            >
              {scent.slug ? scent.name : t.hero.cta}
              <Arrow />
            </Link>
            {scent.slug && (
              <Link href={`/${locale}/shop`} className="btn btn-ghost">
                {t.hero.cta}
              </Link>
            )}
          </motion.div>
        </div>

        <div
          className="relative order-1 h-[62svh] [perspective:1400px] md:order-2 md:h-[min(84svh,860px)]"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            mx.set((e.clientX - r.left) / r.width - 0.5);
            my.set((e.clientY - r.top) / r.height - 0.5);
          }}
          onPointerLeave={() => {
            mx.set(0);
            my.set(0);
          }}
        >
          {/* Main photo in the brand arch */}
          <motion.div
            className="absolute inset-y-[3%] start-[8%] end-[4%] md:start-[12%] md:end-[6%]"
            style={{ y: mainY, rotateX: rx, rotateY: ry }}
          >
            <motion.div
              className="h-full w-full"
              initial={{ opacity: 0, translateY: 40 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{
                duration: 1.6,
                delay: 0.15,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <div className="relative h-full w-full overflow-hidden rounded-t-[999px] bg-bg-2 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.55)]">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={scent.image}
                    className="absolute inset-0"
                    initial={{ clipPath: "inset(100% 0 0 0)" }}
                    animate={{ clipPath: "inset(0% 0 0 0)" }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
                  >
                    <motion.div
                      className="absolute inset-0"
                      initial={{ scale: 1.18 }}
                      animate={{ scale: 1.04 }}
                      transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <Image
                        src={scent.image}
                        alt={scent.name}
                        fill
                        priority
                        sizes="(min-width: 768px) 50vw, 90vw"
                        className="object-cover object-[50%_60%]"
                      />
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
                <div className="pointer-events-none absolute inset-0 rounded-t-[999px] ring-1 ring-inset ring-white/10" />
              </div>
            </motion.div>
          </motion.div>

          {/* Gold arch outline, offset like the brand mark */}
          <svg
            aria-hidden
            viewBox="0 0 400 560"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-y-0 start-[4%] end-0 h-full w-[92%] text-accent md:start-[8%] md:w-[88%]"
            fill="none"
          >
            <motion.path
              d="M10 560 V200 A190 190 0 0 1 390 200 V560"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: 2.4,
                ease: [0.65, 0, 0.35, 1],
                delay: 0.5,
              }}
            />
          </svg>

          {/* Detail photo floating over the corner */}
          {scent.detail && (
            <motion.div
              className="absolute bottom-[2%] start-0 w-[38%] md:bottom-[6%] md:w-[34%]"
              style={{ y: detailY, x: dx }}
            >
              <motion.div style={{ y: dy }}>
                <motion.div
                  initial={{ opacity: 0, translateY: 60 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  transition={{
                    duration: 1.4,
                    delay: 0.6,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative aspect-[4/5] overflow-hidden rounded-[2px] border-[6px] border-bg shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
                >
                  <AnimatePresence initial={false}>
                    <motion.div
                      key={scent.detail}
                      className="absolute inset-0"
                      initial={{ opacity: 0, scale: 1.1 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: 1.2,
                        delay: 0.15,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    >
                      <Image
                        src={scent.detail}
                        alt=""
                        fill
                        priority
                        sizes="(min-width: 768px) 18vw, 38vw"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            </motion.div>
          )}

          {/* Name tag */}
          <AnimatePresence mode="wait">
            <motion.div
              key={scent.slug}
              className="absolute end-0 top-[12%] flex items-center gap-3 rounded-full bg-bg/80 py-2 ps-2 pe-5 backdrop-blur-md md:end-[2%]"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <span
                className="size-7 rounded-full shadow-[inset_0_-5px_8px_rgba(0,0,0,0.25),inset_0_3px_6px_rgba(255,255,255,0.35)]"
                style={{ background: scent.color }}
              />
              <span className="font-display text-lg">{scent.name}</span>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export function Arrow({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} rtl:-scale-x-100`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden
    >
      <path d="M4 12h16M14 6l6 6-6 6" />
    </svg>
  );
}
