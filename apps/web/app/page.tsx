import { Pixelify_Sans } from "next/font/google";
import { components } from "@/registry";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LandingGutter } from "@/components/landing/landing-frame";
import { Features } from "@/components/landing/features";
import { Testimonials } from "@/components/landing/testimonials";
import { Cta } from "@/components/landing/cta";
import { FeaturedProvider } from "@/components/landing/featured-context";
import { HeroButtons } from "@/components/landing/hero-buttons";
import { StageLive } from "@/components/landing/stage-live";
import { MotionLogo, ReactLogo, ShadcnLogo, TailwindLogo } from "@/components/landing/stack-logos";
import s from "@/components/landing/home.module.css";

// Only the "oss" badge uses it.
const pixel = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-pixel",
  display: "swap",
});

const count = Object.keys(components).length;

export default function Home() {
  return (
    <div
      data-route-home
      className="relative min-h-screen w-full overflow-x-hidden bg-docs-surface text-foreground selection:bg-zinc-200 dark:selection:bg-zinc-800"
    >
      <SiteHeader />

      <main className={`${s.root} ${pixel.variable}`}>
        <section className={s.hero} aria-labelledby="hero-heading">
          <a
            href="https://vercel.com/open-source-program"
            target="_blank"
            rel="noreferrer"
            className={s.eyebrow}
          >
            <b>oss</b>
            backed by the Vercel OSS program
          </a>
          <h1 id="hero-heading">
            The component library <br className={s.br} />
            for polished interfaces.
          </h1>
          <p className={s.lede}>
            {count} animated components for{" "}
            <span className={`${s.chip} ${s.tSky}`}>
              <ReactLogo className={`${s.logo} ${s.lReact}`} />
              React
            </span>
            , styled with{" "}
            <span className={`${s.chip} ${s.tLilac}`}>
              <TailwindLogo className={`${s.logo} ${s.lTailwind}`} />
              Tailwind
            </span>{" "}
            and moved with{" "}
            <span className={`${s.chip} ${s.tLemon}`}>
              <MotionLogo className={`${s.logo} ${s.logoWide} ${s.lMotion}`} />
              Motion
            </span>
            . Install with the{" "}
            <span className={`${s.chip} ${s.tGrey}`}>
              <ShadcnLogo className={s.logo} />
              shadcn
            </span>{" "}
            CLI and own every line.
          </p>
          <FeaturedProvider>
            <HeroButtons className={s.actions} />
          </FeaturedProvider>
        </section>

        <div className={s.stageWrap}>
          <StageLive />
        </div>
      </main>

      <LandingGutter>
        <Features />
        <Testimonials />
        <Cta />
      </LandingGutter>

      <SiteFooter />
    </div>
  );
}
