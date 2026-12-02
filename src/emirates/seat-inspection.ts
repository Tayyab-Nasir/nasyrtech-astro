import { MathUtils, Vector3 } from 'three';
import { floorY, type Seat } from './inventory';

// The seat centre is the origin of the cushion. The headrest is centred
// 19 cm aft of it and the pan is 54 cm above the floor.
export function seatInspection(seat:Seat, aspect:number) {
  const suite = seat.cabin.id === 'first' || seat.cabin.id === 'business';
  const window = seat.position === 'Window';
  const aisles = seat.cabin.id === 'economy' ? 1.35 : 1.53;
  const aisle = (Math.abs(seat.x) < aisles ? 1 : -1) * Math.sign(seat.x);
  const side = window ? Math.sign(seat.x) : aisle;
  // Portrait framing gives more of its narrower horizontal field to the IFE.
  const wide = MathUtils.smoothstep(aspect, .55, 1.5);
  const angle = window ? .14 + .27*wide : suite ? .15 + .26*wide : seat.position === 'Middle' ? .13 + .13*wide : .27 + .26*wide;
  const yaw = side * angle;
  const eye = new Vector3(seat.x + side * .035, floorY(seat.cabin.deck) + 1.29, seat.z - .045);
  return {eye, yaw, pitch: suite ? -.09 : -.105, aisle};
}

// Looking over a shoulder raises the eye above the headrest and shifts it
// toward the row opening. At a full turn the eye returns exactly to neutral.
export function headPosition(seated:ReturnType<typeof seatInspection>, yaw:number) {
  const eye=seated.eye.clone(),rear=MathUtils.smoothstep(-Math.cos(yaw),-.1,.9);
  eye.y+=.185*rear;
  eye.x+=rear*(seated.aisle*.17+Math.sin(yaw)*.05);
  return eye;
}
