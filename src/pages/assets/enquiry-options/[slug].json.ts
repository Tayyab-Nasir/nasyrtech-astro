import type { APIRoute, GetStaticPaths } from 'astro';
import { enquiryCatalog } from '../../../astro/enquiry-catalog.server';

export const getStaticPaths = (() => enquiryCatalog.offers.map(offer => ({
  params:{slug:offer.slug}, props:{offer},
}))) satisfies GetStaticPaths;
export const GET:APIRoute = ({props}) => new Response(JSON.stringify(props.offer),{
  headers:{'Content-Type':'application/json; charset=utf-8'},
});
