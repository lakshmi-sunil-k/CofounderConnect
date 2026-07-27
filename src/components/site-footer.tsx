import { Link } from "@tanstack/react-router";
import { Wordmark } from "@/components/logo";

const PRODUCT = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link to="/" aria-label="Cofounder Connect home">
              <Wordmark />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Find the co-founder who complements you — scored on the things that actually predict a
              working partnership.
            </p>
          </div>

          <nav className="flex gap-14 text-sm">
            <div>
              <h2 className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Product
              </h2>
              <ul className="mt-4 space-y-2.5">
                {PRODUCT.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Legal
              </h2>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <Link
                    to="/privacy"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-12 border-t border-border pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Cofounder Connect. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
