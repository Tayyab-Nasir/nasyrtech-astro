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
    map:veneer, color:veneer ? '#f9e7de' : '#987151', roughness:.34, metalness:0,
    clearcoat:.82, clearcoatRoughness:.20, bumpMap:veneer, bumpScale:.00032,
  });
  const carpet = new T.MeshStandardMaterial({
    map:weave, color:weave ? '#cad9f2' : '#514951', roughness:.97,
    bumpMap:weave,bumpScale:.00055,
  });
  const lining = new T.MeshStandardMaterial({
    map:panels, color:panels ? '#fffcf4' : '#cdc2ae', roughness:.53, side:T.DoubleSide,
    bumpMap:panels,bumpScale:.00085,
  });
  // The orthographic flight chart uses the site's Natural Earth coastline
  // artwork, the great-circle course and the same EK 003 trip as the booking.
  const screen = new T.MeshBasicMaterial({map:display, color:display ? '#f7fbff' : '#244452', toneMapped:false});
  if(display)screen.color.multiplyScalar(1.34);
  const cityScreen = destination ? new T.MeshBasicMaterial({map:destination, color:'#eef3f7', toneMapped:false}) : screen;
  return {wood, carpet, lining, screen, cityScreen, probe};
}

export type CabinFinishes = Awaited<ReturnType<typeof loadCabinFinishes>>;
