// Parser-time on /service-areas/ only. Bind the source select, never intercept a
// link or depend on the separately mounted/filterable city directory.
function installAtlasGuide() {
  const page = document.querySelector<HTMLElement>('.service-area-page');
  const select = page?.querySelector<HTMLSelectElement>('#atlas-city');
  const preview = page?.querySelector('.atlas-guide-preview');
  const guide = preview?.querySelector<HTMLAnchorElement>('a.atlas-guide-link');
  const place = preview?.querySelector('[aria-live] span');
  const focus = preview?.querySelector('[aria-live] strong');
  if (!page || !select || !guide || !place || !focus) return;

  const sync = () => {
    const option = select.selectedOptions[0];
    const country = option?.closest('optgroup')?.label;
    if (!option?.dataset.guide || !option.dataset.focus || !country || page.dataset.atlasCity === option.value) return;
    guide.setAttribute('href', option.dataset.guide);
    guide.setAttribute('aria-label', 'Explore guide for ' + option.label);
    place.textContent = option.label + ' / ' + country;
    focus.textContent = option.dataset.focus;
    page.dataset.atlasCity = option.value;
  };
  select.addEventListener('input', sync);
  select.addEventListener('change', sync);
  // A browser can restore a form value without dispatching input/change.
  const restore = () => { if (select.isConnected && select.selectedOptions[0]?.dataset.guide !== guide.getAttribute('href')) sync(); };
  restore();
  window.addEventListener('pageshow', restore, {once: true});
}
installAtlasGuide();
