import { ArrowDown, ArrowUpRight, Pause, Play } from '@phosphor-icons/react';
import { AnimatedWords, HeroBackdrop, TypewriterWord } from '../../MotionExperience';
import { PhysicsLink, PhysicsButton } from '../../PhysicsControl';

export const heroServiceLabels = ["Branding", "Digital", "Motion", "AI"];
export { HeroBackdrop, TypewriterWord };
export type HomeHeroProps = { intro: boolean; motion: boolean; toggleMotion: () => void };

// Shared with the build-only page; loading the hero never imports the page's other sections.
export default function HomeHero({ intro, motion, toggleMotion }: HomeHeroProps) {
  return (
    <section className="hero cinematic-hero" aria-labelledby="hero-title">
      <HeroBackdrop />
      <div className="hero-veil" aria-hidden="true" />
      <div className="cinematic-content">
        <h1
          id="hero-title"
          aria-label="Big ideas. Built to matter, inspire, connect and perform."
        >
          <span className="hero-line">
            <AnimatedWords text="Big ideas."/>
          </span>
          <span className="hero-line">
            <AnimatedWords text="Built to"/> <TypewriterWord />
          </span>
        </h1>
        <div className="hero-caption">
          <p>
            Branding, development, marketing and AI.{" "}
            <br />
            Designed to connect. Built to work.
          </p>
          <PhysicsLink className="cinematic-cta" href="/contact/">
            Make something great <ArrowUpRight size={21} />
          </PhysicsLink>
        </div>
      </div>
      <div className="hero-base">
        <p className="hero-services">
          {heroServiceLabels.map((label, index) => (
            <span className="hero-service-pair" key={label}>
              {index > 0 && <span className="hero-service-dot" aria-hidden="true">·</span>}
              <AnimatedWords text={label} play={!intro} />
            </span>
          ))}
        </p>
        <div className="hero-bottom-line">
          <span>Independent minds. Extraordinary possibilities.</span>
          <PhysicsLink href="#work" className="hero-discover">
            Explore the possibilities <ArrowDown size={18} />
          </PhysicsLink>
          <PhysicsButton
            className="hero-motion"
            onClick={toggleMotion}
            aria-label={motion ? "Pause motion" : "Enable motion"}
          >
            {motion ? (
              <Pause size={14} weight="fill" />
            ) : (
              <Play size={14} weight="fill" />
            )}
            <span>{motion ? "Pause motion" : "Enable motion"}</span>
          </PhysicsButton>
        </div>
      </div>
    </section>
  );
}
