import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ExtrudeGeometry, MathUtils, Path, PMREMGenerator, Shape, Vector2 } from 'three';
import type { Group } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { MotionValue } from 'framer-motion';
import gsap from 'gsap';
import { brandContours } from './brand-contours';
import type { BrandContour } from './brand-contours';

type Input = { x: MotionValue<number>; y: MotionValue<number>; progress: MotionValue<number>; replay: number; symbolOnly: boolean; presentation: 'studio' | 'intro'; onReady: () => void };
function inside(point: [number, number], polygon: [number, number][]) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
  }
  return result;
}
function geometry(contours: BrandContour[], width: number, height: number, depth: number) {
  const shapes = contours.filter(c => !c.hole).map(contour => {
    const shape = new Shape(contour.points.map(([x, y]) => new Vector2((x - .5) * width, (y - .5) * height)));
    for (const hole of contours.filter(c => c.hole && inside(c.points[0], contour.points)))
      shape.holes.push(new Path(hole.points.map(([x, y]) => new Vector2((x - .5) * width, (y - .5) * height))));
    return shape;
  });
  const model = new ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .018, bevelThickness: .018, curveSegments: 20 });
  model.translate(0, 0, -depth / 2);
  return model;
}
function StudioLighting() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const generator = new PMREMGenerator(gl), room = new RoomEnvironment();
    const texture = generator.fromScene(room, .04, .1, 100, { size:128 }), previous = scene.environment;
    scene.environment = texture.texture;
    room.dispose(); generator.dispose();
    return () => { scene.environment = previous; texture.dispose(); };
  }, [gl, scene]);
  return <><ambientLight intensity={.5}/><directionalLight position={[3, 4, 5]} intensity={3}/><directionalLight position={[-4, -1, 2]} intensity={1.5} color="#9ebaff"/></>;
}
function CameraFit({ symbolOnly }: { symbolOnly: boolean }) {
  const camera = useThree(s => s.camera), invalidate = useThree(s => s.invalidate);
  const aspect = useThree(s => s.size.width / s.size.height);
  useEffect(() => {
    camera.position.z = symbolOnly ? 6.2 : Math.max(7.8, 15.7 / Math.max(.5, aspect));
    invalidate();
  }, [camera, aspect, symbolOnly, invalidate]);
  return null;
}
function LogoModel({ x, y, progress, replay, symbolOnly, presentation, onReady }: Input) {
  const ref = useRef<Group>(null), spinning = useRef(false), invalidate = useThree(s => s.invalidate);
  const model = useMemo(() => geometry(brandContours.symbol, symbolOnly ? 2.4 : 1.65, symbolOnly ? 2.25 : 1.55, .24), [symbolOnly]);
  const lettering = useMemo(() => symbolOnly ? null : geometry(brandContours.lettering, 4.9, .92, .12), [symbolOnly]);
  useEffect(() => () => { model.dispose(); lettering?.dispose(); }, [model, lettering]);
  useEffect(() => {
    const off = [x, y, progress].map(value => value.on('change', invalidate));
    onReady(); invalidate();
    return () => off.forEach(stop => stop());
  }, [x, y, progress, invalidate, onReady]);
  useEffect(() => {
    const group = ref.current;
    if (!group) return;
    spinning.current = true;
    const timeline = gsap.timeline({ onUpdate: invalidate, onComplete: () => { spinning.current = false; invalidate(); } });
    const opening = presentation === 'intro' && !replay;
    timeline.fromTo(group.rotation, { x: opening ? .4 : .28, y: replay ? -.25 : opening ? -1.9 : -.75, z: opening ? -.08 : 0 }, { x: .14, y: replay ? Math.PI * 2 - .25 : -.25, z: 0, duration: replay ? 1.35 : opening ? 1.25 : .9, ease: 'power3.inOut' });
    timeline.fromTo(group.scale, { x: opening ? .68 : .9, y: opening ? .68 : .9, z: opening ? .68 : .9 }, { x: 1, y: 1, z: 1, duration: opening ? 1.1 : .8, ease: 'back.out(1.5)' }, 0);
    return () => { timeline.kill(); spinning.current = false; };
  }, [replay, presentation, invalidate]);
  useFrame((_, delta) => {
    if (!ref.current || spinning.current) return;
    const group = ref.current;
    group.rotation.y = MathUtils.euclideanModulo(group.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    const targetX = .14 - y.get() * .6, targetY = -.25 + x.get() * .95, targetZ = (progress.get() - .5) * .13;
    group.rotation.x = MathUtils.damp(group.rotation.x, targetX, 8, delta);
    group.rotation.y = MathUtils.damp(group.rotation.y, targetY, 8, delta);
    group.rotation.z = MathUtils.damp(group.rotation.z, targetZ, 8, delta);
    if (Math.abs(group.rotation.x - targetX) + Math.abs(group.rotation.y - targetY) + Math.abs(group.rotation.z - targetZ) > .001) invalidate();
  });
  const materials = <><meshPhysicalMaterial attach="material-0" color="#2447ff" metalness={.45} roughness={.23} clearcoat={1} clearcoatRoughness={.12}/><meshPhysicalMaterial attach="material-1" color="#122ca5" metalness={.65} roughness={.2} clearcoat={1}/></>;
  return <group ref={ref} position={symbolOnly ? [0, 0, 0] : [.25, 0, 0]}>
    <mesh geometry={model} position={symbolOnly ? [0, 0, 0] : [-2.9, 0, .03]}>{materials}</mesh>
    {lettering && <mesh geometry={lettering} position={[.75, -.015, 0]}>{materials}</mesh>}
  </group>;
}
export default function BrandDepthScene(props: Input) {
  return <Canvas frameloop="demand" dpr={[1, 1.25]} camera={{ position: [0, 0, props.symbolOnly ? 6.2 : 7.8], fov: 30 }}
    gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }} fallback={null}>
    <CameraFit symbolOnly={props.symbolOnly}/><StudioLighting/><LogoModel {...props}/>
  </Canvas>;
}
