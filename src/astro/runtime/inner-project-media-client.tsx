import { flushSync } from 'react-dom';
import { hydrateRoot } from 'react-dom/client';
import { ScopedMotion } from '../MotionPreference';
import { ProjectMediaContents, type PresentationProps } from './inner-project-media';

// Adopt the SSR controls in place: pointerdown/up and Space down/up must land on
// the same button even if this chunk arrives in the middle of a native gesture.
export function hydrateProjectMedia(section:HTMLElement,props:PresentationProps){
  flushSync(()=>{hydrateRoot(section,<ScopedMotion><ProjectMediaContents {...props}/></ScopedMotion>);});
  // Commit each genuine queued activation before checking the identity of the next.
  return (button:HTMLButtonElement)=>flushSync(()=>button.click());
}
