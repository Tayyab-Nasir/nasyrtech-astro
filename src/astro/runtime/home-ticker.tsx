import { useRef } from 'react';
import { useInView } from 'framer-motion';
import { Asterisk } from '@phosphor-icons/react';
import { usePageActive } from './contexts';

// Isolated original CreativeTicker. CapabilityReel itself initializes project/route catalogues.
export default function CreativeTicker() {
  const ref=useRef<HTMLElement>(null),visible=useInView(ref),active=usePageActive();
  const words = ["BRAND", "BUILD", "MOVE", "PLAY", "AUTOMATE"];
  return (
    <section ref={ref} className="creative-ticker" data-active={visible&&active} aria-label="Brand, build, move, play, automate">
      {[false, true].map((reverse) => (
        <div
          className={`ticker-lane ${reverse ? "ticker-outline" : ""}`}
          key={String(reverse)}
          aria-hidden="true"
        >
          <div className="ticker-track">
            {[0, 1, 2, 3].map((copy) => (
              <div className="ticker-copy" key={copy}>
                {words.map((word) => (
                  <span key={word}>
                    {word}
                    <Asterisk weight="bold" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
