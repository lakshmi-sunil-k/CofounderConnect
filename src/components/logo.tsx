import { cn } from "@/lib/utils";

/**
 * The Cofounder Connect mark: two interlocked links, rendered as real 3D
 * geometry rather than drawn as a flat glyph — the same visual language as the
 * WebGL scenes on the landing page.
 *
 * It ships as a baked 256px image because the shading (glossy tube highlights,
 * a soft contact shadow on the tile) is a render, not something SVG paths can
 * carry honestly. `scripts/generate-logo.mjs` produces this file and the
 * favicon set from one scene, so the tab icon and the header mark are the same
 * object under the same light. Decorative everywhere it is used — the accessible
 * name comes from the surrounding link or the wordmark's own text.
 */
export function LogoBadge({ className }: { className?: string }) {
  return (
    <img
      src="/logo-mark.png"
      alt=""
      aria-hidden
      width={256}
      height={256}
      draggable={false}
      className={cn("h-7 w-7 shrink-0 select-none", className)}
    />
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <LogoBadge />
      <span className="text-[15px] tracking-[-0.02em] text-foreground">
        <span className="font-semibold">Cofounder</span>
        <span className="font-normal"> Connect</span>
      </span>
    </span>
  );
}
