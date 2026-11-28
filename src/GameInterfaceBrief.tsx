import { useState } from 'react';
import { ArrowRight, DownloadSimple, Play } from '@phosphor-icons/react';
import { services } from './content';
import { useProjectLink } from './project-market-links';
import { pricingPath, type Offering } from './service-offerings';

const film = '/videos/game-ui-ux-footbridge.mp4';

export function GameInterfaceBrief({ item }: { item: Offering }) {
  const projectLink = useProjectLink();
  const packages = projectLink(pricingPath(services[item.parent].id, item.slug));
  const [showFilm, setShowFilm] = useState(false);

  return <section className="section game-interface-brief" id="game-interface-brief" aria-labelledby="game-brief-title" tabIndex={-1}>
    <div className="game-brief-layout">
      <header className="game-brief-intro">
        <p className="game-brief-label">Original interface example</p>
        <h2 id="game-brief-title">Keep playing or leave the level?</h2>
        <p>A player pauses a fictional puzzle game between checkpoints. Before they return to the map, the exit screen needs to tell them which progress they’ll keep.</p>
        <div className="game-brief-links">
          <a className="game-brief-download" href="/downloads/game-ui-ux-screen-brief.txt" download><DownloadSimple size={18} aria-hidden="true"/>Download the screen brief (.txt)</a>
          <a className="game-brief-compare" href={packages}>Compare Game UI/UX packages <ArrowRight size={17} aria-hidden="true"/></a>
          <a className="game-brief-compare" href="/resources/game-hud-handoff/">Read the game HUD handoff checklist <ArrowRight size={17} aria-hidden="true"/></a>
        </div>
      </header>
      <figure className="game-brief-example">
        <figcaption>Proposed screen copy</figcaption>
        <blockquote>
          <p className="game-brief-prompt">Leave this level?</p>
          <p>You’ll restart at Footbridge. The two stars you collected after that checkpoint won’t carry over.</p>
        </blockquote>
        <dl className="game-brief-choices">
          <div><dt>Keep playing</dt><dd>Resume at the paused spot with both stars.</dd></div>
          <div><dt>Leave level</dt><dd>Return to the map. Reopening the level restores Footbridge and its saved star count.</dd></div>
        </dl>
      </figure>
    </div>
    <details className="game-brief-watch" onToggle={event => setShowFilm(event.currentTarget.open)}>
      <summary><Play size={20} weight="fill" aria-hidden="true"/>Watch the Footbridge example</summary>
      <div className="game-brief-screening">
        {showFilm && <video src={film} controls playsInline preload="none" width="540" height="960"
          poster="/images/services/game-ui-ux-footbridge-poster.webp" aria-label="Footbridge example showing the effect of both player choices">
          <track kind="captions" srcLang="en" label="English" src="/videos/game-ui-ux-footbridge.vtt"/>
        </video>}
        <div>
          <p>Both choices start from the same paused moment with five stars. The film follows the player’s progress after each choice.</p>
          <a href={film}>Open the video file</a>
        </div>
      </div>
    </details>
    <div className="game-brief-handoff">
      <h3>What the game team needs</h3>
      <dl>
        <div><dt>Design handoff</dt><dd>Annotate the two Figma states. With zero unsaved stars, the message simply reads “You’ll restart at Footbridge.” Initial keyboard focus lands on “Keep playing”. Escape also resumes play.</dd></div>
        <div><dt>Game logic and review</dt><dd>The game supplies the confirmed checkpoint and star counts. Start with 3 saved and 5 held. “Keep playing” should resume with 5. Leaving and reopening should restore 3.</dd></div>
      </dl>
    </div>
  </section>;
}
