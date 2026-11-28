import { flatProjection } from '../../location-cartography';

// Parser-time on /service-areas/ only. Bind the source nodes, not their live
// replacements, links, keyboard defaults or the independently mounted directory.
function installAtlasGuide() {
  const page = document.querySelector<HTMLElement>('.service-area-page');
  const select = page?.querySelector<HTMLSelectElement>('#atlas-city');
  const preview = page?.querySelector('.atlas-guide-preview');
  const guide = preview?.querySelector<HTMLAnchorElement>('a.atlas-guide-link');
  const place = preview?.querySelector('[aria-live] span');
  const focus = preview?.querySelector('[aria-live] strong');
  const section = select?.closest<HTMLElement>('.market-atlas-intro');
  const source = section?.querySelector<HTMLAnchorElement>('.atlas-point-source');
  const coordinates = source?.querySelector('[data-atlas-coordinates]');
  const sourceCity = source?.querySelector('.sr-only');
  if (!page || !section || !select || !guide || !place || !focus || !source || !coordinates || !sourceCity) return;

  const alternate = section.querySelector<HTMLTemplateElement>('template[data-atlas-alternate]');
  const caption = section.querySelector('.atlas-chart-caption .market-map-control');
  const mark = (viewport: Element | null, option: HTMLOptionElement) => {
    if (!viewport) return;
    for (const pin of viewport.querySelectorAll('.atlas-pin')) pin.setAttribute('aria-pressed', String(pin.textContent === option.label));
    const dots = viewport.querySelectorAll('.atlas-leaders g');
    const active = dots[Number(option.dataset.marker)];
    const old = viewport.querySelector('.atlas-leaders [data-current="true"]');
    if (!active || active === old) return;
    old?.setAttribute('data-current', 'false');
    old?.querySelector('circle')?.setAttribute('r', old.getAttribute('data-labelled') === 'true' ? '3.1' : '2.15');
    active.setAttribute('data-current', 'true');
    active.querySelector('circle')?.setAttribute('r', '4.5');
  };

  const sync = () => {
    const option = select.selectedOptions[0];
    const country = option?.closest('optgroup')?.label;
    if (!option || !country || page.dataset.atlasCity === option.value) return;
    const data = option.dataset;
    if (!data.guide || !data.focus || !data.coordinates || !data.citation) return;
    guide.setAttribute('href', data.guide);
    guide.setAttribute('aria-label', 'Explore guide for ' + option.label);
    place.textContent = option.label + ' / ' + country;
    focus.textContent = data.focus;
    source.setAttribute('href', data.citation);
    coordinates.textContent = data.coordinates;
    sourceCity.textContent = ', ' + option.label + ' coordinates';
    mark(section.querySelector('.atlas-viewport'), option);
    page.dataset.atlasCity = option.value;
  };

  section.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || !(event.target instanceof Element)) return;
    const pin = event.target.closest<HTMLButtonElement>('button.atlas-pin');
    if (pin && !pin.disabled) {
      const option = Array.from(select.options).find(item => item.label === pin.textContent);
      if (option) { event.preventDefault(); select.value = option.value; sync(); }
      return;
    }
    const button = event.target.closest<HTMLButtonElement>('.atlas-tools button[data-atlas-mode]');
    const mode = button?.dataset.atlasMode;
    if (!button || button.disabled || (mode !== 'map' && mode !== 'globe') || !alternate || !caption) return;
    // This native click has one owner, even while the shared surface is listening
    // for actions to replay. No key or navigation event is intercepted.
    event.preventDefault();
    page.dataset.atlasMode = mode;
    const current = section.querySelector<HTMLElement>('.atlas-viewport');
    const next = alternate.content.querySelector<HTMLElement>('.atlas-viewport');
    if (!current || current.dataset.mode === mode || !next) return;
    current.replaceWith(next);
    alternate.content.append(current);
    if (select.selectedOptions[0]) mark(next, select.selectedOptions[0]);
    const land = next.querySelector<HTMLElement>('.atlas-flat-land');
    if (land) {
      const {unit, originX, originY} = flatProjection({width: next.clientWidth, height: next.clientHeight}, true);
      Object.assign(land.style, {width: `${unit * 360}px`, height: `${unit * 180}px`, left: `${originX - unit * 180}px`, top: `${originY - unit * 90}px`});
    }
    for (const b of section.querySelectorAll<HTMLElement>('.atlas-tools button')) b.setAttribute('aria-pressed', String(b === button));
    if (caption.lastChild) caption.lastChild.textContent = mode === 'map' ? 'Select a city' : 'Drag to rotate';
  }, true);

  select.addEventListener('input', sync);
  select.addEventListener('change', sync);
  // A browser can restore a form value without dispatching input/change.
  const restore = () => { if (select.isConnected && select.selectedOptions[0]?.dataset.guide !== guide.getAttribute('href')) sync(); };
  restore();
  window.addEventListener('pageshow', restore, {once: true});
}
installAtlasGuide();
