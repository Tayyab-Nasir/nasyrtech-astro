import * as T from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

const cabinArt = '/images/emirates-seat-experience/cabin-';

export async function loadCabinFinishes(loader:T.TextureLoader) {
  async function colourMap(name:string) {
    const map = await loader.loadAsync(cabinArt + name + '.webp').catch(() => null);
    if (map) {
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
    }
    return map;
  }
  // The probe is a low-resolution, linear radiance reconstruction of the
  // window-lit Business cabin. It gives lacquer and metal interior reflections.
  const [veneer, weave, panels, display, destination, probe] = await Promise.all([
    colourMap('walnut'), colourMap('carpet'), colourMap('sidewall'), colourMap('flight-display'),
    colourMap('destination'),
    new HDRLoader().loadAsync(cabinArt + 'light.hdr').catch(() => null),
  ]);
  if (probe) probe.mapping = T.EquirectangularReflectionMapping;
  if (veneer) veneer.wrapS = veneer.wrapT = T.RepeatWrapping;
  if (weave) {
    weave.wrapS = weave.wrapT = T.RepeatWrapping;
    weave.repeat.set(8,64);
  }
  const wood = new T.MeshPhysicalMaterial({
    map:veneer, color:veneer ? '#ffffff' : '#987151', roughness:.40, metalness:0,
    clearcoat:.70, clearcoatRoughness:.24,
  });
  const carpet = new T.MeshStandardMaterial({
    map:weave, color:weave ? '#ffffff' : '#514951', roughness:.97,
  });
  const lining = new T.MeshStandardMaterial({
    map:panels, color:panels ? '#ffffff' : '#cdc2ae', roughness:.70, side:T.DoubleSide,
  });
  // The orthographic flight chart uses the site's Natural Earth coastline
  // artwork, the great-circle course and the same EK 003 trip as the booking.
  const screen = new T.MeshBasicMaterial({map:display, color:display ? '#e3e8ee' : '#244452', toneMapped:false});
  const cityScreen = destination ? new T.MeshBasicMaterial({map:destination, color:'#eef3f7', toneMapped:false}) : screen;
  return {wood, carpet, lining, screen, cityScreen, probe};
}

export type CabinFinishes = Awaited<ReturnType<typeof loadCabinFinishes>>;
