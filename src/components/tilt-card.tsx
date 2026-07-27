/**
 * A card that leans toward the cursor, with a soft accent highlight tracking it.
 *
 * The rotation is written straight to the node as CSS custom properties — no
 * state, so a fast pointer doesn't re-render the tree sixty times a second.
 * Styling lives in the `.tilt` rules in styles.css.
 *
 * Mouse only: on touch, `pointermove` arrives as part of a tap or a scroll, and
 * a card that tips when you try to read it is worse than one that doesn't move.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export function TiltCard({
  children,
  className = "",
  style,
  /** Maximum rotation in degrees at the corners. Past ~10 it stops reading as depth. */
  max = 6.5,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  max?: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      card.style.setProperty("--tilt-y", `${((x - 0.5) * 2 * max).toFixed(2)}deg`);
      card.style.setProperty("--tilt-x", `${(-(y - 0.5) * 2 * max).toFixed(2)}deg`);
      card.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
      card.dataset.tilting = "true";
    };

    const onPointerLeave = () => {
      card.dataset.tilting = "false";
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    };

    card.addEventListener("pointermove", onPointerMove, { passive: true });
    card.addEventListener("pointerleave", onPointerLeave);
    return () => {
      card.removeEventListener("pointermove", onPointerMove);
      card.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [max]);

  return (
    // `style` is the caller's own (a reveal delay, typically). The tilt itself
    // is written to the node imperatively above, which React leaves alone
    // because those properties never appear in this prop.
    <div ref={cardRef} className={`tilt ${className}`} style={style}>
      {children}
    </div>
  );
}
