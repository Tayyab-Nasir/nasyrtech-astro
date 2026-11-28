import { campaignMedium, campaignName, workflowCampaignSource } from '../../../shared/workflow-campaign';

import { examples, fields, keepWorksheetForContact, worksheetNote, type Workflow } from '../../workflow-worksheet';

// The classic parser script and Astro's separate React build rendezvous on the
// existing section, never on module identity (or by exchanging user text via HTML).
type State = { id: string; tasks: Workflow[]; active: number; live: boolean };
type Section = HTMLElement & { __ntWorksheet?: State };
export function prepareWorksheet(section: Section) {
  const state: State = section.__ntWorksheet ??= { id: crypto.randomUUID(), tasks: examples, active: 1, live: false };
  const link = section.querySelector<HTMLAnchorElement>('.worksheet-actions a');
  if (link && section.dataset.innerContact) {
    const target = new URL(section.dataset.innerContact, location.origin);
    const query = new URLSearchParams(location.search), market = query.get('market'), source = workflowCampaignSource(query);
    if (market && section.dataset.worksheetMarkets?.split(' ').includes(market)) target.searchParams.set('market', market);
    if (source) {
      target.searchParams.set('utm_campaign', campaignName);
      target.searchParams.set('utm_medium', campaignMedium);
      target.searchParams.set('utm_source', source);
    }
    target.searchParams.set('worksheet', state.id);
    const href = target.pathname + target.search + target.hash;
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  }
  return state;
}

// Read the actual active controls, including a focused input's uncommitted value.
// Other rows come from the last committed editor state, not the sample values.
export function readEditor(section: HTMLElement, state: State): Workflow[] {
  const active = state.tasks.find(item => item.id === state.active);
  if (!active) return state.tasks;
  const edited = {...active};
  const name = section.querySelector<HTMLInputElement>('.worksheet-name input');
  const owner = section.querySelector<HTMLInputElement>('.worksheet-owner input');
  if (name) edited.name = name.value;
  if (owner) edited.ready = owner.checked;
  const inputs = section.querySelectorAll<HTMLInputElement>('.worksheet-fields input');
  fields.forEach(({key}, i) => { if (inputs[i]) edited[key] = inputs[i].value; });
  return state.tasks.map(item => item === active ? edited : item);
}
export function selectColdWorkflow(section: Section, button: HTMLButtonElement) {
  const state = prepareWorksheet(section);
  if (state.live) return;
  const buttons = [...section.querySelectorAll('.worksheet-picker button[aria-pressed]')];
  const at = buttons.indexOf(button);
  if (at < 0 || !state.tasks[at]) return;
  state.tasks = readEditor(section, state);
  const task = state.tasks[at]; state.active = task.id;
  buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(i === at)));
  section.querySelector<HTMLInputElement>('.worksheet-name input')!.value = task.name;
  section.querySelector<HTMLInputElement>('.worksheet-owner input')!.checked = task.ready;
  section.querySelectorAll<HTMLInputElement>('.worksheet-fields input').forEach((input,i) => { input.value = task[fields[i].key]; });
}
export function saveWorksheet(section: Section, event: Event & {__ntWorksheetSaved?: boolean}) {
  const state = prepareWorksheet(section);
  if (!event.__ntWorksheetSaved) {
    keepWorksheetForContact(state.id, 'First workflow worksheet\n' + worksheetNote(readEditor(section, state)));
    event.__ntWorksheetSaved = true;
  }
  return state.id;
}
