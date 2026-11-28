import { getState, subscribe } from './state';

// FAQSection's answer text and JSON-LD are already complete. In particular, don't
// import the service and pricing catalogues to toggle a question on /contact/.
export function installStandardFaq(main: HTMLElement) {
  const rows=[...main.querySelectorAll<HTMLElement>('#faq .faq-item')];
  let open=rows.findIndex(r=>r.classList.contains('is-open'));
  const paint=()=>rows.forEach((row,i)=>{
    const selected=open===i,button=row.querySelector('h3 button')!,answer=row.querySelector<HTMLElement>('.faq-answer')!,icon=row.querySelector<HTMLElement>('.faq-toggle')!;
    row.classList.toggle('is-open',selected);button.setAttribute('aria-expanded',String(selected));answer.inert=!selected;answer.setAttribute('aria-hidden',String(!selected));
    icon.style.transition=getState().motion&&!getState().intro?'transform .25s ease-out':'none';icon.style.transform=selected?'rotate(45deg)':'none';
  });
  rows.forEach((r,i)=>r.querySelector('button')!.addEventListener('click',()=>{open=open===i?-1:i;paint();}));
  subscribe(paint);paint();
}
