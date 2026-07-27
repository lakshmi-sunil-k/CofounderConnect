import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-20">
        <h1 className="font-display text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-2.5 text-sm text-muted-foreground">Last updated {updated}</p>
        <div className="mt-10 space-y-8 leading-relaxed">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-lg">{heading}</h2>
      <div className="mt-2.5 space-y-3 leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}
