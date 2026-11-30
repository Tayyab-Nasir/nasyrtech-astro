import * as THREE from 'three';
import { createVenue } from './model/venue';
import { flightPose } from './model/flight-pose';
import { fixture } from '../fixture';
import type { StandId } from './ground';

export type CameraMode = 'overview' | 'seats' | 'view' | 'tunnel';
type Pose = { position: THREE.Vector3; target: THREE.Vector3; fov: number; up?: THREE.Vector3 };
type Target = { id:string; mesh:THREE.Object3D };
type Flight = {
  elapsed: number; lastFrame?: number; duration: number;
  start: THREE.Vector3; startRotation: THREE.Quaternion; startFov: number;
  fromMap: boolean; toMap: boolean; reveal: boolean; offset: THREE.Vector3;
};
const up = new THREE.Vector3(0, 1, 0);
const aim = new THREE.Vector3(0, .76, 0);
const toDegrees = THREE.MathUtils.radToDeg;
const toRadians = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const csv = (vec: THREE.Vector3) => vec.toArray().map(n => n.toFixed(4)).join(',');

export class VenueCamera {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(53, 1, .07, 900);
  readonly model: ReturnType<typeof createVenue>;
  readonly canvas: HTMLCanvasElement;
  mode: CameraMode = 'overview';
  stand: StandId = 'north';
  seat = 'b12';
  yaw = 0;
  pitch = 0;
  tunnelProgress = 0;
  settled = true;
  private readonly host: HTMLElement;
  private width = 0;
  private height = 0;
  private ratio = 0;
  private software = false;
  private shadowsCutaway: boolean | undefined;
  private visible = true;
  private disposed = false;
  private timestamp = 0;
  private scrollValue = 0;
  private facing = 0;
  private homePitch = 0;
  private flight?: Flight;
  private raf = 0;
  private readonly ray = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly scratch = new THREE.Vector3();
  private readonly rotation = new THREE.Object3D();
  private readonly resize: ResizeObserver;
  private readonly reduced = matchMedia('(prefers-reduced-motion:reduce)');

  constructor(host: HTMLElement, private readonly painted: (camera: VenueCamera) => void,
      private readonly lost: () => void, private readonly motionPreference?: () => boolean) {
    this.host = host;
    const canvas = document.createElement('canvas');
    const options: WebGLContextAttributes = {antialias:true,powerPreference:'high-performance',alpha:false,stencil:false};
    const context = canvas.getContext('webgl2',options);
    if (!context) throw new Error('WebGL 2 is unavailable');
    this.renderer = new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:false,stencil:false});
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.model = createVenue();
    const gl = this.renderer.getContext();
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    if (debug) this.software = /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)));
    this.canvas = this.renderer.domElement;
    this.canvas.dataset.venueCamera = '';
    this.canvas.tabIndex = -1;
    this.canvas.setAttribute('role','img');
    this.canvas.setAttribute('aria-label','Interactive 3D model of the '+fixture.ground+' concept stadium');
    this.canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); this.lost(); }, { once:true });
    this.setModelMode('overview');
    host.append(this.canvas);
    this.resize = new ResizeObserver(() => this.request());
    this.resize.observe(host);
    this.reduced.addEventListener('change', this.onMotionChange);
    this.host.dataset.cameraMode = this.mode;
    this.model.ready.then(() => {
      if (this.disposed) return;
      // The cutaway and tunnel use different fog and lighting programs from the rows.
      // Compile the seating variant as the walk loads, before a click can reveal it.
      if (!this.flight && (this.mode === 'tunnel' || this.mode === 'overview')) {
        this.model.compileSeating(this.renderer,this.camera);
      }
      this.canvas.dataset.materials='ready';
      this.request();
    })
      .catch(() => { this.canvas.dataset.materials='fallback'; this.request(); });
  }

  private get motionEnabled() { return this.motionPreference?.() ?? !this.reduced.matches; }

  private setModelMode(mode: CameraMode, stand?: StandId, seat?: string) {
    this.model.setMode(mode, stand, seat);
    const cutaway = mode === 'overview';
    if (this.shadowsCutaway !== cutaway) {
      this.shadowsCutaway = cutaway;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  private onMotionChange = () => {
    if (this.motionEnabled) return;
    if (this.flight?.reveal) this.setModelMode(this.mode, this.stand, this.seat);
    this.flight = undefined;
    this.request();
  };

  setVisible(visible: boolean) {
    this.visible = visible;
    if (!visible && this.flight) this.flight.lastFrame = undefined;
    if (visible) this.request();
  }

  setMode(mode: CameraMode, stand: StandId = this.stand, seat = this.seat, animate = true) {
    const previous = this.mode;
    const entering = mode !== previous || (mode !== 'overview' && (stand !== this.stand || seat !== this.seat));
    if (!entering && animate && this.flight) return;
    this.mode = mode;
    this.stand = stand;
    this.seat = seat;
    this.host.dataset.cameraMode = mode;
    this.canvas.dataset.cameraMode = mode;
    this.canvas.tabIndex = mode === 'view' ? 0 : -1;
    this.canvas.setAttribute('aria-label', mode === 'view'
      ? '360 degree view from your seat. Drag or use the arrow keys to look around. Home faces the pitch.'
      : mode === 'tunnel' ? 'West Stand players’ tunnel, looking across halfway.' : 'Interactive stadium model. Choose a highlighted block or seat.');
    if (mode === 'view') {
      const eye = this.model.seats[stand][seat].eye;
      const direction = aim.clone().sub(eye).normalize();
      this.facing = toDegrees(Math.atan2(direction.x, -direction.z));
      this.homePitch = toDegrees(Math.asin(direction.y));
      this.yaw = 0;
      this.pitch = this.homePitch;
    }
    const flying = entering && animate && this.motionEnabled && this.width > 0 && previous !== 'tunnel' && mode !== 'tunnel';
    // The roof stays lifted until the incoming camera has crossed the lip of the bowl.
    const reveal = flying && previous === 'overview' && mode === 'seats';
    if (!reveal) this.setModelMode(mode, stand, seat);
    this.canvas.dataset.cutaway = String(mode === 'overview');
    this.flight = undefined;
    if (flying) {
      const fromMap = previous === 'overview', toMap = mode === 'overview';
      // Approach from the pitch side so the camera stays clear of the terraces.
      const inward = this.model.seats[stand][seat].forward;
      const across = new THREE.Vector3().crossVectors(inward, up);
      const wide = fromMap || toMap;
      const offset = wide ? inward.clone().multiplyScalar(25).addScaledVector(across, 9)
        : across.multiplyScalar(mode === 'view' ? 1.15 : -.85).addScaledVector(up, 1.45);
      this.flight = { elapsed:0, duration:wide ? 1850 : previous===mode ? 850 : 1450,
        start:this.camera.position.clone(), startRotation:this.camera.quaternion.clone(),
        startFov:this.camera.fov, fromMap, toMap, offset, reveal };
    }
    this.settled = !flying;
    this.request();
  }

  scroll(value: number) {
    const amount = this.motionEnabled ? clamp(value,0,1) : 0;
    if (Math.abs(this.scrollValue - amount) < .001) return;
    this.scrollValue = amount;
    if (this.mode === 'overview') this.request();
  }

  look(yaw: number, pitch: number) {
    if (this.mode !== 'view' || this.flight) return;
    this.yaw = THREE.MathUtils.euclideanModulo(yaw + 180, 360) - 180;
    this.pitch = clamp(pitch,-89,89);
    this.request();
  }

  resetLook() { this.look(0, this.homePitch); }

  walk(fraction: number) {
    this.tunnelProgress = clamp(fraction,0,1);
    if (this.mode === 'tunnel') {
      const roofOff = this.tunnelProgress >= .815;
      if (roofOff !== (this.canvas.dataset.cutaway === 'true')) {
        this.setModelMode(roofOff ? 'overview' : 'tunnel');
        this.canvas.dataset.cutaway = String(roofOff);
      }
      this.request();
    }
  }

  highlight(section: string|null, seat: string|null) {
    this.model.highlightSection(section);
    this.model.highlightSeat(seat);
    this.request();
  }

  hit(clientX: number, clientY: number): string | null {
    if (!this.settled || (this.mode !== 'overview' && this.mode !== 'seats')) return null;
    const bounds = this.canvas.getBoundingClientRect();
    this.pointer.set(2*(clientX-bounds.left)/bounds.width-1,1-2*(clientY-bounds.top)/bounds.height);
    this.ray.setFromCamera(this.pointer,this.camera);
    const items: Target[] = this.mode === 'overview' ? this.model.sections : Object.values(this.model.seats[this.stand]);
    const candidates = items.map(item => item.mesh);
    const hit = this.ray.intersectObjects(candidates,false)[0];
    return hit ? items[candidates.indexOf(hit.object)]?.id ?? null : null;
  }

  nearbyChair() {
    return this.mode==='seats' && this.settled ? this.model.inspectUnreleased?.(this.stand,this.ray) ?? null : null;
  }

  project(world: THREE.Vector3) {
    const v = this.scratch.copy(world).project(this.camera);
    return { x:(v.x + 1)*this.width*.5, y:(1-v.y)*this.height*.5, visible:v.z >= -1 && v.z <= 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 };
  }

  request() {
    if (!this.raf && this.visible && !this.disposed) this.raf = requestAnimationFrame(this.paint);
  }

  renderNow() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.paint(performance.now());
  }

  private pose(): Pose {
    const aspect = this.width / this.height;
    if (this.mode === 'overview') {
      const p = this.model.overviewPose(aspect);
      // Wheel/trackpad motion keeps the stadium centre fixed as the camera descends.
      const position = p.position.clone().lerp(p.target, .12*this.scrollValue);
      return { ...p, position };
    }
    if (this.mode === 'seats') return this.model.bankPose(this.stand,aspect);
    if (this.mode === 'tunnel') return this.walkPose(aspect);
    const eye = this.model.seats[this.stand][this.seat].eye;
    const yaw = toRadians(this.facing + this.yaw), pitch = toRadians(this.pitch);
    const target = new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch));
    return { position:eye, target:target.add(eye), fov:aspect<1?68:60 };
  }

  private walkPose(aspect: number): Pose {
    return flightPose(this.model,this.tunnelProgress,aspect);
  }

  private paint = (now: number) => {
    this.raf = 0;
    if (this.disposed || !this.visible) return;
    this.width = this.host.clientWidth;
    this.height = this.host.clientHeight;
    if (!this.width || !this.height) return;
    const p = this.pose();
    this.rotation.position.copy(p.position);
    this.rotation.up.copy(p.up ?? up);
    // A camera's viewing direction is its negative Z, unlike a generic Object3D.
    const matrix = new THREE.Matrix4().lookAt(p.position,p.target,this.rotation.up);
    this.rotation.quaternion.setFromRotationMatrix(matrix);
    const flight = this.flight;
    // Shader compilation, a hidden tab or a long frame must not consume the shot.
    if (flight) {
      flight.elapsed += flight.lastFrame === undefined ? 0 : clamp(now-flight.lastFrame, 0, 55);
      flight.lastFrame = now;
    }
    const t = flight ? Math.min(1,flight.elapsed/flight.duration) : 1;
    this.settled = t >= 1;
    if (flight && flight.reveal && t >= .75) {
      this.setModelMode(this.mode,this.stand,this.seat);
      flight.reveal=false;
    }
    this.camera.fov = p.fov;
    if (flight && !this.settled) {
      const eased = THREE.MathUtils.smootherstep(t,0,1);
      // Lose altitude early on approach, then dolly along the rows at human scale.
      const travel = flight.fromMap ? 1-(1-eased)**2 : flight.toMap ? eased**2 : eased;
      this.camera.position.lerpVectors(flight.start,p.position,travel)
        .addScaledVector(flight.offset,4*travel*(1-travel));
      if (flight.fromMap && this.mode === 'seats') {
        // Acquire the selected bank as it grows in frame, then keep it centred.
        this.rotation.quaternion.setFromRotationMatrix(matrix.lookAt(this.camera.position,p.target,up));
        this.camera.quaternion.slerpQuaternions(flight.startRotation,this.rotation.quaternion,
          THREE.MathUtils.smootherstep(t,0,.65));
      } else {
        const turn = this.mode === 'view' ? THREE.MathUtils.smootherstep(t,.16,.96) : eased;
        this.camera.quaternion.slerpQuaternions(flight.startRotation,this.rotation.quaternion,turn);
      }
      this.camera.fov = THREE.MathUtils.lerp(flight.startFov,p.fov,eased);
    } else {
      this.flight = undefined;
      this.camera.position.copy(p.position);
      this.camera.quaternion.copy(this.rotation.quaternion);
    }
    // Software GL uses fewer pixels in motion and redraws at final resolution on arrival.
    const pixels = this.software ? (this.settled ? 1450000 : 560000) : 2350000;
    const ratio = Math.min(devicePixelRatio || 1,1.75, Math.sqrt(pixels/(this.width*this.height)));
    if (this.ratio !== ratio || this.canvas.width !== Math.floor(this.width*ratio) || this.canvas.height !== Math.floor(this.height*ratio)) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(this.width,this.height,false);
      this.ratio = ratio;
    }
    this.camera.aspect = this.width/this.height;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.renderer.render(this.model.scene,this.camera);
    const data = this.canvas.dataset;
    data.eye = csv(this.camera.position);
    data.forward = csv(this.camera.getWorldDirection(this.scratch));
    data.vfov = this.camera.fov.toFixed(2);
    data.yaw = this.yaw.toFixed(2); data.pitch = this.pitch.toFixed(2);
    data.flight = this.settled ? 'settled' : 'moving';
    data.frame = String(++this.timestamp);
    this.painted(this);
    if (!this.settled) this.request();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resize.disconnect();
    this.reduced.removeEventListener('change',this.onMotionChange);
    this.canvas.remove();
    this.model.dispose();
    this.renderer.dispose();
  }
}
