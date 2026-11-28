import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Asterisk, Plus, Check } from "@phosphor-icons/react";
import { services } from "./content";
import { AnimatedWords } from "./MotionExperience";
import { PhysicsButton } from "./PhysicsControl";
import { offerings } from './service-offerings';
import { planNames, requestedPlan, priceSummary } from './pricing-data';
import type { Offering } from './service-offerings';
import type { LeadInput } from '../shared/assistant';
import { studioContact } from '../shared/studio-locations';
import { removeRequestedMarket, useRequestedMarket } from './project-market-links';
import { loadContactConfig, submitContactRequest } from './contact-request';
import { campaignBriefLine, campaignName, campaignSourceFor, launchCampaign, redesignCampaign, type CampaignTag } from '../shared/workflow-campaign';
import { requestedWorksheet } from './workflow-worksheet';

export default function ContactSection({ standalone = false, ready = true }: { standalone?: boolean; ready?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  const [receipt, setReceipt] = useState('');
  const [pending, setPending] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState(false);
  const [configStatus, setConfigStatus] = useState<'checking'|'ready'|'unavailable'>('checking');
  const [configAttempt, setConfigAttempt] = useState(0);
  const [formError, setFormError] = useState("");
  const attempt = useRef<{key:string; signature:string} | null>(null);
  const [packageRequest,setPackageRequest]=useState<{item:Offering;plan:ReturnType<typeof requestedPlan>}|null>(null);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const market = useRequestedMarket();
  const [campaign, setCampaign] = useState<CampaignTag>();
  const [includeCampaign, setIncludeCampaign] = useState(true);
  const messageField = useRef<HTMLTextAreaElement>(null);
  const selectedPackage = packageRequest && selectedServices.includes(services[packageRequest.item.parent].title) ? packageRequest : null;
  const enquiryCampaign = selectedPackage ? campaign : undefined;
  useEffect(() => {
    const query = new URLSearchParams(window.location.search), item = offerings.find(o => o.slug === query.get('offering'));
    const name = item?.slug === launchCampaign.offering ? launchCampaign.name
      : item?.slug === redesignCampaign.offering ? redesignCampaign.name
      : item?.slug === 'workflow-automation' ? campaignName : undefined;
    const source = name && campaignSourceFor(query, name);
    if (name && source) setCampaign({name, source});
    if (item?.slug === 'workflow-automation') {
      const worksheet = requestedWorksheet(query);
      if (worksheet && messageField.current && !messageField.current.value) {
        messageField.current.value = worksheet;
      }
    }
    if (item) { const name = query.get('package'); setPackageRequest({item,plan:planNames.some(plan=>plan===name)?requestedPlan(item,name):undefined}); }
    const selected = services.find(service => service.id === query.get('service'));
    setSelectedServices(selected ? [selected.title] : []);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setConfigStatus('checking');
    loadContactConfig(fetch, controller.signal)
      .then(config => { if (!controller.signal.aborted) {setEmailAvailable(config.emailConnected); setConfigStatus('ready');} })
      .catch(() => { if (!controller.signal.aborted) setConfigStatus('unavailable'); });
    return () => controller.abort();
  }, [configAttempt]);
  async function sendBrief(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || receipt || configStatus !== 'ready') return;
    if (!selectedServices.length) {
      setFormError(
        "Choose at least one service so your brief has a clear starting point.",
      );
      return;
    }
    const form = new FormData(event.currentTarget);
    const campaignLine = enquiryCampaign && includeCampaign ? '\n' + campaignBriefLine(enquiryCampaign) : '';
    const values = {
      firstName:String(form.get('firstName') || ''), lastName:String(form.get('lastName') || ''),
      email:String(form.get('email') || ''), phone:String(form.get('phone') || ''),
      company:String(form.get('company') || ''), website:'',
      offering:selectedPackage?.item.slug || '', plan:selectedPackage?.plan?.name || '',
      specialist:'consultant' as const,
      brief:`${market ? 'Project market: ' + market.city + ', ' + market.country + '\n' : ''}Services: ${selectedServices.join(', ')}\nBudget: ${form.get('budget')}${campaignLine}\n\n${form.get('message')}`,
      timezone:'UTC', preferredTime:'', preferredInstant:null,
      consent:form.get('consent') === 'on', calendarConsent:false,
      emailConsent:emailAvailable && form.get('emailConsent') === 'on', websiteTrap:'',
    };
    const signature=JSON.stringify(values);
    if (attempt.current && attempt.current.signature !== signature) {
      setFormError('An earlier attempt may have been saved. Retry the same details, or start a new enquiry before changing them.');
      return;
    }
    if (!attempt.current) attempt.current={key:crypto.randomUUID(),signature};
    const lead:LeadInput={...values,idempotencyKey:attempt.current.key};
    setPending(true);setFormError('');
    try {
      const result=await submitContactRequest(lead);
      setReceipt(result.reference);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'We could not confirm whether your enquiry was saved. Please retry the same details.');
    } finally { setPending(false); }
  }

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
              <form id="project-brief" aria-label="Project brief" tabIndex={-1}
                onSubmit={sendBrief}
                aria-busy={pending || configStatus === 'checking'}
              >
                {market && <div className="brief-market">
                  <span>Project market <strong>{market.city}, {market.country}</strong></span>
                  <button type="button" onClick={removeRequestedMarket} aria-label="Remove project market">Remove</button>
                </div>}
                {selectedPackage&&<div className="brief-package-selection" role="status"><span>Your selected service</span><strong>{selectedPackage.item.title}</strong>{selectedPackage.plan?<><p>{selectedPackage.plan.name} / {priceSummary(selectedPackage.plan)}</p><p>{selectedPackage.plan.summary}</p><small>No payment is taken. This package will be included in your enquiry.</small></>:<p>Choose a package on our pricing page or describe your project below.</p>}</div>}
                <div className="field-grid">
                  <label>
                    First name
                    <input
                      name="firstName"
                      autoComplete="given-name"
                      placeholder="Alex"
                      required
                      maxLength={80}
                    />
                  </label>
                  <label>
                    Last name
                    <input name="lastName" autoComplete="family-name" placeholder="Morgan" required maxLength={80} />
                  </label>
                  <label>
                    Email address
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="alex@company.com"
                      required
                      maxLength={254}
                    />
                  </label>
                  <label>
                    Phone number
                    <input name="phone" type="tel" autoComplete="tel" placeholder="+1 555 123 4567" required minLength={7} maxLength={40} />
                  </label>
                  <label className="full">
                    Company <span>(optional)</span>
                    <input
                      name="company"
                      autoComplete="organization"
                      placeholder="Your company or next big thing"
                      maxLength={140}
                    />
                  </label>
                </div>
                <fieldset>
                  <legend>What can we help with?</legend>
                  <div className="choice-list">
                    {services.map((service) => (
                      <label className="choice" key={service.title}>
                        <input
                          type="checkbox"
                          name="services"
                          value={service.title}
                          checked={selectedServices.includes(service.title)}
                          onChange={(e) => {
                            setSelectedServices((v) =>
                              e.target.checked
                                ? [...v, service.title]
                                : v.filter((s) => s !== service.title),
                            );
                            setFormError("");
                          }}
                        />
                        <span>
                          {service.title}
                          <Plus size={14} />
                          <Check className="checked-icon" size={14} />
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>Your budget</legend>
                  <div className="choice-list">
                    {[
                      "Under $2,000",
                      "$2,000–$5,000",
                      "$5,000–$10,000",
                      "$10,000+",
                      "Let’s discuss",
                    ].map((budget, i) => (
                      <label className="choice" key={budget}>
                        <input
                          type="radio"
                          name="budget"
                          value={budget}
                          required
                          defaultChecked={i === 4}
                        />
                        <span>{budget}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="message-field">
                  A little about your project
                  <textarea
                    ref={messageField}
                    name="message"
                    rows={3}
                    placeholder="The idea, the challenge, the dream. We’re all ears."
                    required
                    minLength={12}
                    maxLength={2000}
                  />
                </label>
                {enquiryCampaign && <label className="contact-consent">
                  <input type="checkbox" checked={includeCampaign} onChange={event => setIncludeCampaign(event.target.checked)}/>
                  <span>Include the {enquiryCampaign.name === launchCampaign.name ? 'product launch checklist' : enquiryCampaign.name === redesignCampaign.name ? 'website redesign' : 'worksheet'} link from {enquiryCampaign.source} as the source of this enquiry.</span>
                </label>}
                <label className="contact-consent"><input type="checkbox" name="consent" required /> <span>I agree to send my details to NasyrTech for a project follow-up.</span></label>
                {emailAvailable && <label className="contact-consent"><input type="checkbox" name="emailConsent" required /> <span>I agree to receive an email acknowledgement and have my enquiry details sent to the NasyrTech team by email.</span></label>}
                <p className="contact-privacy">Read our <a href="/privacy-policy/" target="_blank" rel="noopener noreferrer">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></a>.</p>
                {configStatus === 'ready' && !emailAvailable && <p className="form-error" role="status">Email notifications are temporarily unavailable. Please also email <a href="mailto:contact@nasyrtech.com">contact@nasyrtech.com</a> so our team receives your enquiry.</p>}
                {configStatus === 'unavailable' && <p className="form-error" role="status">We couldn’t connect the enquiry form. Please retry or email <a href="mailto:contact@nasyrtech.com">contact@nasyrtech.com</a>.</p>}
                {configStatus === 'unavailable' && <button type="button" className="contact-restart" onClick={() => setConfigAttempt(value => value + 1)}>Retry connection</button>}
                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}
                <div className="form-submit">
                  <PhysicsButton type="submit" className="pill-button dark" disabled={pending || Boolean(receipt) || configStatus !== 'ready'}>
                    {pending ? "Sending…" : receipt ? "Enquiry received" : configStatus === 'checking' ? "Preparing form…" : "Send my enquiry"}
                    <ArrowUpRight size={19} />
                  </PhysicsButton>
                  <span>
                    Your details go to our team.
                    <br />
                    No payment is taken.
                  </span>
                </div>
                {formError && attempt.current && <button type="button" className="contact-restart" onClick={() => {attempt.current=null;setFormError('');}}>Start a new enquiry</button>}
                {receipt && <button type="button" className="contact-restart" onClick={() => {attempt.current=null;setReceipt('');}}>Send another enquiry</button>}
                <p className="form-status" role="status">
                  {receipt ? `Your enquiry was saved for the NasyrTech team. Reference: ${receipt}. Email delivery is not confirmed.` : ""}
                </p>
              </form>
            </div>
          </section>);
}
