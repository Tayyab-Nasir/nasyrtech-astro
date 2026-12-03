import { services } from '../content';
import { offerings } from '../service-offerings';
import { plansFor, priceSummary } from '../pricing-data';

// The form needs a label and a quotation. Product descriptions, media and
// comparison tables stay in the service and pricing bundles.
export const enquiryCatalog = {
  services: services.map(({id,title}) => ({id,title})),
  offers: offerings.map(offer => ({
    slug:offer.slug, title:offer.title, parent:offer.parent,
    plans: plansFor(offer).map(plan => ({
      name:plan.name, price:priceSummary(plan),
      summary:[plan.summary, plan.features[0], plan.revisions].join(' · '),
    })),
  })),
};
export type EnquiryCatalog = typeof enquiryCatalog;
