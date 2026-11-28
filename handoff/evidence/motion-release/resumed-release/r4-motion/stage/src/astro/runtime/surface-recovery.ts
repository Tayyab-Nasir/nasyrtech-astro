// Optional imports must never reload a live document. Keep recovery outside
// the React roots (and outside the shell which can be inert during the intro).
const failed = new Map<Element, () => void>();
const pendingPreloads = new Set<Event & {payload?: unknown}>();
let notice: HTMLElement | undefined, message: HTMLParagraphElement, retry: HTMLButtonElement;
let installed = false, untracked = false;

function paint() {
  if (!failed.size && !untracked) { notice?.remove(); notice = undefined; return; }
  if (!notice) {
    notice = document.createElement('aside');
    notice.className = 'preload-recovery';
    notice.setAttribute('role', 'alert');
    message = document.createElement('p');
    const advice = document.createElement('p');
    const email = document.createElement('a');
    email.href = 'mailto:contact@nasyrtech.com'; email.textContent = 'contact@nasyrtech.com';
    advice.append('Copy any unsent details before reloading. To contact the studio without the assistant, email ', email, '.');
    retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'Try again';
    retry.addEventListener('click', () => { for (const attempt of [...failed.values()]) attempt(); });
    notice.append(message, advice, retry);
    document.body.append(notice);
  }
  const names = [...new Set([...failed.keys()].map(el => el.getAttribute('data-recovery-label')).filter(Boolean))];
  message.textContent = `${names.length ? names.join(', ') : 'Part of this page'} could not load. Your page has not been reloaded.`;
  retry.hidden = !failed.size;
}

export function surfaceFailed(el: Element, attempt: () => void) {
  failed.set(el, attempt); paint();
}
export function surfaceRecovered(el: Element) { if (failed.delete(el)) paint(); }

// Vite dispatches first, then rejects the import with that exact payload. Claim
// one pending event, not a chunk name or a time window shared with other loads.
export function rethrowOptionalPreload(reason: unknown): never {
  for (const event of pendingPreloads) {
    if ('payload' in event && Object.is(event.payload, reason)) {
      pendingPreloads.delete(event);
      break;
    }
  }
  throw reason;
}

/** For entry/preload failures with no local retry owner. Do not preventDefault:
 * Vite must still reject the import so its owner can roll back native markup. */
export function installSurfaceRecovery() {
  if (installed) return;
  installed = true;
  window.addEventListener('vite:preloadError', event => {
    pendingPreloads.add(event);
    window.setTimeout(() => {
      if (pendingPreloads.delete(event) && !failed.size) { untracked = true; paint(); }
    }, 0);
  });
}
