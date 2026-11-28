import { renderToString } from 'react-dom/server';
import App from '../App';
import HomePage from '../HomePage';
import InnerPages from '../InnerPages';
import type { Page } from '../routes';
import { WidgetContext } from './WidgetSlot';

// Build-only; Astro supplies the genuine, already-rendered island and its client
// directive. Render the static shell here to retain React's image preloads and
// aria IDs, which @astrojs/react otherwise strips/prefixes per component root.
export function renderSourceRoute(page: Page, widget: string) {
  const needsWidget = ['home', 'contact', 'pricing'].includes(page.kind) || page.path === '/services/workflow-automation/';
  if (needsWidget !== Boolean(widget.trim())) throw new Error(`Unexpected island slot on ${page.path}`);
  const marker = '<template data-project-widget=""></template>';
  const html = renderToString(
    <WidgetContext.Provider value={needsWidget ? <template data-project-widget="" /> : null}>
      <App path={page.path} content={page.kind === 'home' ? HomePage : InnerPages}/>
    </WidgetContext.Provider>
  );
  const parts = html.split(marker);
  if (parts.length !== (needsWidget ? 2 : 1)) throw new Error(`Unexpected widget owner on ${page.path}`);
  // No extra inline wrapper around a grid/flex child or a project form.
  const document = parts.join(widget);
  const early = page.kind === 'market' || page.kind === 'service-areas'
    ? document.match(/<link rel="preload" as="image" [^>]*fetchPriority="high"[^>]*>/i)?.[0] ?? '' : '';
  return { body: early ? document.replace(early, '') : document, early };
}
