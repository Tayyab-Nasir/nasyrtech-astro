import { artSrc } from '../../media-catalog';
export type FilmKind = 'material' | 'tesla' | 'cdrc';
export const filmDetails = {
  material: { title: 'Material in motion / Mixkit', label: 'Blue ink moving underwater — footage from Mixkit', poster: '/images/material-poster.webp', duration: '00:12', fileStem:'nasyrtech-material', fourK:true },
  tesla: { title: 'Cybertruck / website footage', label: 'Vehicle footage from the completed Cybertruck showcase website', poster: artSrc('cybertruck-film'), duration:'00:10', fileStem:'project-cybertruck', fourK:false },
  cdrc: { title: 'CDRC / website film', label:'Architecture and CDRC logo animation from the completed website', poster:artSrc('cdrc-film'), duration:'00:24', fileStem:'project-cdrc', fourK:true },
};
