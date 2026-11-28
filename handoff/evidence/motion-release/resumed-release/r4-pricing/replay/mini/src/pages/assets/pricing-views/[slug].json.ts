import type { APIRoute, GetStaticPaths } from 'astro';
import { offerings } from '../../../service-offerings';
import { nativePricingView } from '../../../astro/pricing-views.server';

// These are implementation assets, not a second catalog or public page set.
// Same component, prices, labels, focus targets and card markup as the island.
// The first offering is already in /pricing/ and needs no additional request.
export const getStaticPaths: GetStaticPaths = () => offerings.slice(1).map(({slug}) => ({params:{slug}}));
export const GET: APIRoute = ({params}) => {
  const slug=params.slug!;
  return new Response(nativePricingView(slug).json,{headers:{'Content-Type':'application/json'}});
};
