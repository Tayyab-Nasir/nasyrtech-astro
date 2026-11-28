import { Asterisk, ArrowUpRight } from "@phosphor-icons/react";
import { AnimatedWords } from "./MotionExperience";
import { PhysicsLink } from "./PhysicsControl";
export default function AboutSection({ standalone = false }: { standalone?: boolean }) {
 const statement = "We make brands impossible to scroll past. And experiences worth staying for.";
 return (<section
            className="section about"
            id="about"
            aria-labelledby="about-heading"
          >
            <div className="about-label">
              <Asterisk size={44} weight="bold" />
            </div>
            <h2 className="manifesto" id="about-heading">
              {statement.split(" ").map((word, i) => (
                <span className="manifesto-word" key={i}>
                  <AnimatedWords text={word}/>{" "}
                </span>
              ))}
            </h2>
            <div className="about-bottom">
              <p>
                We’re NasyrTech. A meeting of curious minds, thoughtful design,
                and serious technical craft. We connect the way your brand looks
                with the way it works — across design, development, marketing and AI automation.
              </p>
              <div>
                <p>
                  One collaborative team. From the identity on your packaging to
                  the app in your customer’s pocket, we make the whole
                  experience feel like you.
                </p>
                <PhysicsLink className="pill-button" href={standalone ? "/contact/" : "/about/"}>
                  {standalone ? "Meet your next creative partner" : "Meet the studio"} <ArrowUpRight size={18} />
                </PhysicsLink>
              </div>
            </div>
            <div className="principles">
              <div>
                <h3><AnimatedWords text="Made for you."/></h3>
                <p>
                  Your goals shape the work. Every decision starts with
                  understanding your business.
                </p>
              </div>
              <div>
                <h3><AnimatedWords text="Built to work."/></h3>
                <p>
                  Creative ambition meets useful, accessible experiences, on
                  every screen.
                </p>
              </div>
              <div>
                <h3><AnimatedWords text="Better, together."/></h3>
                <p>
                  Clear conversations. Shared ideas. A collaborative process
                  from start to finish.
                </p>
              </div>
            </div>
          </section>);
}
