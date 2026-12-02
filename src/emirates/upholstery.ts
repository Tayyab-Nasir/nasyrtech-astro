import * as T from 'three';

// The seat map and passenger inspection share these original, seamless PBR
// swatches. The grain relief lives in tangent space so it responds to light
// as the passenger moves around a seat.
export const upholstery = {
  leather: new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: .55, clearcoat: .16, clearcoatRoughness: .47,
    normalScale: new T.Vector2(.43, .43),
  }),
  quilt: new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: .58, clearcoat: .10, clearcoatRoughness: .50,
    normalScale: new T.Vector2(.66, .66),
  }),
  brocade: new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: .78, sheen: .36, sheenRoughness: .72,
    sheenColor: new T.Color('#e4d7c4'), normalScale: new T.Vector2(.32, .32),
  }),
  cloth: new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: .88, sheen: .32, sheenRoughness: .78,
    sheenColor: new T.Color('#c3ccd2'), normalScale: new T.Vector2(.51, .51),
  }),
};

let loading: Promise<void> | undefined;

export function loadSeatMaterials() {
  if (loading) return loading;
  const loader = new T.TextureLoader();
  const swatches = [
    {material: upholstery.leather, name: 'nappa', repeat: [10, 6]},
    {material: upholstery.quilt, name: 'saddle', repeat: [1, 1]},
    {material: upholstery.cloth, name: 'twill', repeat: [3, 3]},
    {material: upholstery.brocade, name: 'brocade', repeat: [1.5, 1]},
  ];
  loading = Promise.all(swatches.flatMap(({material, name, repeat}) =>
    (['color', 'normal'] as const).map(async channel => {
      if (name === 'brocade' && channel === 'normal') return;
      try {
        const path = '/images/emirates-seat-experience/materials/' + name + '-' + channel + '.webp';
        const texture = await loader.loadAsync(path);
        texture.wrapS = texture.wrapT = T.RepeatWrapping;
        texture.repeat.set(repeat[0], repeat[1]);
        texture.anisotropy = 4;
        if (channel === 'color') {
          texture.colorSpace = T.SRGBColorSpace;
          material.map = texture;
        } else {
          material.normalMap = texture;
        }
        material.needsUpdate = true;
      } catch {
        // The base physical material remains usable on a partial connection.
      }
    })
  )).then(() => {
    upholstery.brocade.normalMap = upholstery.cloth.normalMap;
    upholstery.brocade.needsUpdate = true;
  });
  return loading;
}
