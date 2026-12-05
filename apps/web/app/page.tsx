import Link from "next/link";
import { Pixelify_Sans } from "next/font/google";
import { components, type ComponentMetadata } from "@/registry";
import { previewMedia, type PreviewMedia } from "@/components/landing/preview-media";
import { SiteHeader } from "@/components/site-header";
import { LandingGutter } from "@/components/landing/landing-frame";
import { Features } from "@/components/landing/features";
import { Testimonials } from "@/components/landing/testimonials";
import { CustomWorkCta } from "@/components/landing/custom-work-cta";
import { Footer } from "@/components/footer";
import { FeaturedProvider } from "@/components/landing/featured-context";
import { HeroButtons } from "@/components/landing/hero-buttons";
import { Preview } from "@/components/landing/preview-video";
import { MotionLogo, ReactLogo, ShadcnLogo, TailwindLogo } from "@/components/landing/stack-logos";
import s from "@/components/landing/home.module.css";

// Only the "oss" badge uses it.
const pixel = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-pixel",
  display: "swap",
});

type Item = { component: ComponentMetadata; media: PreviewMedia };

function pick(slugs: string[]): Item[] {
  return slugs.flatMap((slug) => {
    const component = components[slug];
    const media = component && previewMedia(component);
    return component && media ? [{ component, media }] : [];
  });
}

const count = Object.keys(components).length;
const stage = pick(["newsletter-bookshelf", "heatmap-logo", "liquid-glass-carousel"]);

function Frame({ item }: { item: Item }) {
  return (
    <Link href={`/docs/components/${item.component.slug}`} className={s.frame}>
      <div className={s.frameTop}>
        <span className={s.dots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>{item.component.title}</span>
      </div>
      <div className={s.media}>
        <Preview media={item.media} label={`${item.component.title} preview`} />
      </div>
    </Link>
  );
}

export default function Home() {
  return (
    <div
      data-route-home
      className="relative min-h-screen w-full overflow-x-hidden text-foreground selection:bg-zinc-200 dark:selection:bg-zinc-800"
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
          <div className={s.stage}>
            <div className={s.stageGrid}>
              {stage.map((item) => (
                <Frame key={item.component.slug} item={item} />
              ))}
            </div>
          </div>
        </div>
      </main>

      <LandingGutter>
        <Features />
        <Testimonials />
        <CustomWorkCta />
      </LandingGutter>

      <Footer />
    </div>
  );
}
