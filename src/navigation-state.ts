/** User-controlled fragments must never be able to abort page hydration. */
export function decodeFragment(hash: string): string {
  const fragment = hash.startsWith('#') ? hash.slice(1) : hash;
  try { return decodeURIComponent(fragment); }
  catch { return fragment; }
}
