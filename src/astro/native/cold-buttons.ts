// Installed before a control is parsed, released as soon as the route registers
// its owners. Record only the browser's native click on known non-submit buttons;
// keyboard Enter/Space already creates exactly one click, not two key events.
const buttons='.hero-motion,.use-case-options button,.method-steps button,.specific-faq button,.portfolio-filters button,.workflow-steps button,.workflow-stage button,[data-inner-media] button[data-case-media-action],.catalog-family-filters button,.service-rail,.service-sequence-mobile-controls button,.faq-item button,.process-card-toggle';
const pending:HTMLButtonElement[]=[];
const capture=(e:MouseEvent)=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const b=e.target instanceof Element?e.target.closest<HTMLButtonElement>(buttons):null;
  if(!(b instanceof HTMLButtonElement)||b.disabled||b.form||b.closest('astro-island,form,dialog,[inert]')||!b.closest('main'))return;
  e.preventDefault();e.stopImmediatePropagation();if(pending.length<16)pending.push(b);
};
document.addEventListener('click',capture,true);
window.addEventListener('nt:page-controls-installed',()=>{
  document.removeEventListener('click',capture,true);
  for(const button of pending.splice(0))if(button.isConnected&&!button.disabled)button.click();
},{once:true});
