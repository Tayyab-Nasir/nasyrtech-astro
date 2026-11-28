// Keep the original CSS external and cacheable, but out of the critical path.
// The published Astro document supplies Vite's fingerprinted URL. Ordinary Vite
// applications or isolated component previews retain the panel's own CSS import.
let task: Promise<void> | undefined;
export function readyPanelStyle(): Promise<void> {
  const href = typeof document !== 'undefined' ? document.body.dataset.assistantStyle : undefined;
  if (!href) return Promise.resolve();
  if (task) return task;
  task = new Promise<void>((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = href;
    link.onload = () => resolve();
    link.onerror = () => { link.remove(); task = undefined; reject(new Error('Assistant stylesheet could not load')); };
    document.head.append(link);
  });
  return task;
}
