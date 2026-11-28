import type { Page } from '../src/routes';
export const publications: Record<string, () => string>;
export const jsonLD: (value: unknown) => string;
export const noscriptCSS: string;
export function headFor(page:Page): { title:string; description:string; canonical:string; social:Record<string,string>; twitter:Record<string,string>; verification:Record<string,string>; noindex:boolean; schemas:unknown[] };
