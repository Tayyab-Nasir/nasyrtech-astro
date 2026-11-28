const retryKey = 'nasyrtech-preload-retry';
const retryCooldown = 60_000;

/** Recover from a stale, lazily loaded bundle after the site is updated. */
export function installPreloadRecovery() {
  let hasEditedInput = false;
  let noticeShown = false;

  // Avoid automatically refreshing after a visitor has typed or selected data.
  const markEdited = () => { hasEditedInput = true; };
  document.addEventListener('input', markEdited, true);
  document.addEventListener('change', markEdited, true);

  function hasEnteredData() {
    return Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select')).some(field => {
      if (field instanceof HTMLSelectElement) return field.selectedIndex > 0;
      if (field instanceof HTMLInputElement) {
        if (['checkbox', 'radio'].includes(field.type)) return field.checked !== field.defaultChecked;
        if (['hidden', 'button', 'submit', 'reset'].includes(field.type)) return false;
      }
      return field.value.trim().length > 0;
    });
  }

  function showNotice() {
    if (noticeShown) return;
    noticeShown = true;
    const notice = document.createElement('div');
    notice.className = 'preload-recovery';
    notice.setAttribute('role', 'alert');
    const message = document.createElement('p');
    message.textContent = 'This part of the page could not load. Copy any information you have entered, then reload the page.';
    const reload = document.createElement('button');
    reload.type = 'button';
    reload.textContent = 'Reload page';
    reload.addEventListener('click', () => window.location.reload());
    notice.append(message, reload);
    document.body.append(notice);
  }

  window.addEventListener('vite:preloadError', event => {
    if (navigator.onLine && !hasEditedInput && !hasEnteredData()) {
      try {
        const previous = Number(window.sessionStorage.getItem(retryKey));
        const now = Date.now();
        if (!previous || now - previous >= retryCooldown) {
          // Record the attempt before reloading to prevent a refresh loop.
          window.sessionStorage.setItem(retryKey, String(now));
          event.preventDefault();
          window.location.reload();
          return;
        }
      } catch {
        // Storage can be blocked; show a manual recovery instead of looping.
      }
    }
    showNotice();
  });
  return showNotice;
}
