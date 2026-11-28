export const fields = [
  { key: 'runs', label: 'Cases per week', max: 1000000 },
  { key: 'manual', label: 'Minutes per case today', max: 10080 },
  { key: 'review', label: 'Review minutes per case after automation', max: 10080 },
  { key: 'percent', label: 'Cases needing extra help (%)', max: 100 },
  { key: 'extra', label: 'Extra minutes per exception', max: 10080 },
  { key: 'setup', label: 'One-time setup hours', max: 10000 },
] as const;
export type FieldKey = (typeof fields)[number]['key'];
export type Workflow = Record<FieldKey, string> & { id: number; name: string; ready: boolean };
export const examples: Workflow[] = [
  { id: 1, name: 'Route an enquiry', runs: '25', manual: '6', review: '1', percent: '20', extra: '4', setup: '4', ready: true },
  { id: 2, name: 'Prepare a weekly report', runs: '1', manual: '45', review: '10', percent: '25', extra: '20', setup: '3', ready: false },
];

export function validField(key: FieldKey, value: string) {
  const field = fields.find(item => item.key === key)!;
  const number = Number(value);
  return value.trim() !== '' && Number.isFinite(number) && number >= 0 && number <= field.max
    && (key !== 'runs' || Number.isInteger(number));
}

export function assessWorkflow(task: Workflow) {
  if (!fields.every(field => validField(field.key, task[field.key]))) return null;
  const runs = Number(task.runs);
  const current = runs * Number(task.manual);
  const future = runs * (Number(task.review) + Number(task.percent) / 100 * Number(task.extra));
  const saved = current - future;
  return { current, future, saved, weeks: saved > 0 ? Number(task.setup) * 60 / saved : null };
}

export function duration(minutes: number) {
  if (minutes > 0 && minutes < 1) return '<1 min';
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  if (!hours) return remainder + ' min';
  return hours.toLocaleString('en-US') + ' h' + (remainder ? ' ' + remainder + ' min' : '');
}

export function setupRecovery(weeks: number | null) {
  if (weeks === null) return 'No payback at these inputs';
  if (weeks === 0) return 'No setup time';
  if (weeks < 0.1) return '<0.1 weeks';
  return Number(weeks.toFixed(1)).toLocaleString('en-US') + (Number(weeks.toFixed(1)) === 1 ? ' week' : ' weeks');
}

export function workflowDecision(task: Workflow, saved: number) {
  if (saved <= 0) return 'Keep manual';
  return task.ready ? 'Ready for a pilot' : 'Measure first';
}

export function worksheetNote(tasks: Workflow[]) {
  return tasks.map(task => {
    const result = assessWorkflow(task);
    const values = fields.map(field => field.label + ' = ' + (task[field.key] || 'unspecified')).join(', ');
    if (!result) return (task.name.trim() || 'Unnamed workflow') + '\n' + values + '\nInputs incomplete.';
    const time = duration(Math.abs(result.saved)) + (result.saved < 0 ? ' additional' : ' released');
    return (task.name.trim() || 'Unnamed workflow') + '\n' + values + '\n' + workflowDecision(task, result.saved)
      + '. Estimated ' + time + ' per week. Setup recovery: ' + setupRecovery(result.weeks) + '.';
  }).join('\n\n');
}

const draftKey = 'nasyrtech-workflow-worksheet';
export function keepWorksheetForContact(id: string, note: string) {
  try { sessionStorage.setItem(draftKey, JSON.stringify({ id, note, created: Date.now() })); } catch { /* The regular contact link also works without storage. */ }
}

export function requestedWorksheet(query: URLSearchParams) {
  const id = query.get('worksheet');
  if (!id || query.get('offering') !== 'workflow-automation') return '';
  try {
    const raw = sessionStorage.getItem(draftKey);
    if (!raw) return '';
    const draft = JSON.parse(raw);
    if (typeof draft.created !== 'number' || Date.now() - draft.created > 3_600_000) {
      sessionStorage.removeItem(draftKey);
      return '';
    }
    return draft.id === id && typeof draft.note === 'string' ? draft.note.slice(0, 1600) : '';
  } catch { return ''; }
}
