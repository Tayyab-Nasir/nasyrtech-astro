import { WorkflowWorksheet } from '../WorkflowWorksheet';
import { ScopedMotion } from './MotionPreference';
// Hydrate the server's form in place. A visitor can follow #time-savings or
// focus an input while its module downloads without losing the original node.
export default function WorksheetIsland({contact}:{contact:string}) {
  return <ScopedMotion><WorkflowWorksheet contact={contact}/></ScopedMotion>;
}
