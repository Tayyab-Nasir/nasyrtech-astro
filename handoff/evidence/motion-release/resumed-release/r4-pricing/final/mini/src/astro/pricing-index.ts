import { services } from '../content';
import { offerings } from '../service-offerings';
import type { PricingIndex } from './pricing-intent';

export const pricingIndex: PricingIndex = services.map((family, i) => ({
  category: family.id, offers: offerings.filter(offer => offer.parent === i).map(offer => offer.slug),
}));
