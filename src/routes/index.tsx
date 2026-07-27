import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import {
  ArrowRight,
  Brain,
  Check,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LogoBadge } from "@/components/logo";
import { TiltCard } from "@/components/tilt-card";
import { useRevealScope } from "@/components/reveal";
import { DimensionRingChart, FounderNetworkBackdrop } from "@/components/three";

export const Route = createFileRoute("/")({
  component: Landing,
});

/** Staggers a `.reveal` within a group so a row arrives as a sequence. */
const stagger = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

function Landing() {
  // Drives every `.reveal` below from a single observer — see components/reveal.
  const scope = useRevealScope<HTMLDivElement>();

  return (
    <div ref={scope} className="min-h-screen bg-background text-foreground antialiased">
      <SiteHeader />
      <Hero />
      <Dimensions />
      <HowItWorks />
      <Features />
      <Scoring />
      <Pricing />
      <FAQ />
      <FinalCTA />
      <SiteFooter />
    </div>
  );
}

/* --------------------------------- HERO --------------------------------- */

/**
 * Copy occupies a narrow column on the left; the rest of the hero is left open
 * for the network behind it — a live cloud of founders with a connection
 * lighting up along an edge every second or so. The canvas mask is weighted
 * toward that open right-hand side, so the scene fills the space the layout
 * leaves rather than sitting under the text.
 */
function Hero() {
  return (
    // `isolate` keeps the backdrop's stacking to this section, so the sticky
    // header and everything below it are unaffected by it.
    <section className="relative isolate overflow-hidden border-b border-border">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-0" />
      <FounderNetworkBackdrop className="scene-fade pointer-events-none absolute inset-0" />

      <div className="relative mx-auto grid min-h-[62vh] max-w-6xl items-center px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,27rem)_1fr]">
        <div className="reveal">
          <span className="inline-flex items-center gap-2 rounded-md border border-border bg-surface/80 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Nine scored dimensions, explained in plain English
          </span>

          <h1 className="font-display mt-6 text-balance text-[2.5rem] leading-[1.06] sm:text-5xl lg:text-[3.5rem]">
            Find your co-founder with data.
          </h1>

          <p className="mt-5 text-pretty text-[17px] leading-relaxed text-muted-foreground">
            Cofounder Connect matches builders on the things that actually predict a working
            partnership — skills, commitment, vision, working style. Skip the coffee-chat lottery.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="group inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
            >
              Get matched free
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#how"
              className="inline-flex h-11 items-center rounded-md border border-border bg-background/70 px-5 text-sm font-medium shadow-xs backdrop-blur-sm transition-colors hover:bg-muted"
            >
              See how it works
            </a>
          </div>

          <p className="mt-6 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            Free forever plan · No credit card · Go private any time
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- DIMENSIONS ------------------------------ */

/** `short` is what fits on a tag in the 3D chart; `label` is used everywhere else. */
const DIMENSIONS = [
  {
    label: "Skills complementarity",
    short: "Skills",
    weight: 18,
    note: "Peaks at ~25% overlap, not 0%.",
  },
  {
    label: "Role split",
    short: "Roles",
    weight: 14,
    note: "Technical and commercial depth apart.",
  },
  {
    label: "Industry alignment",
    short: "Industry",
    weight: 12,
    note: "Same focus area, or adjacent.",
  },
  {
    label: "Commitment level",
    short: "Commitment",
    weight: 12,
    note: "Hours per week you can each give.",
  },
  { label: "Stage alignment", short: "Stage", weight: 10, note: "Idea, MVP, launched, scaling." },
  {
    label: "Timezone overlap",
    short: "Timezone",
    weight: 10,
    note: "Hours of real-time overlap per day.",
  },
  {
    label: "Risk appetite",
    short: "Risk",
    weight: 8,
    note: "Runway and fundraising expectations.",
  },
  { label: "Communication style", short: "Comms", weight: 8, note: "Async, standups, or calls." },
  {
    label: "Vision & goals",
    short: "Vision",
    weight: 8,
    note: "Themes shared across what you wrote.",
  },
];

function Dimensions() {
  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
          Every match is scored on
        </p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-muted-foreground">
          {DIMENSIONS.map((dimension, index) => (
            <span key={dimension.label} className="reveal" style={stagger(index * 45)}>
              {dimension.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- HOW IT WORKS ----------------------------- */

function HowItWorks() {
  const steps = [
    {
      icon: Users,
      title: "Build your founder profile",
      body: "Skills, industry, vision, personality — the signals that predict a great partnership.",
    },
    {
      icon: Brain,
      title: "We compute compatibility",
      body: "Every candidate is scored against you across nine weighted dimensions — and you see the reasoning behind each one.",
    },
    {
      icon: MessageSquare,
      title: "Meet, chat, and build",
      body: "Realtime messaging, file sharing, and one-click video meetings when you're ready.",
    },
  ];

  return (
    <section id="how" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
      <SectionHeader eyebrow="How it works" title="From stranger to co-founder in three steps." />
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, body }, i) => (
          <TiltCard
            key={title}
            className="reveal rounded-lg border border-border bg-card p-6 shadow-card-soft"
            style={stagger(i * 110)}
          >
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-md border border-border bg-surface">
                <Icon className="h-4 w-4 text-accent" />
              </span>
              <span className="tabular text-xs font-medium text-muted-foreground">
                Step {i + 1}
              </span>
            </div>
            <h3 className="mt-5 font-medium tracking-[-0.01em]">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------- FEATURES ------------------------------ */

function Features() {
  const items = [
    {
      icon: Brain,
      title: "Compatibility score",
      body: "0–100, with a per-dimension breakdown and the reason behind each number.",
    },
    {
      icon: Search,
      title: "Powerful search",
      body: "Filter by country, skills, industry, stage, availability, and minimum score.",
    },
    {
      icon: MessageSquare,
      title: "Realtime messaging",
      body: "Live chat with read receipts, once you've both accepted the connection.",
    },
    {
      icon: Video,
      title: "One-click video",
      body: "Every conversation gets its own private meeting room.",
    },
    {
      icon: Sparkles,
      title: "Conversation starters",
      body: "Openers drawn from your shared themes and complementary skills.",
    },
    {
      icon: ShieldCheck,
      title: "Privacy and reporting",
      body: "Go invisible any time, and report any profile for review.",
    },
  ];

  return (
    <section id="features" className="border-y border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader eyebrow="Features" title="Everything a founding team needs on day one." />
        <div className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ icon: Icon, title, body }, index) => (
            <div key={title} className="reveal" style={stagger((index % 3) * 90)}>
              <Icon className="h-5 w-5 text-accent" />
              <h3 className="mt-3.5 font-medium tracking-[-0.01em]">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- SCORING ------------------------------- */

/** The weights are the real ones from lib/compatibility.ts. */
function Scoring() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
      <SectionHeader eyebrow="The scoring" title="No black box. Here's the whole formula." />
      <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
        Every match is a weighted score across nine dimensions. Fields you haven't filled in count
        as a neutral 50 rather than a guess — which is why we nudge you to finish your profile.
      </p>

      {/* Bar height is the weight in the table below and nothing else. The
          chart carries no information the table doesn't, so a visitor without
          WebGL — where this renders nothing at all — misses none of it. */}
      <DimensionRingChart
        dimensions={DIMENSIONS}
        className="mt-10 rounded-xl border border-border bg-surface px-4 py-6"
      />

      <div className="mt-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th scope="col" className="px-5 py-3 font-medium">
                Dimension
              </th>
              <th scope="col" className="hidden px-5 py-3 font-medium sm:table-cell">
                What it measures
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Weight
              </th>
            </tr>
          </thead>
          <tbody>
            {DIMENSIONS.map((dimension) => (
              <tr key={dimension.label} className="border-b border-border last:border-0">
                <td className="px-5 py-3.5 font-medium">{dimension.label}</td>
                <td className="hidden px-5 py-3.5 text-muted-foreground sm:table-cell">
                  {dimension.note}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-3">
                    <span
                      aria-hidden
                      className="hidden h-1.5 rounded-full bg-accent sm:block"
                      style={{ width: `${(dimension.weight / 18) * 56}px` }}
                    />
                    <span className="tabular w-9 text-right font-medium">{dimension.weight}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* -------------------------------- PRICING ------------------------------- */

function Pricing() {
  const tiers = [
    {
      name: "Explorer",
      price: "$0",
      cadence: "forever",
      highlight: true,
      cta: "Start free",
      available: true,
      features: [
        "Unlimited ranked matches",
        "Full compatibility breakdown",
        "Connections and realtime messaging",
        "Video meeting rooms",
        "Privacy controls",
      ],
    },
    {
      name: "Founder",
      price: "$29",
      cadence: "/ month",
      cta: "Not yet available",
      available: false,
      features: [
        "Everything in Explorer",
        "Priority placement in search",
        "Who viewed you, in full",
        "Saved searches and alerts",
      ],
    },
    {
      name: "Team",
      price: "$79",
      cadence: "/ month",
      cta: "Not yet available",
      available: false,
      features: [
        "Everything in Founder",
        "Team analytics",
        "Verified founder badge",
        "Concierge intro service",
      ],
    },
  ];

  return (
    <section id="pricing" className="border-y border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader eyebrow="Pricing" title="Everything that works today is free." />
        <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
          The whole product — ranked matches, full breakdowns, connections, messaging — costs
          nothing right now. Paid tiers are on the roadmap and aren't for sale yet.
        </p>

        <div className="mt-12 grid gap-4 md:grid-cols-3 md:items-stretch">
          {tiers.map((tier, index) => (
            <TiltCard
              key={tier.name}
              max={4.5}
              style={stagger(index * 110)}
              className={`reveal flex flex-col rounded-lg border bg-card p-6 ${
                tier.highlight
                  ? "border-foreground/25 shadow-raised"
                  : "border-border shadow-card-soft"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium">{tier.name}</h3>
                {tier.highlight ? (
                  <span className="rounded-md bg-success/12 px-2 py-0.5 text-[11px] font-medium text-success">
                    Available now
                  </span>
                ) : (
                  <span className="rounded-md border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                    Coming soon
                  </span>
                )}
              </div>

              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="tabular text-4xl font-semibold tracking-[-0.03em]">
                  {tier.price}
                </span>
                <span className="text-sm text-muted-foreground">{tier.cadence}</span>
              </div>

              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" strokeWidth={3} />
                    <span className="leading-relaxed text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              {tier.available ? (
                <Link
                  to="/auth"
                  search={{ mode: "signup" }}
                  className="mt-7 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
                >
                  {tier.cta}
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="mt-7 inline-flex h-10 cursor-not-allowed items-center justify-center rounded-md border border-border px-5 text-sm font-medium text-muted-foreground"
                >
                  {tier.cta}
                </span>
              )}
            </TiltCard>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- FAQ --------------------------------- */

function FAQ() {
  const items = [
    {
      q: "How does the matching actually work?",
      a: "Every profile pair is scored across nine weighted dimensions — skills complementarity, role split, industry, commitment level, stage, timezone overlap, risk appetite, communication style, and vision. Each dimension produces a number and a sentence explaining it, and those roll up into one 0–100 score. The weights are published on this page; there's no black box.",
    },
    {
      q: "Is it AI?",
      a: "No, and we'd rather say so. It's a transparent scoring algorithm over the profile fields you fill in. That makes results consistent, explainable, and instant — the same two profiles always produce the same score, and you can see exactly which dimension moved it.",
    },
    {
      q: "Is my profile visible to everyone?",
      a: "Your profile is visible to signed-in founders, and only if you've completed onboarding. You can make it private at any time from Settings, which removes it from discovery while keeping your existing connections.",
    },
    {
      q: "Do I need a startup idea already?",
      a: "No. Plenty of strong partnerships start with two people who found each other first and shaped the idea together. Leave the idea field blank — it only affects one of the nine dimensions.",
    },
    {
      q: "Who can message me?",
      a: "Only founders you've accepted a connection from. Requests come with a note so you can decide before opening a conversation, and the database itself enforces the rule.",
    },
    {
      q: "How do you keep the platform safe?",
      a: "Every profile can be reported from its page, and reports go to a moderation queue. You can also hide your profile at any time.",
    },
  ];

  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
      <SectionHeader eyebrow="FAQ" title="Questions, answered." />
      <Accordion type="single" collapsible className="mt-10 border-t border-border">
        {items.map((item, i) => (
          <AccordionItem
            key={i}
            value={`i-${i}`}
            className="reveal border-b border-border"
            style={stagger(i * 60)}
          >
            <AccordionTrigger className="py-4 text-left text-[15px] font-medium hover:no-underline">
              {item.q}
            </AccordionTrigger>
            <AccordionContent className="pb-4 text-[15px] leading-relaxed text-muted-foreground">
              {item.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/* -------------------------------- FINAL CTA ----------------------------- */

function FinalCTA() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 sm:pb-24">
      <div className="reveal relative overflow-hidden rounded-xl border border-border bg-surface px-6 py-14 text-center sm:px-12">
        {/* A separate layer rather than a class on the panel: `hero-glow` sets
            the `background` shorthand, which would drop the surface fill. */}
        <div aria-hidden className="hero-glow pointer-events-none absolute inset-0" />
        <div className="relative">
          <LogoBadge className="animate-float mx-auto mb-6 h-16 w-16" />
          <h2 className="font-display mx-auto max-w-2xl text-3xl sm:text-4xl">
            Your co-founder is out there. Meet them this week.
          </h2>
          <p className="mx-auto mt-4 max-w-lg leading-relaxed text-muted-foreground">
            Build your profile in a few minutes and see who you actually complement.
          </p>
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="group mt-8 inline-flex h-11 items-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
          >
            Create your profile
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- SECTION HEADER --------------------------- */

function SectionHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="reveal max-w-2xl">
      <p className="text-xs font-medium uppercase tracking-[0.1em] text-accent">{eyebrow}</p>
      <h2 className="font-display mt-3 text-3xl sm:text-4xl">{title}</h2>
    </div>
  );
}
