import { artSrc, artSrcSet, artworkAlt, artDimensions, isSourceArt } from '../../media-catalog';
import type { OriginalArt } from './inner-photo';

// ArtImage's source selection runs at build time. The browser reads the actual
// emitted attributes instead of evaluating every project to rediscover one img.
export function publishedArt(name:string,wide=false): OriginalArt {
  const {width,height}=artDimensions(name);
  return { className:isSourceArt(name)?'source-art':undefined,src:artSrc(name),srcSet:artSrcSet(name),
    sizes:wide?'100vw':'(max-width:760px) 100vw, 50vw',alt:artworkAlt[name]||name.replaceAll('-',' '),width,height };
}
