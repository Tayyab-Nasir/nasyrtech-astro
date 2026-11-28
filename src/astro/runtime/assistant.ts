import { enhance } from './surface';
import { rethrowOptionalPreload } from './surface-recovery';

const installed = new WeakSet<Element>();

// This preflight only refuses work; the optional reader must still authorize the sender.
function offerCounts(page: string) {
  let choiceModule: Promise<typeof import('../../analytics-choice')> | undefined;
  let started = false;
  async function check() {
    if (started) return;
    try {
      const browser = navigator as Navigator & {globalPrivacyControl?: boolean};
      if (browser.globalPrivacyControl === true || browser.doNotTrack === '1' ||
          window.__ntCountsWriteFailed || localStorage.getItem('nasyrtech-optional-counts') === 'off') return;
      const {browserChoice} = await (choiceModule ??= import('../../analytics-choice').catch(rethrowOptionalPreload));
      if (started || browserChoice() !== 'on') return;
      started = true;
      const {installSiteCounts} = await import('../../SiteAnalytics').catch(rethrowOptionalPreload);
      installSiteCounts(page); // Rechecks permission after the download.
    } catch { /* Blocked preference or sender: omit counts, never retry an import. */ }
  }
  window.addEventListener('pageshow', check);
  window.addEventListener('storage', check);
  window.addEventListener('nt:optional-counts-change', check);
  void check();
}

export function installAssistant() {
  const shell = document.querySelector('#root > [data-motion]');
  if (!shell || installed.has(shell)) return;
  installed.add(shell);

  // The original intentionally renders no launcher in its static, pre-intro HTML.
  // Keep the client root inside the same inert/aria-hidden shell as the original.
  const slot = document.createElement('span');
  shell.insertBefore(slot, shell.querySelector(':scope > #site-menu'));
  enhance(slot, async () => {
    const [{default: React}, {default: AssistantLauncher}] = await Promise.all([
      import('react'), import('../../AssistantLauncher'),
    ]);
    return ({intro}) => React.createElement(AssistantLauncher, {ready: !intro});
  }, 'now');

  const kind = document.body.dataset.pageKind;
  if (kind === 'privacy') {
    // The published controls have already bound in the parser. Standalone shells
    // without that prelude can bind them independently of the launcher.
    if (document.querySelector('#analytics .counts-settings:not([data-privacy-ready="true"])')) {
      void import('../native/privacy-controls').then(m => m.installPrivacyChoices()).catch(() => {});
    }
  } else if (kind !== 'terms' && kind !== 'not-found') {
    offerCounts(location.pathname.replace(/\/?$/, '/'));
  }
}
