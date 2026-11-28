import { useCallback, useLayoutEffect, useRef } from 'react';
import BrandIntro from '../../BrandIntro';
import { setIntro, type RuntimeState } from './state';

function Opening({ mounted, unmounted }: { mounted: () => void; unmounted: () => void }) {
  const live = useRef(false);
  const complete = useCallback(() => { if (live.current) setIntro(false); }, []);
  useLayoutEffect(() => { live.current = true; mounted(); return () => { live.current = false; unmounted(); }; }, [mounted, unmounted]);
  return <BrandIntro onComplete={complete} />;
}

// Mounted by the shared provider outside the inert shell. No second motion
// provider, canvas implementation, scroll driver, or full App in this chunk.
export function introRenderer(mounted: () => void, unmounted: () => void) {
  return ({ intro, motion }: RuntimeState) => intro && motion ? <Opening mounted={mounted} unmounted={unmounted} /> : null;
}
