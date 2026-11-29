import { accessNote, allIn, currency, fee, labels, railNote, seats, seatLabel, selectable, stands } from './fixture';
import type { Seat, Stand } from './fixture';
import { sightlinePath } from './experience/ground';
import { recoverTouchTap } from './experience/touch-tap';

type Step = 'overview' | 'section' | 'sightline' | 'seat' | 'checkout' | 'pass';
type Selection = { step: Step; stand?: Stand; seat?: Seat; paired?: boolean };
type Menu = 'stands' | 'seats' | undefined;
const overview: Selection = { step: 'overview' };
const getStand = (id: unknown) => stands.find(s => s.id === id);
const getSeat = (id: unknown) => seats.find(s => s.id === id);
const fire = (name: 'go' | 'highlight', detail: Record<string, unknown>) =>
  document.dispatchEvent(new CustomEvent('matchday:' + name, { detail }));

// Real stage transitions get history entries. Opening a list or changing the free companion does not add a step.
function fragment(state: Selection) {
  if (!state.stand) return '';
  const parts: string[] = ['ground', state.stand.id];
  if (state.seat) parts.push(state.seat.id + (state.paired ? '-pair' : ''));
  if (state.step === 'seat') parts.push('book');
  if (state.step === 'checkout' || state.step === 'pass') parts.push(state.step);
  return '#' + parts.join('/');
}
function fromFragment(): Selection {
  const [place, standId, key, step] = location.hash.slice(1).split('/');
  const stand = getStand(standId);
  if (place !== 'ground' || !stand) return overview;
  const seat = getSeat(key?.replace(/-pair$/, ''));
  if (!seat || !selectable(seat)) return { step: 'section', stand };
  return { step: step === 'checkout' || step === 'pass' ? step : step === 'book' ? 'seat' : 'sightline', stand, seat, paired: seat.state === 'wheelchair' && key.endsWith('-pair') };
}

function connect(stage: HTMLElement) {
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => stage.querySelector<T>(selector)!;
  const put = (selector: string, value: string) => { find(selector).textContent = value; };
  const show = (selector: string, visible: boolean) => { find(selector).hidden = !visible; };
  const handle = (selector: string, action: (e: MouseEvent) => void) =>
    stage.querySelectorAll<HTMLElement>(selector).forEach(control => control.addEventListener('click', action));
  const standMenu = find('[data-hud-stand-list]');
  const seatMenu = find('[data-hud-seat-list]');
  const drawer = find('[data-booking-drawer]');
  const review = find('[data-hud-review]');
  const receipt = find('[data-hud-confirmation]');
  const panels: Partial<Record<Step, HTMLElement>> = { seat: drawer, checkout: review, pass: receipt };
  const pair = find<HTMLInputElement>('[data-hud-pair]');
  const openStands = find('[data-open-stands]');
  const openSeats = find('[data-open-seats]');
  const bookSeat = find('[data-book-seat]');
  const listChoices = Array.from(seatMenu.querySelectorAll<HTMLButtonElement>('[data-hud-seat]'));
  let selection: Selection = overview;
  let menu: Menu;

  function setMenu(next: Menu) {
    menu = next;
    draw();
    if (menu) {
      const panel = menu === 'stands' ? standMenu : seatMenu;
      panel.scrollTop = 0;
      panel.querySelector('h2')?.focus({ preventScroll: true });
    } else if (selection.stand) {
      openSeats.focus({ preventScroll: true });
    } else {
      openStands.focus({ preventScroll: true });
    }
  }

  function set(next: Selection, navigation: 'push' | 'replace' | 'restore' = 'push', moveCamera = false, focus = true) {
    const previous = selection;
    selection = next;
    menu = undefined;
    const hash = fragment(next);
    if (navigation !== 'restore' && location.hash !== hash) {
      const target = location.pathname + location.search + hash;
      if (navigation === 'replace') history.replaceState(null, '', target);
      else history.pushState(null, '', target);
    }
    if (moveCamera && (previous.stand !== next.stand || (previous.seat && !next.seat))) fire('go', next.stand ? { stand: next.stand.id } : {});
    if (next.seat && (previous.seat !== next.seat || previous.stand !== next.stand)) fire('highlight', { stand: next.stand!.id, seat: next.seat.id });
    draw();
    if (!focus) return;
    const panel = panels[next.step];
    if (panel) {
      panel.scrollTop = 0;
      panel.querySelector('h2')?.focus({ preventScroll: true });
    } else if (next.step === 'sightline') {
      bookSeat.focus({ preventScroll: true });
    } else if (next.stand) {
      openSeats.focus({ preventScroll: true });
    } else {
      openStands.focus({ preventScroll: true });
    }
  }

  function listPrices(stand: Stand) {
    for (const button of listChoices) {
      const seat = getSeat(button.dataset.hudSeat)!;
      const price = seat.state === 'sold' ? '—' : currency(allIn(stand, seat));
      button.querySelector('[data-list-price]')!.textContent = price;
    }
  }

  function sightline(stand: Stand, seat: Seat) {
    if (seat.state === 'restricted') return railNote;
    if (seat.state === 'wheelchair') return 'View from the level platform in ' + stand.name + '.';
    return stand.caption;
  }

  function drawSelection(stand: Stand, seat: Seat) {
    const total = allIn(stand, seat);
    const price = currency(total);
    const basePrice = currency(total - fee);
    const wheelchair = seat.state === 'wheelchair';
    const restricted = seat.state === 'restricted';
    const note = sightline(stand, seat);
    const place = stand.name + ' · Block ' + stand.block;
    put('[data-dock-stand]', place);
    put('[data-angle-label]', seatLabel(seat));
    put('[data-dock-total]', price);
    put('[data-dock-state]', restricted ? 'Restricted view · front safety rail' : wheelchair ? 'Wheelchair space · level access' : 'Clear pitch view');
    const imagePath = sightlinePath(stand.id, seat.id);
    if (selection.step === 'seat' || selection.step === 'checkout') {
      const img = selection.step === 'seat' ? find<HTMLImageElement>('[data-view-thumb]') : find<HTMLImageElement>('[data-review-image]');
      if (img.getAttribute('src') !== imagePath) img.src = imagePath;
      img.alt = 'Simulated view from ' + stand.name + ', ' + seatLabel(seat) + '. ' + note;
    }
    put('[data-drawer-location]', place);
    put('[data-drawer-title]', seatLabel(seat));
    put('[data-view-label]', restricted ? 'Restricted view' : wheelchair ? 'Wheelchair space' : 'Illustrative pitch view');
    put('[data-view-note]', note);
    pair.checked = !!selection.paired;
    show('[data-hud-pair-field]', wheelchair);
    show('[data-pair-price]', !!selection.paired);
    const alternate = getSeat(restricted ? 'b12' : 'b14')!;
    const alternateName = alternate.id.toUpperCase();
    show('[data-alternate]', !wheelchair);
    if (wheelchair) {
      put('[data-advice-copy]', 'Travelling together? P02 is next to P01 on the same level platform and adds ' + currency(0) + '.');
    } else {
      put('[data-advice-copy]', restricted
        ? alternateName + ' offers a clear view from the same row for ' + currency(allIn(stand, alternate)) + ' all-in.'
        : alternateName + ' is ' + currency(total - allIn(stand, alternate)) + ' less all-in. ' + railNote);
      put('[data-alternate]', 'Compare ' + alternateName);
      find('[data-alternate]').dataset.candidate = alternate.id;
    }
    put('[data-base-label]', wheelchair ? 'Wheelchair space' : 'Seat ticket');
    put('[data-base-price]', basePrice);
    put('[data-hud-total]', price);
    put('[data-review-location]', place + ' · ' + seatLabel(seat));
    put('[data-review-sightline]', 'Simulated seat view. ' + note);
    put('[data-review-entry]', accessNote(stand, seat));
    put('[data-review-pair]', 'Adjacent companion seat P02, including its booking fee · ' + currency(0) + '.');
    show('[data-review-pair]', !!selection.paired);
    put('[data-review-math]', basePrice + ' + ' + currency(fee));
    put('[data-review-total]', price);
    put('[data-pass-stand]', stand.name);
    put('[data-pass-block]', stand.block);
    put('[data-pass-row]', seat.row);
    put('[data-pass-seat-label]', wheelchair ? 'Wheelchair space' : 'Seat');
    put('[data-pass-number]', seat.number);
    put('[data-pass-gate]', stand.gate);
    show('[data-pass-pair]', !!selection.paired);
    put('[data-pass-entry]', accessNote(stand, seat));
    put('[data-pass-note]', restricted ? 'Restricted view. ' + railNote : selection.paired ? 'P02 is beside P01 on the level platform.' : '');
    put('[data-pass-total]', price);
  }

  function draw() {
    const { step, stand, seat } = selection;
    stage.dataset.mode = step;
    stage.dataset.panel = menu ?? (seat && step !== 'sightline' ? step : '');
    openStands.setAttribute('aria-expanded', String(menu === 'stands'));
    openSeats.setAttribute('aria-expanded', String(menu === 'seats'));
    show('[data-explore-dock]', !stand);
    show('[data-bank-bar]', step === 'section');
    show('[data-sightline-dock]', step === 'sightline' && !menu);
    standMenu.hidden = menu !== 'stands';
    seatMenu.hidden = menu !== 'seats';
    drawer.hidden = step !== 'seat' || !!menu;
    review.hidden = step !== 'checkout' || !!menu;
    receipt.hidden = step !== 'pass' || !!menu;
    if (stand) {
      put('[data-bank-title]', stand.name);
      put('[data-bank-meta]', 'Block ' + stand.block + ' · ' + seats.filter(selectable).length + ' available from ' + currency(Math.min(...seats.filter(selectable).map(s => allIn(stand, s)))));
      put('[data-seat-list-location]', stand.name + ' · Block ' + stand.block);
      listPrices(stand);
      if (seat) drawSelection(stand, seat);
    }
  }

  function pick(stand: Stand, id: unknown, moveCamera = false) {
    const seat = getSeat(id);
    if (!seat) return;
    if (!selectable(seat)) {
      put('[data-hud-status]', seatLabel(seat) + '. ' + (seat.state === 'companion' ? 'Select wheelchair space P01 to add its companion.' : labels[seat.state] + '.'));
      return;
    }
    if (selection.step === 'sightline' && selection.stand === stand && selection.seat === seat) return;
    set({ step: 'sightline', stand, seat, paired: selection.stand === stand && selection.seat === seat && selection.paired }, 'push', moveCamera);
  }
  const backToSeat = () => { if (selection.seat) set({ ...selection, step: 'seat' }); };
  const backToBank = () => { if (selection.stand) set({ step: 'section', stand: selection.stand }, 'push', true); };
  const viewSeat = () => { if (selection.seat) set({ ...selection, step: 'sightline' }); };

  handle('[data-open-stands]', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMenu(menu === 'stands' ? undefined : 'stands');
  });
  handle('[data-open-seats]', () => setMenu(menu === 'seats' ? undefined : 'seats'));
  handle('[data-close-list]', () => setMenu(undefined));
  handle('[data-hud-stand]', e => {
    const stand = getStand((e.currentTarget as HTMLElement).dataset.hudStand);
    if (stand) set({ step: 'section', stand }, 'push', true);
  });
  handle('[data-hud-seat]', e => { if (selection.stand) pick(selection.stand, (e.currentTarget as HTMLElement).dataset.hudSeat); });
  handle('[data-all-stands], [data-finish]', () => set(overview, 'push', true));
  handle('[data-other-seats]', backToBank);
  recoverTouchTap(bookSeat, () => selection.step === 'sightline' && !menu ? selection : undefined, backToSeat);
  bookSeat.addEventListener('click', () => {
    if (selection.step === 'sightline') backToSeat();
  });
  handle('[data-close-seat]', viewSeat);
  handle('[data-hud-change]', () => { backToBank(); setMenu('seats'); });
  handle('[data-back-price]', backToSeat);
  handle('[data-alternate]', e => { if (selection.stand) pick(selection.stand, (e.currentTarget as HTMLElement).dataset.candidate); });
  handle('[data-hud-checkout]', () => set({ ...selection, step: 'checkout' }));
  handle('[data-hud-confirm]', () => set({ ...selection, step: 'pass' }));
  pair.addEventListener('change', () => { if (selection.seat?.state === 'wheelchair') set({ ...selection, paired: pair.checked }, 'replace', false, false); });

  document.addEventListener('matchday:section', e => {
    const stand = getStand((e as CustomEvent).detail?.stand);
    if (stand && selection.stand !== stand) set({ step: 'section', stand });
  });
  document.addEventListener('matchday:seat', e => {
    const { stand: id, seat } = (e as CustomEvent).detail ?? {};
    const stand = getStand(id);
    if (stand) pick(stand, seat);
  });
  document.addEventListener('matchday:overview', () => { if (selection.stand) set(overview); });
  document.addEventListener('matchday:rewind', () => {
    if (menu !== 'stands') return;
    const hadFocus = standMenu.contains(document.activeElement);
    menu = undefined;
    draw();
    if (hadFocus) document.querySelector<HTMLElement>('.skip-content')?.focus({ preventScroll: true });
  });
  document.querySelectorAll<HTMLElement>('[data-stand-shortcut]').forEach(link => link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const stand = getStand(link.dataset.standShortcut);
    if (!stand) return;
    e.preventDefault();
    set({ step: 'section', stand }, 'push', true);
  }));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (menu) return setMenu(undefined);
    if (selection.step === 'checkout') return backToSeat();
    if (selection.step === 'seat') return viewSeat();
    if (selection.step === 'sightline') return backToBank();
    if (selection.stand) set(overview, 'push', true);
  });
  const restore = () => set(fromFragment(), 'restore', true, false);
  window.addEventListener('popstate', restore);
  // All scripts in this document attach their listeners before a restored seat asks the camera to move.
  if (location.hash.startsWith('#ground/')) requestAnimationFrame(restore);
  else draw();
}

const ground = document.querySelector<HTMLElement>('[data-immersive-stage]');
if (ground) connect(ground);
