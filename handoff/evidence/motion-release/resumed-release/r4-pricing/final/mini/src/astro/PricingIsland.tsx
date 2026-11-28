import PricingConfigurator from './PricingConfigurator';
import { ScopedMotion } from './MotionPreference';

export default function PricingIsland({initialSlug}: {initialSlug?: string} = {}) {
  return <ScopedMotion><PricingConfigurator initialSlug={initialSlug}/></ScopedMotion>;
}
