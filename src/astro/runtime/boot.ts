import { initState, setIntro } from './state';
import { installShell } from './shell';
import { installAssistant } from './assistant';

// The Astro HTML already owns every route. Enhance only the parts of this
// document that need it; no SPA router, root hydration or client page catalogue.
initState();
try { installShell(); } catch (error) {setIntro(false); console.error('Site controls could not start',error);}
try { installAssistant(); } catch(error){console.error('Assistant launcher could not start',error);}
const route=document.body.dataset.pageKind;
const installPage=route==='home'?import('./home').then(m=>m.installHome()):import('./inner').then(m=>m.installInner());
void installPage.then(()=>{
  // Registered on home and inner pages; the component itself may still be deferred.
  window.dispatchEvent(new Event('nt:page-controls-installed'));
}).catch(error=>console.error('Optional page interaction could not start',error));
