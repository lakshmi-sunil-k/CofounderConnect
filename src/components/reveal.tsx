/**
 * Scroll-driven entrances for the landing page.
 *
 * Rather than a wrapper component per element — which would put a div between
 * every grid and its cards — this takes a ref to a container and drives every
 * `.reveal` inside it from one observer. Mark an element with `className="reveal"`
 * and, optionally, `style={{ "--reveal-delay": "80ms" }}` to stagger it.
 *
 * The animation itself lives in styles.css, including the reduced-motion case,
 * where `.reveal` has to end up visible rather than merely still.
 */
import { useEffect, useRef, type RefObject } from "react";

export function useRevealScope<T extends HTMLElement>(): RefObject<T | null> {
  const scopeRef = useRef<T>(null);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const targets = Array.from(scope.querySelectorAll<HTMLElement>(".reveal"));
    const showAll = () => targets.forEach((target) => target.classList.add("is-visible"));

    // Content that is hidden until an observer fires must never stay hidden
    // because the observer doesn't exist.
    if (typeof IntersectionObserver === "undefined") {
      showAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          // One-way: scrolling back up shouldn't replay it.
          observer.unobserve(entry.target);
        }
      },
      // Fires a little before the element is fully in view, so the motion is
      // finishing as it arrives rather than starting.
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  return scopeRef;
}
