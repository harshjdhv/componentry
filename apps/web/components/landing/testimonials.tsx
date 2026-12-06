import { cn } from "@/lib/utils";

/*
 * Wall of love: masonry columns of post-style cards that fade out at the
 * bottom. Static on purpose: no expand, no hover lift.
 */

const XIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const DiscordIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 127.14 96.36" fill="currentColor" aria-hidden>
    <path d="M107.7 8.07A105.15 105.15 0 0 0 81.47 0a72.06 72.06 0 0 0-3.36 6.83 97.68 97.68 0 0 0-29.11 0A72.37 72.37 0 0 0 45.64 0a105.89 105.89 0 0 0-26.25 8.09C2.79 32.65-1.71 56.6.54 80.21a105.73 105.73 0 0 0 32.17 16.15 77.7 77.7 0 0 0 6.89-11.11 68.42 68.42 0 0 1-10.85-5.18c.91-.66 1.8-1.34 2.66-2a75.57 75.57 0 0 0 64.32 0c.87.71 1.76 1.39 2.66 2a68.68 68.68 0 0 1-10.87 5.19 77 77 0 0 0 6.89 11.1 105.25 105.25 0 0 0 32.19-16.14c2.64-27.38-4.51-51.11-18.9-72.15ZM42.45 65.69C36.18 65.69 31 60 31 53s5-12.74 11.43-12.74S54 46 53.89 53s-5.05 12.69-11.44 12.69Zm42.24 0C78.41 65.69 73.25 60 73.25 53s5-12.74 11.44-12.74S96.23 46 96.12 53s-5.04 12.69-11.43 12.69Z" />
  </svg>
);

const Verified = () => (
  <svg viewBox="0 0 24 24" className="size-[15px] shrink-0 text-sky-500" aria-label="Verified">
    <path
      fill="currentColor"
      d="M24 12a4.454 4.454 0 0 0-2.564-3.91 4.437 4.437 0 0 0-.948-4.578 4.436 4.436 0 0 0-4.577-.948A4.44 4.44 0 0 0 12 0a4.423 4.423 0 0 0-3.9 2.564 4.434 4.434 0 0 0-2.43-.178 4.425 4.425 0 0 0-2.158 1.126 4.42 4.42 0 0 0-1.12 2.156 4.42 4.42 0 0 0 .183 2.421A4.456 4.456 0 0 0 0 12a4.465 4.465 0 0 0 2.576 3.91 4.433 4.433 0 0 0 .936 4.577 4.459 4.459 0 0 0 4.577.95A4.454 4.454 0 0 0 12 24a4.439 4.439 0 0 0 3.91-2.563 4.26 4.26 0 0 0 5.526-5.526A4.453 4.453 0 0 0 24 12Zm-13.709 4.917-4.38-4.378 1.652-1.663 2.646 2.646L15.83 7.4l1.72 1.591-7.258 7.926Z"
    />
  </svg>
);

type Source = "x" | "discord";

interface Testimonial {
  quote: string;
  name: string;
  /** X handle (also used for the avatar). Omit for Discord. */
  handle?: string;
  role?: string;
  initials: string;
  source: Source;
  href?: string;
}

// Order is reading order: the first row (left to right) gets the most weight.
const testimonials: Testimonial[] = [
  {
    quote: "very nice stuff!",
    name: "Pasquale Vitiello",
    handle: "pacovitiello",
    role: "Design Engineer @ Cal.com",
    initials: "PV",
    source: "x",
    href: "https://x.com/pacovitiello/status/2012236042393280531",
  },
  {
    quote: "Top notch work.",
    name: "Mikhan",
    handle: "mmikhan_",
    initials: "MK",
    source: "x",
    href: "https://x.com/mmikhan_/status/2051626657731985898",
  },
  {
    quote:
      "what is going on @shadcn? In just a few hours I've discovered a bunch of new shadcn libraries I had never seen before... componentry fun by @harshjdhv... I thought I'd caught them all!",
    name: "Ali Bey",
    handle: "alibey_10",
    initials: "AB",
    source: "x",
    href: "https://x.com/alibey_10/status/2021668824978710994",
  },
  {
    quote:
      "love how it shows previews on hover in sidebar.. perfect enough spacing.. super clean",
    name: "Amitanshu Sahu",
    initials: "AS",
    source: "discord",
  },
  {
    quote: "Congrats on the Vercel OSS program.",
    name: "Jalco",
    handle: "jalcowastaken",
    initials: "J",
    source: "x",
    href: "https://x.com/jalcowastaken/status/2069298928772915391",
  },
  {
    quote:
      "updated my portfolio 404 page with @harshjdhv component. check out other components as well.",
    name: "Sahil",
    handle: "sahilcodex",
    initials: "S",
    source: "x",
    href: "https://x.com/sahilcodex/status/2073024534278734262",
  },
  {
    quote: "Loved it!! Great UI Library. Keep Building Man!!",
    name: "Tency テンシ",
    initials: "T",
    source: "discord",
  },
  {
    quote: "image ripple effect — another Componentry gem worth saving.",
    name: "Ali Bey",
    handle: "alibey_10",
    initials: "AB",
    source: "x",
    href: "https://x.com/alibey_10/status/2035244381540618301",
  },
  {
    quote: "you got a design eye @Harsh",
    name: "Community member",
    initials: "CM",
    source: "discord",
  },
];

/** Tint @mentions the way X does. */
function Quote({ text }: { text: string }) {
  return (
    <>
      {text.split(/(@\w+)/g).map((part, i) =>
        part.startsWith("@") ? (
          <span key={i} className="text-sky-600 dark:text-sky-400">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

function Card({ item }: { item: Testimonial }) {
  const isX = item.source === "x";

  const body = (
    <figure
      className={cn(
        "mb-4 break-inside-avoid rounded-[22px] bg-white p-5",
        "shadow-[0_0_0_1px_rgb(10_10_10/0.04),0_1px_2px_rgb(10_10_10/0.04),0_12px_32px_-16px_rgb(10_10_10/0.12)]",
        "dark:bg-[#151515] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.6)]",
      )}
    >
      <figcaption className="flex items-center gap-3">
        <span className="relative size-10 shrink-0">
          {item.handle ? (
            <img
              src={`https://unavatar.io/x/${item.handle}`}
              alt=""
              loading="lazy"
              className="size-10 select-none rounded-full bg-neutral-100 object-cover dark:bg-neutral-800"
            />
          ) : (
            <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-neutral-100 to-neutral-200 text-[12px] font-semibold text-neutral-500 dark:from-neutral-800 dark:to-neutral-900 dark:text-neutral-400">
              {item.initials}
            </span>
          )}
          <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-black/[0.08] dark:ring-white/10" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-[15px] font-semibold leading-5 tracking-[-0.01em] text-neutral-950 dark:text-neutral-50">
            <span className="truncate">{item.name}</span>
            {isX && <Verified />}
          </span>
          <span className="block truncate text-[13px] leading-[18px] text-neutral-500 dark:text-neutral-400">
            {item.handle ? `@${item.handle}` : "via Discord"}
            {item.role && ` · ${item.role}`}
          </span>
        </span>

        {isX ? (
          <XIcon className="size-4 shrink-0 self-start text-neutral-300 transition-colors duration-200 group-hover:text-neutral-950 dark:text-neutral-600 dark:group-hover:text-neutral-50" />
        ) : (
          <DiscordIcon className="size-4 shrink-0 self-start text-neutral-300 dark:text-neutral-600" />
        )}
      </figcaption>

      <blockquote className="mt-4 text-pretty text-[15px] leading-[23px] tracking-[-0.005em] text-neutral-800 dark:text-neutral-200">
        <p>
          <Quote text={item.quote} />
        </p>
      </blockquote>
    </figure>
  );

  if (!item.href) return <div className="break-inside-avoid">{body}</div>;

  return (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className="group block break-inside-avoid rounded-[22px] outline-none focus-visible:ring-2 focus-visible:ring-neutral-950/20 dark:focus-visible:ring-white/30"
    >
      {body}
    </a>
  );
}

/** Deal items round-robin into columns, so array order is row order. */
function Wall({ count, className }: { count: number; className: string }) {
  const columns = Array.from({ length: count }, (_, c) =>
    testimonials.filter((_, i) => i % count === c),
  );
  return (
    <div className={cn("gap-4", className)}>
      {columns.map((column, c) => (
        <div key={c} className="flex min-w-0 flex-1 flex-col">
          {column.map((item) => (
            <Card key={item.href ?? item.name} item={item} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Testimonials() {
  return (
    <section aria-labelledby="testimonials-heading" className="pb-24">
      <h2
        id="testimonials-heading"
        className="max-w-[720px] text-balance text-[32px] font-medium leading-[1.1] tracking-[-0.035em] sm:text-[42px]"
      >
        <span className="text-neutral-950 dark:text-neutral-50">Loved by builders with taste.</span>{" "}
        <span className="text-neutral-500 dark:text-neutral-400">
          A few kind words from people shipping with it.
        </span>
      </h2>

      <div className="mt-12 max-h-[560px] overflow-hidden px-1 pt-1 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]">
        {/* One layout per breakpoint so items fill rows left to right. */}
        <Wall count={1} className="flex sm:hidden" />
        <Wall count={2} className="hidden sm:flex lg:hidden" />
        <Wall count={3} className="hidden lg:flex" />
      </div>
    </section>
  );
}
