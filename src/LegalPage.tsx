import type { ReactNode } from 'react';
import { ArrowDown, ArrowUpRight, EnvelopeSimple } from '@phosphor-icons/react';
import { studioContact } from '../shared/studio-locations';
import { AnimatedWords } from './MotionExperience';
import { AnalyticsChoices } from './SiteAnalytics';
import './legal-page.css';

type LegalSection = { id: string; title: string; content: ReactNode };
type LegalDocument = {
  title: string;
  updated: string;
  first: string;
  second: string;
  description: string;
  sections: LegalSection[];
  related: { href: string; label: string };
};

const privacySections: LegalSection[] = [
  {
    id: 'information-we-collect',
    title: 'Information we collect',
    content: <>
      <p>When you contact us, request a quote, use the studio assistant or ask for a meeting, you may share your name, email address, phone number, company, website, project requirements, preferred service and time zone. You may also provide information in messages or materials you choose to send us.</p>
      <p>If a city is selected, you can remove it from the enquiry. If you come from a recognised campaign, a separate checkbox lets you include its source with your enquiry. When you submit a form or assistant enquiry, you agree to email your name, phone number, email address and enquiry to our team at {studioContact.email} for follow-up. You can also choose to receive an email confirmation.</p>
      <p>When you visit the website, our hosting and security providers may receive technical information such as your IP address, browser, device, requested pages and connection details. We use a hashed connection address, when available, to help limit abusive requests.</p>
    </>,
  },
  {
    id: 'how-we-use-information',
    title: 'How we use your information',
    content: <>
      <p>We use information to answer questions, understand your project, prepare proposals, respond to meeting requests, deliver agreed services and communicate with you. We also use it to operate, protect and improve the website and meet applicable legal obligations.</p>
      <p>Where data protection laws require a legal basis, our use may be based on taking steps at your request before an agreement, performing an agreement, our legitimate interests in operating and securing the studio, meeting a legal obligation, or your consent where required. You can withdraw consent where our use relies on it.</p>
    </>,
  },
  {
    id: 'analytics',
    title: 'Optional site analytics',
    content: <>
      <p>Anonymous usage counts are on by default. Choose <strong>Turn counts off</strong> below to stop counting in this browser. Your choice is saved in this browser and applies across its tabs. Global Privacy Control and Do Not Track turn counting off automatically. You can use the website, download the worksheet and send a project enquiry with counting off.</p>
      <AnalyticsChoices/>
      <p>While counting is on, our own server counts public page opens. On the workflow worksheet we also count when it comes into view, when you request a download and when you choose <strong>Use in my project brief</strong>. We use these totals to improve our service pages and the worksheet. Each action counts at most once per page load. Both legal pages and error pages are excluded.</p>
      <p>Each total is grouped by UTC date, page path, action and recognised campaign and channel labels, such as the website redesign brief on LinkedIn. Other visits are grouped as untagged. These totals exclude names, IP addresses, visitor IDs, referring addresses, full URLs, form details and worksheet answers. This counting uses no analytics cookies or third-party pixels.</p>
      <p>When our server accepts a count, it clears daily totals older than the latest 90 UTC dates. We may retain grouped summaries in our reports. Google Search Console and Bing Webmaster Tools separately report search impressions and clicks. Social platforms report engagement on our profiles.</p>
    </>,
  },
  {
    id: 'worksheet',
    title: 'Workflow worksheet',
    content: <>
      <p>Your worksheet edits and calculations stay in this tab. Downloading it creates a text file on your device. If you choose <strong>Use in my project brief</strong>, the form can read a summary from this tab for up to one hour. You can edit or remove that summary before you send your enquiry.</p>
    </>,
  },
  {
    id: 'studio-assistant',
    title: 'The studio assistant',
    content: <>
      <p>Our assistant helps you explore services and packages or send a request to the team. When AI replies are enabled, the messages you enter may be processed by OpenRouter and its model providers, Groq as a fallback, or OpenAI if selected. Please do not enter passwords, payment card details or other sensitive information into the chat.</p>
      <p>When you submit the assistant form, we save the details you choose to send for follow-up. A preferred meeting time is a request until the team confirms it. The assistant can provide general information, and a person can help with detailed project questions.</p>
    </>,
  },
  {
    id: 'cookies-and-storage',
    title: 'Cookies and browser storage',
    content: <>
      <p>An essential session cookie helps protect assistant requests. Browser storage also remembers choices such as your motion preference and whether the opening animation has played. A short assistant conversation and, when needed, a pending booking reference may be kept in the current tab for up to 30 minutes.</p>
      <p>You can clear the conversation with the assistant’s New conversation control and manage cookies and browser storage in your browser settings. Some website features may need these settings to work.</p>
    </>,
  },
  {
    id: 'sharing-information',
    title: 'How information is shared',
    content: <>
      <p>We use service providers to host and secure the website, process assistant messages, store enquiries and send email. Enquiry notifications use Zoho Mail and may pass through Supabase to connect the website to Zoho. Providers receive the information needed for their role and handle it under their own terms and privacy policies.</p>
      <p>If you choose to open an external website preview, map, social profile or video, that provider may receive information from your browser. We may also disclose information when required by law or to protect rights and security.</p>
    </>,
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    content: <>
      <p>Assistant and contact-form enquiry records are set to expire after 90 days and are removed during routine cleanup. Email correspondence, project records, provider logs and information we need for legal, security or business purposes may be kept for a different period.</p>
      <p>We consider the purpose of the information, whether a project is ongoing, applicable obligations and the need to resolve requests when deciding how long to keep other records.</p>
    </>,
  },
  {
    id: 'your-rights',
    title: 'Your rights and choices',
    content: <>
      <p>Depending on where you live and the laws that apply, you may be able to request access to, correction or deletion of your personal information, object to or restrict certain uses, request a copy, or withdraw consent. These rights may be subject to legal exceptions. You may also have the right to complain to your local data protection authority.</p>
      <p>To make a request, email <a href={`mailto:${studioContact.email}`}>{studioContact.email}</a>. We may need to verify your identity and understand your request before responding. You can also remove an assistant request during the same chat session using the available controls. To change usage counting in this browser, visit <a href="#analytics">Optional site analytics</a>.</p>
    </>,
  },
  {
    id: 'security-and-transfers',
    title: 'Security and international processing',
    content: <>
      <p>We use HTTPS and other technical and organisational measures intended to protect information. No website or transmission can be guaranteed completely secure, so please share only the information needed for your enquiry.</p>
      <p>Our team and service providers may process information in countries other than your own. Where applicable law requires safeguards for international transfers, those requirements apply to the relevant transfer.</p>
    </>,
  },
  {
    id: 'privacy-contact',
    title: 'Questions and updates',
    content: <>
      <p>If you have a question about this policy or how NasyrTech handles information, contact us at <a href={`mailto:${studioContact.email}`}>{studioContact.email}</a> or <a href={`tel:${studioContact.telephone}`}>{studioContact.phone}</a>.</p>
      <p>We may update this policy as our services or practices change. The date at the top of this page shows when it was last updated.</p>
    </>,
  },
];

const termsSections: LegalSection[] = [
  {
    id: 'website-and-services',
    title: 'Website and services',
    content: <>
      <p>These terms explain the general conditions for using the NasyrTech website and enquiring about our creative and technology services, including branding, websites, apps, marketing, animation, games and AI automation.</p>
      <p>Each project is defined by its accepted proposal, package, statement of work or other written agreement. If a project agreement contains a more specific term, that agreement governs the project to the extent permitted by law.</p>
    </>,
  },
  {
    id: 'packages-and-scope',
    title: 'Packages and project scope',
    content: <>
      <p>Our service pages describe package prices, features, estimated timing and revision allowances. We confirm the applicable scope, deliverables, dependencies and price with you before work begins. Any work outside the agreed scope can be discussed and quoted separately.</p>
      <p>Estimates and timelines depend on the information, access, approvals and materials needed for the project. A website enquiry or meeting request does not by itself start a project or confirm a booking.</p>
    </>,
  },
  {
    id: 'revisions-and-feedback',
    title: 'Revisions and collaboration',
    content: <>
      <p>The selected package or project agreement sets out the included review rounds. A revision refines the agreed direction within the approved brief. A new direction, additional deliverable or change in scope may require a separate estimate and schedule.</p>
      <p>Please provide clear, consolidated feedback and requested materials when possible. Delays in feedback, approvals or access can affect delivery dates. We will discuss any material changes with you.</p>
    </>,
  },
  {
    id: 'payments',
    title: 'Pricing and payments',
    content: <>
      <p>Website package prices are shown in US dollars unless stated otherwise. Your accepted proposal or agreement will set the payment schedule, applicable taxes, and any approved third-party costs. Some services are one-time projects and others are recurring, as shown in the package details.</p>
      <p>Hosting, software subscriptions, advertising spend, platform charges and other external costs are included only when the agreement says so. We will discuss additional work before charging for a change in scope.</p>
    </>,
  },
  {
    id: 'delivery-and-approval',
    title: 'Delivery and approval',
    content: <>
      <p>Deliverables, formats, handover and review points depend on the agreed scope. Please review drafts and final files and let us know about any concerns through the agreed project communication channel.</p>
      <p>Launch dates and ongoing support depend on the package and any third-party accounts, materials or approvals needed to complete the work.</p>
    </>,
  },
  {
    id: 'ownership-and-licenses',
    title: 'Ownership and licenses',
    content: <>
      <p>Our 100% custom artwork promise covers the artwork we design for your project. Your written scope lists the pieces we’ll create from your brief. We identify client-supplied materials and licensed assets, such as fonts, stock photos or footage, separately.</p>
      <p>Ownership, permitted use, source files and any transfer of rights are governed by the project agreement and applicable payment terms. Third-party fonts, stock assets, software, AI tools or other licensed materials may have their own conditions.</p>
      <p>You are responsible for having permission to provide the names, logos, images, copy and other materials you ask us to use. We will identify third-party licenses and access requirements where relevant to the agreed deliverables.</p>
    </>,
  },
  {
    id: 'cancellations-and-refunds',
    title: 'Refund policy and cancellations',
    content: <>
      <p>Our 100% satisfaction guarantee and 100% moneyback guarantee apply at your first review, when we present initial work such as a concept, prototype or audit findings.</p>
      <p>If you’re unhappy with the direction, ask for a refund at that review, before you approve it. We’ll refund 100% of the NasyrTech package fee you’ve paid. For monthly plans, this is the first review of the engagement.</p>
      <p>Tell your project contact at the review or email <a href={`mailto:${studioContact.email}`}>{studioContact.email}</a> with your project details. Costs paid separately to third parties, such as ad spend or hosting, are outside the studio fee.</p>
      <p>For other refunds or cancellations, contact us with your project details and the reason for your request. We’ll review the agreement, work completed, approvals, expenses and your rights under applicable law, then explain the outcome in writing.</p>
    </>,
  },
  {
    id: 'service-specific-terms',
    title: 'Service-specific considerations',
    content: <>
      <p>Animation and design work may depend on approved scripts, concepts or creative directions. Website, app, e-commerce and automation work may require access to accounts, hosting or third-party platforms. Marketing services may require approved budgets, content and access to advertising accounts.</p>
      <p>These requirements, along with any milestones, maintenance or platform costs, will be described in the relevant package or project agreement.</p>
    </>,
  },
  {
    id: 'third-party-services',
    title: 'Third-party services and results',
    content: <>
      <p>Some work relies on services operated by other companies, including hosting providers, marketplaces, advertising platforms and AI providers. Their availability, pricing, policies and terms can change independently of NasyrTech.</p>
      <p>Search rankings, advertising performance, audience growth and business results depend on many factors. We do not guarantee a particular ranking, number of leads or commercial outcome.</p>
    </>,
  },
  {
    id: 'using-this-website',
    title: 'Using this website',
    content: <>
      <p>Please use the website lawfully and do not interfere with its security, availability or other visitors. Website copy, visual design and studio materials may be protected by intellectual property rights. Client names and project materials belong to their respective owners where applicable.</p>
      <p>Information on the website is provided for general purposes and may be updated as services and packages change. Our <a href="/privacy-policy/">Privacy Policy</a> explains how website enquiries and personal information are handled.</p>
    </>,
  },
  {
    id: 'terms-contact',
    title: 'Questions or a refund request',
    content: <>
      <p>For questions about these terms, an existing project, a cancellation or a refund request, contact <a href={`mailto:${studioContact.email}`}>{studioContact.email}</a> or call <a href={`tel:${studioContact.telephone}`}>{studioContact.phone}</a>. Include your project or order details so our team can help.</p>
      <p>We may update these terms from time to time. The version and terms that apply to an existing project will depend on its agreement and applicable law.</p>
    </>,
  },
];

export const documents: Record<'privacy' | 'terms', LegalDocument> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 3, 2026',
    first: 'Privacy',
    second: 'Policy.',
    description: 'A clear guide to the information you share with NasyrTech and how we handle it.',
    sections: privacySections,
    related: { href: '/terms-and-conditions/', label: 'Read our Terms and Conditions' },
  },
  terms: {
    title: 'Terms and Conditions',
    updated: 'December 2, 2026',
    first: 'Terms and',
    second: 'Conditions.',
    description: 'The details behind working with NasyrTech, from the first conversation to project handover.',
    sections: termsSections,
    related: { href: '/privacy-policy/', label: 'Read our Privacy Policy' },
  },
};

export default function LegalPage({kind, ready}: {kind: 'privacy' | 'terms'; ready: boolean}) {
  const document = documents[kind];
  return <div className="legal-page">
    <section className="section legal-hero">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span aria-current="page">{document.title}</span></nav>
      <div className="legal-hero-grid">
        <h1><AnimatedWords text={document.first} play={ready}/><br/><span><AnimatedWords text={document.second} play={ready}/></span></h1>
        <div className="legal-intro"><p>{document.description}</p><span>Last updated {document.updated}</span></div>
      </div>
    </section>
    <div className="section legal-layout">
      <nav className="legal-toc" aria-label={`${document.title} sections`}>
        <p>On this page</p>
        <ol>{document.sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}<ArrowDown size={15} aria-hidden="true"/></a></li>)}</ol>
      </nav>
      <div className="legal-content">
        {document.sections.map(section => <section className="legal-section" id={section.id} key={section.id} aria-labelledby={`${section.id}-heading`}>
          <h2 id={`${section.id}-heading`}>{section.title}</h2>
          <div className="legal-body">{section.content}</div>
        </section>)}
        <div className="legal-end">
          <div><EnvelopeSimple size={24} aria-hidden="true"/><p>Need a little clarity?</p><a href={`mailto:${studioContact.email}`}>{studioContact.email}<ArrowUpRight size={18} aria-hidden="true"/></a></div>
          <a className="legal-related" href={document.related.href}>{document.related.label}<ArrowUpRight size={18} aria-hidden="true"/></a>
        </div>
      </div>
    </div>
  </div>;
}

export function LegalBody({section}: {section: LegalSection}) { return <>{section.content}</>; }
