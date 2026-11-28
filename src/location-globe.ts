import {
  BufferGeometry, ClampToEdgeWrapping, Color, Group, Line, LineBasicMaterial, LinearFilter, Mesh,
  OrthographicCamera, Scene, ShaderMaterial, SphereGeometry, TextureLoader, Vector3, WebGLRenderer,
} from 'three';
import { globeRadius, landAsset, radians, studioGeography, toSphere } from './location-cartography';
import type { AtlasGeography, AtlasRenderer } from './location-cartography';

const vertexShader = `
  varying vec3 vLocal;
  varying vec3 vEye;
  void main() {
    vLocal = position;
    vEye = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

// The land texture carries geography only. Lighting, graticules and halftone scale with the sphere.
const fragmentShader = `
  uniform sampler2D land;
  varying vec3 vLocal;
  varying vec3 vEye;
  const float PI = 3.14159265;
  float rule(float degrees) {
    float d = abs(fract(degrees / 15.0 + .5) - .5);
    return 1.0 - smoothstep(0.0, max(fwidth(degrees / 15.0) * 1.1, .007), d);
  }
  void main() {
    vec3 n = normalize(vLocal), eye = normalize(vEye);
    float lon = atan(n.x, n.z), lat = asin(clamp(n.y, -1.0, 1.0));
    vec2 uv = vec2(.5 + lon / (2.0 * PI), .5 + lat / PI);
    float mask = texture2D(land, uv).a;
    float lit = clamp(dot(eye, normalize(vec3(-.52,.68,.80))) * .65 + .36, 0.0, 1.0);
    vec3 ocean = mix(vec3(.018,.055,.20), vec3(.14,.29,.84), lit);
    vec3 base = mix(vec3(.09,.20,.43), vec3(.31,.47,.86), lit);
    vec2 cells = vec2(lon * 66.0 * max(.25, cos(lat)), lat * 66.0);
    float distanceToDot = length(fract(cells + .5) - .5);
    float aa = clamp(max(fwidth(cells.x), fwidth(cells.y)) * .48, .04, .48);
    float dotInk = 1.0 - smoothstep(.23-aa, .23+aa, distanceToDot);
    vec3 continents = mix(base, mix(vec3(.33,.51,.79), vec3(.80,.89,1.0), lit), dotInk);
    vec3 surface = mix(ocean, continents, mask);
    float grid = max(rule(degrees(lon)), rule(degrees(lat)));
    surface = mix(surface, vec3(.51,.69,.99), grid * (.16 + .08 * lit));
    float rim = pow(1.0 - max(eye.z, 0.0), 3.7);
    surface += vec3(.065,.20,.44) * rim;
    gl_FragColor = vec4(surface, 1.0);
  }`;

function routesFrom(id: string, material: LineBasicMaterial, geography: AtlasGeography) {
  const routes = new Group();
  const start = new Vector3(...toSphere(geography.positions[id]));
  for (const otherId of geography.routeStops ?? Object.keys(geography.positions)) {
    if (otherId === id) continue;
    const end = new Vector3(...toSphere(geography.positions[otherId]));
    const angle = start.angleTo(end), denominator = Math.sin(angle);
    if (Math.abs(denominator) < .00001) continue;
    const points = Array.from({ length: 73 }, (_, i) => {
      const t = i / 72, height = .003 + Math.min(.10, angle * .054) * Math.sin(Math.PI * t);
      return start.clone().multiplyScalar(Math.sin((1-t)*angle)/denominator)
        .addScaledVector(end, Math.sin(t*angle)/denominator).multiplyScalar(1+height);
    });
    routes.add(new Line(new BufferGeometry().setFromPoints(points), material));
  }
  return routes;
}

export async function createGlobe(canvas: HTMLCanvasElement, geography = studioGeography): Promise<AtlasRenderer> {
  const options = { alpha: true, antialias: true, powerPreference: 'low-power' as const };
  const context = canvas.getContext('webgl2', options) as WebGL2RenderingContext | null;
  if (!context) throw new Error('3D rendering unavailable');
  const renderer = new WebGLRenderer({ canvas, context, ...options });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0, 0);
  const land = await new TextureLoader().loadAsync(landAsset).catch(error => {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  });
  land.wrapS = ClampToEdgeWrapping;
  land.magFilter = LinearFilter;
  const sphere = new SphereGeometry(1, 96, 64);
  const surface = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { land: { value: land } } });
  const rotation = new Group();
  rotation.add(new Mesh(sphere, surface));
  const scene = new Scene();
  scene.add(rotation);
  const camera = new OrthographicCamera(-1,1,1,-1,.1,10);
  camera.position.z = 4;
  const routeInk = new LineBasicMaterial({ color: new Color('#b9daff'), transparent: true, opacity: .77 });
  let routes: Group | undefined, active: string | undefined, w=0, h=0;
  function discardRoutes() {
    if (!routes) return;
    for (const line of routes.children) (line as Line).geometry.dispose();
    rotation.remove(routes);
  }
  return {
    draw(size, view, selected) {
      if (w !== size.width || h !== size.height) {
        w = size.width; h = size.height;
        const diameter = globeRadius(size) * 2;
        camera.left = -w/diameter; camera.right = w/diameter;
        camera.top = h/diameter; camera.bottom = -h/diameter;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
      if (active !== selected) {
        discardRoutes();
        active = selected;
        routes = routesFrom(selected, routeInk, geography);
        rotation.add(routes);
      }
      rotation.rotation.set(view.lat*radians, -view.lon*radians, 0, 'XYZ');
      renderer.render(scene, camera);
    },
    dispose() {
      discardRoutes();
      sphere.dispose(); surface.dispose(); routeInk.dispose(); land.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
