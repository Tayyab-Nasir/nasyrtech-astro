// The encoded camera hands over to WebGL first. Only the live camera then
// widens to the visitor's viewport, so a cropped film never doubles the hull.
export const handoverStart=.84,handoverEnd=.90,cabinsReady=.96;
export const portraitFilmMedia='(max-aspect-ratio: 8/9)';

export function boardingFraming(aspect:number,progress:number){
  const portrait=aspect<=8/9,filmAspect=portrait?600/1230:1440/810;
  const t=Math.max(0,Math.min(1,(progress-handoverEnd)/(cabinsReady-handoverEnd)));
  return {portrait,filmAspect,fit:t*t*(3-2*t)};
}
