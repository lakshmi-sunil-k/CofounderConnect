/**
 * Client-only entry points for the landing page's WebGL scenes.
 *
 * Two things happen here and nothing else. The scenes are code-split, so three
 * never lands in the initial bundle for a visitor who bounces from the hero.
 * And they only mount after hydration, because a canvas has nothing to render
 * on the server — the page is written so that every one of them can simply not
 * appear and still say the same thing.
 *
 * Nothing in this module may import three, directly or transitively, or the
 * split it exists to create is undone.
 */
import { Suspense, lazy, useEffect, useState } from "react";
import type { RingDimension } from "./dimension-ring";

export type { RingDimension };

const FounderNetwork = lazy(() => import("./founder-network"));
const DimensionRing = lazy(() => import("./dimension-ring"));

/**
 * False during SSR and the hydration pass, then true — and false forever on a
 * connection the visitor has asked us to go easy on, where a decorative
 * megabyte of geometry code is the wrong trade.
 */
function useSceneSupport(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    if (connection?.saveData) return;
    setEnabled(true);
  }, []);

  return enabled;
}

export function FounderNetworkBackdrop({ className }: { className?: string }) {
  const supported = useSceneSupport();
  if (!supported) return null;
  return (
    <Suspense fallback={null}>
      <FounderNetwork className={className} />
    </Suspense>
  );
}

export function DimensionRingChart({
  dimensions,
  className,
}: {
  dimensions: readonly RingDimension[];
  className?: string;
}) {
  const supported = useSceneSupport();
  if (!supported) return null;
  return (
    <Suspense fallback={null}>
      <DimensionRing dimensions={dimensions} className={className} />
    </Suspense>
  );
}
