export type OriginalArt = { className?: string;src:string;srcSet:string;sizes:string;alt:string;width:number;height:number };

/** The responsive picture already selected by the source, not a browser catalog lookup. */
export function OriginalImage({art,eager=false}:{art:OriginalArt;eager?:boolean}) {
  return <img {...art} loading={eager?'eager':'lazy'} decoding="async"/>;
}
