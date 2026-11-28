import ContactForm from './ContactForm';
import { ScopedMotion } from './MotionPreference';

export default function ContactIsland() {
  return <ScopedMotion><ContactForm/></ScopedMotion>;
}
