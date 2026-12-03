import { filmPlaybackPath } from '../shared/project-films';
import type { CompletedProject } from './completed-projects';

type Film = NonNullable<CompletedProject['clientFilm']>;

export function ClientFilm({film}:{film:Film}) {
  return <figure className="client-film" style={{margin:0}}>
    <div className="project-player"><div className="source-video">
    <video controls playsInline preload="none" poster={film.poster} width={1280} height={720} aria-label={film.label}>
      <source src={filmPlaybackPath(film.src)} type="video/mp4"/>
      <source src={film.src} type="video/mp4"/>
      <track kind="captions" src={film.captions} srcLang="en" label="English"/>
      <a href={film.src}>Open the film</a>
    </video>
    </div></div>
    <figcaption className="visual-caption">{film.description}</figcaption>
  </figure>;
}
