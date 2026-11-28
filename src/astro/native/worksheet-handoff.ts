import { campaignMedium, campaignName, workflowCampaignSource } from '../../../shared/workflow-campaign';

import { assessWorkflow, duration, examples, fields, keepWorksheetForContact, setupRecovery, validField, workflowDecision, worksheetNote, type Workflow } from '../../workflow-worksheet';

// The classic parser script and Astro's separate React build rendezvous on the
// existing section, never on module identity (or by exchanging user text via HTML).
type Rows = { tasks: Workflow[]; active: number };
type State = Rows & { id: string; live: boolean; controls?: {add: HTMLButtonElement; remove: HTMLButtonElement} };
type Section = HTMLElement & { __ntWorksheet?: State };
// Hydrate the actual picker and estimates, not the two SSR examples; a
// hydration bailout here would replace the editor and restart the native film.
export function initialWorksheetRows(): Rows {
  const section = typeof document !== 'undefined' && document.querySelector<Section>('#time-savings.workflow-worksheet');
  const state = section && section.__ntWorksheet;
  return state ? {tasks:state.tasks, active:state.active} : {tasks:examples, active:1};
}
export function changeWorksheetRows(rows: Rows, action: 'add' | 'remove'): Rows {
  if (action === 'add' && rows.tasks.length < 3) {
    const id = Math.max(...rows.tasks.map(t => t.id)) + 1;
    return {tasks:[...rows.tasks,{id,name:'',runs:'',manual:'',review:'',percent:'',extra:'',setup:'',ready:false}],active:id};
  }
  if (action === 'remove' && rows.tasks.length > 1) {
    const tasks = rows.tasks.filter(t => t.id !== rows.active);
    return {tasks, active:tasks[0].id};
  }
  return rows;
}
export function downloadWorksheet(tasks: Workflow[]) {
  const note = 'First workflow worksheet | NasyrTech\nPlanning estimates from the entered assumptions\n\n'
    + worksheetNote(tasks) + '\n\nWeekly time released = cases × (manual minutes − review minutes − exception rate × extra minutes).\n'
    + 'Setup recovery in weeks = setup hours × 60 ÷ weekly minutes released.\n'
    + 'Confirm the rule, name the exception owner and measure a pilot before rollout.\nhttps://www.nasyrtech.com/services/workflow-automation/#time-savings';
  const url = URL.createObjectURL(new Blob([note], {type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url; link.download = 'nasyrtech-workflow-worksheet.txt';
  document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// One description of the comparison for server HTML, React and parser-time DOM.
// Strings are always text children, never parsed markup (including entered names).
export function worksheetPreview<N>(tasks: Workflow[], el: (tag:string, cls:string|null, children:(N|string)[], key?:number)=>N) {
  const results=tasks.map(task=>({task,result:assessWorkflow(task)}));
  const pilot=results.filter(e=>e.task.ready && e.result && e.result.saved>0)
    .sort((a,b)=>b.result!.saved-a.result!.saved || a.result!.weeks!-b.result!.weeks!)[0];
  const label=(t:Workflow)=>t.name.trim() || 'Workflow '+t.id;
  const cards=results.map(({task,result})=>el('div','worksheet-result',[
    el('div','worksheet-result-name',[el('strong',null,[label(task)]),el('span',null,[result?workflowDecision(task,result.saved):'Inputs incomplete'])]),
    ...(result ? [el('p','worksheet-figure',[duration(Math.abs(result.saved)),el('span',null,[result.saved<0?' added / week':' released / week'])]),
      el('p','worksheet-calculation',[duration(result.current)+' today · '+duration(result.future)+' after automation',el('br',null,[]),'Setup recovery: '+setupRecovery(result.weeks)])]
      : [el('p','worksheet-calculation',['Enter all six values. Cases must be whole numbers and the exception rate must be between 0 and 100%.'])]),
  ],task.id));
  const recommendation=pilot?['Pilot ',el('strong',null,[label(pilot.task)],0),' first. It has the largest estimated time saving among workflows with a rule and an owner.']:
    ['Choose a pilot once a workflow saves time, has a repeatable rule and has an owner for exceptions.'];
  return {cards,recommendation};
}
function paintColdPreview(section: Section, state: State) {
  const dom=worksheetPreview<HTMLElement>(state.tasks,(tag,cls,children)=>{
    const node=document.createElement(tag); if(cls) node.className=cls; node.append(...children); return node;
  });
  section.querySelector('.worksheet-estimates')?.replaceChildren(...dom.cards);
  section.querySelector('.worksheet-recommendation')?.replaceChildren(...dom.recommendation);
  section.querySelectorAll<HTMLInputElement>('.worksheet-fields input').forEach((input,i)=>{
    if (input.value && !validField(fields[i].key,input.value)) input.setAttribute('aria-invalid','true');
    else input.removeAttribute('aria-invalid');
  });
}
export function editColdWorksheet(section: Section) {
  if (section.__ntWorksheet?.live) return;
  const state=prepareWorksheet(section);
  state.tasks=readEditor(section,state); paintColdPreview(section,state);
}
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
export function handleColdWorksheetButton(section: Section, button: HTMLButtonElement) {
  if (section.__ntWorksheet?.live) return false;
  const state = prepareWorksheet(section);
  state.tasks = readEditor(section, state);
  if (button.matches('.worksheet-actions button')) {
    // Do not queue a measurement to send after consent or the controller changes.
    downloadWorksheet(state.tasks); paintColdPreview(section,state); return true;
  }
  const picker = section.querySelector<HTMLElement>('.worksheet-picker')!;
  const buttons = [...picker.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')];
  const at = buttons.indexOf(button);
  if (at >= 0) state.active = state.tasks[at].id;
  else {
    // Retain the real Add/Remove nodes (including the SVG) while out of the UI.
    const controls = state.controls ??= {add:picker.querySelector<HTMLButtonElement>('button:not([aria-pressed])')!,remove:section.querySelector<HTMLButtonElement>('.worksheet-remove')!};
    const action = button === controls.add ? 'add' : button === controls.remove ? 'remove' : null;
    if (!action) return false;
    const byId = new Map(state.tasks.map((t,i) => [t.id,buttons[i]]));
    const next = changeWorksheetRows(state,action);
    for (const [id,b] of byId) if (!next.tasks.some(t => t.id === id)) b.remove();
    next.tasks.forEach((t,i) => {
      const b = byId.get(t.id) ?? document.createElement('button');
      b.type = 'button'; b.textContent = 'Workflow ' + (i+1); b.setAttribute('aria-pressed',String(t.id === next.active));
      if (!b.parentNode) picker.insertBefore(b,controls.add.parentNode === picker ? controls.add : null);
    });
    if (next.tasks.length === 3) controls.add.remove(); else if (!controls.add.parentNode) picker.append(controls.add);
    if (next.tasks.length === 1) controls.remove.remove(); else if (!controls.remove.parentNode) section.querySelector('.worksheet-editor')!.append(controls.remove);
    state.tasks = next.tasks; state.active = next.active;
  }
  const task = state.tasks.find(t => t.id === state.active)!;
  picker.querySelectorAll('button[aria-pressed]').forEach((b,i) => b.setAttribute('aria-pressed',String(state.tasks[i].id === task.id)));
  section.querySelector<HTMLInputElement>('.worksheet-name input')!.value = task.name;
  section.querySelector<HTMLInputElement>('.worksheet-owner input')!.checked = task.ready;
  section.querySelectorAll<HTMLInputElement>('.worksheet-fields input').forEach((input,i) => { input.value = task[fields[i].key]; });
  paintColdPreview(section,state);
  return true;
}
export function saveWorksheet(section: Section, event: Event & {__ntWorksheetSaved?: boolean}) {
  const state = prepareWorksheet(section);
  if (!event.__ntWorksheetSaved) {
    keepWorksheetForContact(state.id, 'First workflow worksheet\n' + worksheetNote(readEditor(section, state)));
    event.__ntWorksheetSaved = true;
  }
  return state.id;
}
