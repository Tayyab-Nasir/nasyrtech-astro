import { layouts, palettes, sample, type Edition } from './sample';

const fields = ['title', 'author', 'chapter', 'manuscript'] as const;
const status = document.querySelector<HTMLElement>('#studio-status')!;
const controls = Object.fromEntries(fields.map(field => [field, document.querySelector(`[data-edition="${field}"]`)])) as Record<typeof fields[number], HTMLInputElement | HTMLTextAreaElement>;
const cover = document.querySelector<HTMLElement>('[data-cover]')!;
const manuscriptPreview = document.querySelector<HTMLElement>('[data-preview="manuscript"]')!;
const stageButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-step]'));
const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-panel]'));

function selected<T extends string>(name: string, options: Record<T, unknown>, fallback: T): T {
  const value = document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value;
  return value && Object.hasOwn(options, value) ? value as T : fallback;
}

function getEdition(): Edition {
  return {
    title: controls.title.value.trim() || 'Untitled edition',
    author: controls.author.value.trim() || 'Anonymous',
    chapter: controls.chapter.value.trim() || 'Chapter one',
    manuscript: controls.manuscript.value,
    palette: selected('palette', palettes, 'plum'),
    layout: selected('layout', layouts, 'classic'),
  };
}

function render() {
  const edition = getEdition();
  for (const field of ['title', 'author', 'chapter'] as const) {
    document.querySelector<HTMLElement>(`[data-preview="${field}"]`)!.textContent = edition[field];
  }
  cover.style.setProperty('--cover-bg', palettes[edition.palette].background);
  cover.style.setProperty('--cover-ink', palettes[edition.palette].foreground);
  manuscriptPreview.style.setProperty('--reader-scale', layouts[edition.layout].fontSize);
  manuscriptPreview.style.setProperty('--reader-leading', layouts[edition.layout].lineHeight);
  const lines = edition.manuscript.trim() ? edition.manuscript.trim().split(/\r?\n\s*\r?\n/) : [];
  manuscriptPreview.replaceChildren(...lines.map(line => {
    const paragraph = document.createElement('p');
    paragraph.textContent = line;
    return paragraph;
  }));
  const words = edition.manuscript.trim().split(/\s+/).filter(Boolean).length;
  document.querySelector('[data-word-count]')!.textContent = `1 chapter · ${words.toLocaleString()} ${words === 1 ? 'word' : 'words'}`;
}

function go(step: string | undefined) {
  for (const button of stageButtons) {
    if (button.dataset.step === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
  for (const panel of panels) {
    panel.hidden = panel.dataset.panel !== step;
    if (!panel.hidden) panel.querySelector('h3')?.focus({ preventScroll: true });
  }
  status.textContent = '';
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-step], [data-go]')) {
  button.addEventListener('click', () => go(button.dataset.step ?? button.dataset.go));
}
for (const field of fields) controls[field].addEventListener('input', render);
for (const radio of document.querySelectorAll('input[type="radio"]')) radio.addEventListener('change', render);

let importRequest = 0;
document.querySelector<HTMLInputElement>('#import-text')!.addEventListener('change', async event => {
  const input = event.currentTarget as HTMLInputElement;
  const request = ++importRequest;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.txt') || file.size > 64_000) {
    status.textContent = 'Choose a .txt file up to 64 kB.';
    return;
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    if (request !== importRequest) return;
    if (!text.trim() || text.includes('\0')) {
      status.textContent = 'The file needs to contain readable text.';
      return;
    }
    controls.manuscript.value = text;
    render();
    status.textContent = 'Text loaded into the editor.';
  } catch {
    if (request === importRequest) status.textContent = 'Save the file as UTF-8 plain text and try again.';
  }
});

function editionForExport() {
  const edition = getEdition();
  if (edition.manuscript.trim()) return edition;
  go('write');
  status.textContent = 'Add chapter text before exporting.';
  controls.manuscript.focus();
}

document.querySelector('#print-proof')!.addEventListener('click', () => {
  if (editionForExport()) window.print();
});

const download = document.querySelector<HTMLButtonElement>('#download-epub')!;
download.addEventListener('click', async () => {
  const edition = editionForExport();
  if (!edition) return;
  download.disabled = true;
  try {
    const { epubBytes } = await import('./epub');
    const bytes = epubBytes(edition);
    const blob = new Blob([new Uint8Array(bytes)], { type: 'application/epub+zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = edition.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 65);
    link.download = (filename || 'bookiewookie-edition') + '.epub';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    status.textContent = 'EPUB downloaded.';
  } catch {
    status.textContent = 'The EPUB could not be created. Try again.';
  } finally {
    download.disabled = false;
  }
});

if (!controls.manuscript.value) controls.manuscript.value = sample.manuscript;
render();
