import { ArrowUpRight, Asterisk } from '@phosphor-icons/react';
import { AnimatedWords } from './MotionExperience';
import { studioContact } from '../shared/studio-locations';
import ContactForm from './astro/ContactForm';
import { enquiryCatalog } from './astro/enquiry-catalog.server';
import { WidgetSlot } from './astro/WidgetSlot';

export default function ContactSection({ standalone = false, ready = true }: { standalone?: boolean; ready?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
 return (<section
            className="section contact"
            id="contact"
            aria-labelledby="contact-heading"
          >
            <div className="contact-heading">
              <Heading id="contact-heading">
                <AnimatedWords text="Have a good idea?" play={ready} />
                <br />
                <AnimatedWords text="Let’s make it" play={ready} />{" "}
                <span>
                  <AnimatedWords text="great." play={ready} />
                </span>
              </Heading>
              <ArrowUpRight className="contact-arrow" weight="light" />
            </div>
            <div className="contact-grid">
              <div className="contact-copy">
                <p>
                  Tell us what you’re imagining.
                  <br />
                  We’ll help you figure out what’s next.
                </p>
                <div className="contact-mark" aria-hidden="true">
                  <Asterisk size={120} weight="bold" />
                </div>
                <p className="form-notice">
                  Share a few details and our team can review your enquiry.
                  <span className="brief-contact-links"><a href={`mailto:${studioContact.email}`}>{studioContact.email}</a><a href={`tel:${studioContact.telephone}`}>{studioContact.phone}</a><a href="/locations/">Find our locations</a></span>
                </p>
              </div>
              <noscript><p>Enable JavaScript to send your enquiry through this form.</p></noscript>
              <WidgetSlot fallback={<ContactForm {...enquiryCatalog}/>}/>
            </div>
          </section>);
}
