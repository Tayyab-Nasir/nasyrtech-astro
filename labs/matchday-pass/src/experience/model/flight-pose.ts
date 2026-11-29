import * as T from 'three';
import type { Pose } from './venue';
import layout from '../venue-layout.json';

type VenuePoses = {
  tunnelPose(progress: number, aspect: number): Pose;
  overviewPose(aspect: number): Pose;
};

const pitchsideProgress = layout.walkout.pitchside;
export const roofBlend = (progress: number) => T.MathUtils.smootherstep(progress, .70, .93);

type Key = [time: number, value: T.Vector3];
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// Time-scaled Hermite tangents give the two sides of each knot the same velocity.
function curve(keys: Key[], time: number, firstVelocity: T.Vector3) {
  let i = 0;
  while (i < keys.length - 2 && time > keys[i + 1][0]) i++;
  const [a, start] = keys[i], [b, end] = keys[i + 1];
  const dt = b - a, u = T.MathUtils.clamp((time - a) / dt, 0, 1);
  const tangent = (index: number) => {
    if (!index) return firstVelocity;
    if (index === keys.length - 1) return v(0, 0, 0);
    const [before, p] = keys[index - 1], [after, q] = keys[index + 1];
    return q.clone().sub(p).divideScalar(after - before);
  };
  const u2 = u*u, u3 = u2*u;
  return start.clone().multiplyScalar(2*u3 - 3*u2 + 1)
    .addScaledVector(tangent(i), (u3 - 2*u2 + u)*dt)
    .addScaledVector(end, -2*u3 + 3*u2)
    .addScaledVector(tangent(i + 1), (u3 - u2)*dt);
}

export function flightPose(venue: VenuePoses, progress: number, aspect: number): Pose {
  const t = T.MathUtils.clamp(progress, 0, 1);
  if (t <= pitchsideProgress) return venue.tunnelPose(t / pitchsideProgress, aspect);
  const finish = venue.overviewPose(aspect);
  if (t === 1) return finish;
  const exit = venue.tunnelPose(1, aspect);
  const entry = venue.tunnelPose(0, aspect);
  const height = finish.position.y;
  // Pass the threshold on its original axis, then sweep low across halfway.
  // The camera crosses a mowing stripe laterally before banking over the centre spot.
  const position = curve([
    [pitchsideProgress, exit.position], [.472, v(-32.4,1.82,1.68)], [.522, v(-22.2,2.46,6.65)],
    [.552, v(-14.5,3.02,8.55)], [.581, v(-8.35,4.88,7.18)], [.611, v(-3.56,8.70,4.23)],
    [.640, v(-1.05,13.15,1.44)], [.671, v(0,17.95,0)], [.707, v(0,23.0,0)],
    [.749, v(0,32.7,0)], [.796, v(finish.position.x*.035,height*.227,finish.position.z*.035)],
    [.866, v(finish.position.x*.34,height*.515,finish.position.z*.34)],
    [.941, v(finish.position.x*.864,height*.889,finish.position.z*.864)], [1, finish.position],
  ], t, exit.position.clone().sub(entry.position).divideScalar(pitchsideProgress));
  const target = curve([
    [pitchsideProgress, exit.target], [.472, v(-5.15,3.55,-4.4)], [.522, v(19.3,6.12,-12.27)],
    [.552, v(17.2,5.9,-8.02)], [.581, v(8.23,2.55,-.92)], [.611, v(3.08,.40,1.24)],
    [.640, v(.79,.12,.49)], [.671, v(0,.06,0)], [.707, v(0,.06,0)], [.749, v(0,.06,0)],
    [.796, v(0,.27,0)], [.866, v(0,2.15,0)], [.941, v(0,6.35,0)], [1, finish.target],
  ], t, exit.target.clone().sub(entry.target).divideScalar(pitchsideProgress));
  const nod = T.MathUtils.smootherstep(t,.571,.681)*Math.PI/2;
  // Keep the horizon level in the lateral pass. Resolve portrait north-up while
  // the centre circle fills the frame and the camera is already looking down.
  const turn = aspect<.85 ? -T.MathUtils.smootherstep(t,.613,.777)*Math.PI/2 : 0;
  const up = v(Math.cos(turn)*Math.sin(nod),Math.cos(nod),Math.sin(turn)*Math.sin(nod));
  const fov = T.MathUtils.lerp(exit.fov, finish.fov, T.MathUtils.smootherstep(t, .735, .987));
  return {position, target, up, fov};
}
