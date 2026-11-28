import { useEffect, useRef } from "react";
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  TorusKnotGeometry,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export default function Sculpture({ motion }: { motion: boolean }) {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = mount.current;
    if (!element) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    element.appendChild(renderer.domElement);
    const scene = new Scene();
    const camera = new PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(0, 0, 8.8);
    const generator = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = generator.fromScene(room, 0.04);
    scene.environment = env.texture;
    room.dispose();
    generator.dispose();
    scene.add(new HemisphereLight(0xffffff, 0x103e78, 2));
    const key = new DirectionalLight(0xffffff, 4);
    key.position.set(-3, 5, 4);
    scene.add(key);
    const rim = new DirectionalLight(0x8dceff, 5);
    rim.position.set(4, -2, 2);
    scene.add(rim);
    const geometry = new TorusKnotGeometry(1.18, 0.4, 180, 32, 2, 3);
    const material = new MeshPhysicalMaterial({
      color: new Color("#e8e5e6"),
      metalness: 1,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 2.2,
    });
    const knot = new Mesh(geometry, material);
    const group = new Group();
    group.add(knot);
    scene.add(group);
    group.rotation.set(0.25, -0.35, 0.1);
    let pointerX = 0,
      pointerY = 0,
      visible = true,
      elapsed = 0,
      previous = 0;
    function draw(time = 0) {
      if (!visible || document.hidden) return;
      const delta = previous ? Math.min((time - previous) / 1000, 0.05) : 0;
      previous = time;
      elapsed += delta;
      if (motion) {
        group.rotation.y += delta * 0.13;
        knot.rotation.x += (pointerY * 0.18 - knot.rotation.x) * 0.035;
        knot.rotation.z += (pointerX * 0.18 - knot.rotation.z) * 0.035;
        group.position.y = Math.sin(elapsed * 0.55) * 0.08;
      }
      renderer.render(scene, camera);
    }
    const resize = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      draw();
    });
    resize.observe(element);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      if (motion) renderer.setAnimationLoop(visible ? draw : null);
      else draw();
    });
    observer.observe(element);
    const move = (e: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      pointerX = ((e.clientX - bounds.left) / bounds.width - 0.5) * 2;
      pointerY = ((e.clientY - bounds.top) / bounds.height - 0.5) * 2;
    };
    const visibility = () => {
      previous = 0;
      if (motion)
        renderer.setAnimationLoop(!document.hidden && visible ? draw : null);
    };
    element.parentElement?.parentElement?.addEventListener(
      "pointermove",
      move,
      { passive: true },
    );
    document.addEventListener("visibilitychange", visibility);
    if (motion) renderer.setAnimationLoop(draw);
    else draw();
    return () => {
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      element.parentElement?.parentElement?.removeEventListener(
        "pointermove",
        move,
      );
      renderer.setAnimationLoop(null);
      geometry.dispose();
      material.dispose();
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [motion]);
  return <div ref={mount} className="sculpture-canvas" />;
}
