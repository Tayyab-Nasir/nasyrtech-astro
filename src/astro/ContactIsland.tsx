import ContactForm from './ContactForm';
import { ScopedMotion } from './MotionPreference';
import type { EnquiryCatalog } from './enquiry-catalog.server';

export default function ContactIsland(props: EnquiryCatalog) {
  return <ScopedMotion><ContactForm {...props}/></ScopedMotion>;
}
