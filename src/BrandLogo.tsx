import { useId, useRef } from "react";
import { useInView } from "framer-motion";
import { useSiteMotion } from './astro/MotionPreference';

// The logo mask keeps the original alpha exactly. These filters supply the
// ink color, so the SVG placements do not need the source image's RGB data.
export function BrandLogo({ symbolOnly = false, tone = "original", animated = false, className = "" }: {
  symbolOnly?: boolean; tone?: "original" | "blue" | "white"; animated?: boolean; className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<HTMLSpanElement>(null);
  const enabled = useSiteMotion();
  const visible = useInView(ref);
  const art = (symbol: boolean) => (
    <svg className={symbol ? "brand-symbol" : "brand-lettering"} viewBox={symbol ? "488 145 560 525" : "65 677 1410 265"} aria-hidden="true">
      <defs><filter id={`${id}-${symbol}`} colorInterpolationFilters="sRGB">
        <feFlood floodColor={tone === "white" ? "#ffffff" : tone === "blue" || symbol ? "#2447ff" : "#ffffff"} /><feComposite in2="SourceAlpha" operator="in" />
      </filter></defs>
      <image href="/images/nasyrtech-logo-mask.webp" width="1536" height="1024" filter={`url(#${id}-${symbol})`} />
    </svg>
  );
  return <span ref={ref} className={`brand-logo ${symbolOnly ? "brand-symbol-only" : ""} ${className}`} data-animated={animated && enabled && visible} aria-label="NasyrTech" role="img">
    {art(true)}{!symbolOnly && art(false)}
  </span>;
}
