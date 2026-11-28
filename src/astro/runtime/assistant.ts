import { enhance } from './surface';

const installed = new WeakSet<Element>();

export function installAssistant() {
  const shell = document.querySelector('#root > [data-motion]');
  if (!shell || installed.has(shell)) return;
  installed.add(shell);

  // The original intentionally renders no launcher in its static, pre-intro HTML.
  // Keep the client root inside the same inert/aria-hidden shell as the original.
  const slot = document.createElement('span');
  shell.insertBefore(slot, shell.querySelector(':scope > #site-menu'));
  // Exclude the rendered legal/error document even if its static file is served under an alias.
  const kind = document.body.dataset.pageKind;
  const path = kind === 'not-found' ? '/404/' : kind === 'privacy' ? '/privacy-policy/' :
    kind === 'terms' ? '/terms-and-conditions/' : location.pathname.replace(/\/?$/, '/');
  enhance(slot, async () => {
    const [{default: React}, {default: AssistantLauncher}, {SiteAnalytics}] = await Promise.all([
      import('react'), import('../../AssistantLauncher'), import('../../SiteAnalytics'),
    ]);
    return ({intro}) => React.createElement(SiteAnalytics, {page: path, children: React.createElement(AssistantLauncher, {ready: !intro})});
  }, 'now');

  if (kind === 'privacy') {
    enhance('#analytics .counts-settings', async () => {
      const [{default: React}, {AnalyticsChoices}] = await Promise.all([import('react'), import('../../SiteAnalytics')]);
      return () => React.createElement(AnalyticsChoices);
    }, 'now');
  }
}
