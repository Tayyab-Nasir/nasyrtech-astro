import { useState } from 'react';
import { Play } from '@phosphor-icons/react';

const film = '/videos/game-ui-ux-footbridge.mp4';

export default function GameBriefWatch({initialOpen=false}:{initialOpen?:boolean}={}) {
  const [showFilm, setShowFilm] = useState(initialOpen);
  return <details open={showFilm} className="game-brief-watch" onToggle={event => setShowFilm(event.currentTarget.open)}>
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
    </details>;
}
