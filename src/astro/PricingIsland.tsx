import PricingConfigurator from './PricingConfigurator';
import { ScopedMotion } from './MotionPreference';

export default function PricingIsland() {
  return <ScopedMotion><PricingConfigurator/></ScopedMotion>;
}
