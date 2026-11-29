import { markets } from '../market-index';
import { projectLinkFor } from './project-navigation';

export function linkFromPage(path: string) {
  const city = /^\/service-areas\/([^/]+)\/$/.exec(path)?.[1];
  const market = city && markets.find(entry => entry.slug === city);
  return (href: string) => projectLinkFor(href, market || undefined, path);
}
