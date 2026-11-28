import type { ServiceStory } from '../../showcase-content';
import { getState, subscribe } from './state';

export function installUseCase(section: HTMLElement) {
  const buttons = [...section.querySelectorAll<HTMLButtonElement>('.use-case-options button')];
  const uses: ServiceStory['uses'] = JSON.parse(section.dataset.innerUses!);
  let detail = section.querySelector<HTMLElement>('.use-case-detail')!;
  let active = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  let entrance: Animation | undefined;

  // Keep the SSR buttons, heading and running CSS rings. Like the original
  // keyed detail, only a change of selection starts a fresh orbit and entrance.
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    if (index === active) return;
    const next = detail.cloneNode(true) as HTMLElement;
    next.querySelector('h3')!.textContent = uses[index].title;
    next.querySelector('p')!.textContent = uses[index].copy;
    entrance?.cancel();
    detail.replaceWith(next);
    detail = next;
    active = index;
    buttons.forEach((item, i) => item.setAttribute('aria-pressed', String(i === active)));
    if (getState().motion) {
      entrance = next.animate?.([{ transform: 'translateY(25px)' }, { transform: 'none' }],
        { duration: 450, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
  }));
  subscribe(() => { if (!getState().motion) entrance?.cancel(); });
}
