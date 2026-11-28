import { artSrc } from '../../media-catalog';
export type FilmKind = 'studio' | 'product' | 'material' | 'tesla' | 'cdrc';
export const filmDetails = {
  studio: { title: 'NasyrTech / motion reel', label: 'Original NasyrTech studio motion reel', poster: artSrc('kinetic'), duration: '00:12', fileStem:'nasyrtech-studio', fourK:true },
  product: { title: 'Product motion study', label: 'Original VORA product campaign motion study', poster: artSrc('vora'), duration: '00:08', fileStem:'nasyrtech-product', fourK:true },
  material: { title: 'Material in motion / Mixkit', label: 'Blue ink moving underwater — footage from Mixkit', poster: '/images/material-poster.webp', duration: '00:12', fileStem:'nasyrtech-material', fourK:true },
  tesla: { title: 'Cybertruck / website footage', label: 'Vehicle footage from the completed Cybertruck showcase website', poster: artSrc('cybertruck-film'), duration:'00:10', fileStem:'project-cybertruck', fourK:false },
  cdrc: { title: 'CDRC / website film', label:'Architecture and CDRC logo animation from the completed website', poster:artSrc('cdrc-film'), duration:'00:24', fileStem:'project-cdrc', fourK:true },
};
