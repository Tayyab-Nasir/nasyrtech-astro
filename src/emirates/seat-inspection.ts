import { Vector3 } from 'three';
import { floorY, type Seat } from './inventory';

// Place the lens inside the footwell of a suite or above the gap between rows.
// Looking back from here reveals the booked chair, its console and its neighbors.
export function seatInspection(seat:Seat) {
  const cabin=seat.cabin.id;
  const suite=cabin==='first'||cabin==='business';
  const towardsAisle=(Math.abs(seat.x)<1.4 ? 1 : -1)*Math.sign(seat.x);
  const offset=suite ? .24 : cabin==='premium' ? .35 : .29;
  const reach=cabin==='first' ? 1.28 : cabin==='business' ? .94 : cabin==='premium' ? .80 : .64;
  const floor=floorY(seat.cabin.deck);
  const eye=new Vector3(seat.x+towardsAisle*offset, floor+(suite?1.47:1.54), seat.z-reach);
  const subject=new Vector3(seat.x, floor+.88, seat.z+.13);
  const direction=subject.sub(eye).normalize();
  return {eye, yaw:Math.atan2(direction.x,-direction.z), pitch:Math.asin(direction.y)};
}
