import { useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { DownloadSimple, Play } from '@phosphor-icons/react';
import { marketPhotos } from './market-photos';

const film = '/videos/toronto-reconciliation.mp4';
const poster = '/images/markets/toronto-reconciliation-poster.webp';
const brief = '/downloads/toronto-reconciliation-production-brief.txt';

export function TorontoReconciliation({ enquiry }: { enquiry: string }) {
  const photo = marketPhotos.toronto;
  const player = useRef<HTMLVideoElement>(null);
  const [requested, setRequested] = useState(false);
  const [needsControls, setNeedsControls] = useState(false);

  function playFilm(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Mount the native player inside this gesture. Until then the MP4 is just a link.
    flushSync(() => setRequested(true));
    player.current?.focus({ preventScroll: true });
    void player.current?.play().catch(() => setNeedsControls(true));
  }

  return <section className="section market-film" id="reconciliation-example" aria-labelledby="reconciliation-title" tabIndex={-1}>
    <div className="market-film-intro">
      <h2 id="reconciliation-title">Explain a CAD 35 reconciliation gap</h2>
      <p>In this fictional payment, the ledger shows <strong>CAD 1,250</strong> and the bank shows <strong>CAD 1,215</strong>. The film reveals the CAD 35 difference. Its cause is still unknown.</p>
    </div>
    <figure className="market-film-figure">
      {requested
        ? <video ref={player} src={film} poster={poster} width="800" height="900" controls playsInline preload="none"
            tabIndex={0} aria-label="When two records disagree, a four-second reconciliation example" aria-describedby="reconciliation-description"
            onPlay={() => setNeedsControls(false)} onError={() => setNeedsControls(true)}>
            <track kind="captions" srcLang="en" label="English" src="/videos/toronto-reconciliation.vtt"/>
          </video>
        : <a className="market-film-play" href={film} onClick={playFilm}>
            <img src={poster} alt="" loading="lazy" decoding="async" width="800" height="900"/>
            <span><Play weight="fill" size={20} aria-hidden="true"/>Play the reconciliation example <small>4 seconds</small></span>
          </a>}
      {needsControls && <p role="status">Use the player controls or <a href={film}>open the video file</a>.</p>}
      <figcaption id="reconciliation-description">A brief tone accompanies the difference. The film and poster use a crop of <a href={photo.source}>Dillan Payne’s Toronto skyline photograph</a>. The crop retains its <a href={photo.licenseUrl} rel="license">{photo.license}</a> license. The NasyrTech name and logo are separate trademarks.</figcaption>
    </figure>
    <div className="market-film-review">
      <h3>What should the reviewer check?</h3>
      <p>For the next scene, a reconciliation analyst matches the payment reference and date on the remittance advice to the bank statement and ledger entry. In this example, the finance controller can clear the exception once the evidence accounts for the full CAD 35.</p>
      <div className="market-film-actions">
        <a className="market-button" href={brief} download><DownloadSimple size={18} aria-hidden="true"/>Download the production brief (.txt)</a>
        <a className="location-inline" href={enquiry}>Brief this animation</a>
      </div>
    </div>
  </section>;
}
