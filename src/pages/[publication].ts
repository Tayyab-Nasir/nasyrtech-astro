import type { APIRoute } from 'astro';
import { publications } from '../../scripts/prerender.mjs';

export function getStaticPaths() {
  return Object.keys(publications).map(publication => ({params: {publication}}));
}
export const GET: APIRoute = ({params}) => {
  const name = params.publication!;
  return new Response(publications[name](), {headers:{
    'Content-Type': name.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'application/json; charset=utf-8',
  }});
};
