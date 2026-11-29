import { ArrowUpRight } from '@phosphor-icons/react';
import { AnimatedWords } from './MotionExperience';
import { BrandLogo } from './BrandLogo';
import './resources-page.css';

export const image = '/images/resources/enquiry-handoff.webp';
export const article = '/resources/website-enquiry-handoff/';

export default function ResourcesPage() {
  return <>
    <section className="inner-hero section">
      <h1><AnimatedWords text="Good ideas."/><br/><span className="soft-word"><AnimatedWords text="Put to work."/></span></h1>
      <div className="inner-hero-bottom"><BrandLogo symbolOnly tone="blue" animated/><p className="inner-lede">Practical guides, briefs and tools for the work behind your next idea.</p></div>
    </section>
    <section className="section resources-directory" aria-labelledby="resources-guides">
      <div className="section-intro"><h2 id="resources-guides">Ideas for the work ahead.</h2><p>Start with a question. Leave with a practical next step.</p></div>
      <a className="resource-feature" href={article}>
        <img src={image} alt="A blue glass envelope passed between two hands" width="1440" height="810" loading="eager" decoding="async"/>
        <div><span>Guide · Workflow automation</span><h3>How to stop website enquiries falling between the cracks.</h3><p>Test the handoff, give each request an owner and make follow-up visible.</p><span className="text-link">Read the guide <ArrowUpRight size={18} aria-hidden="true"/></span></div>
      </a>
    </section>
    <section className="section resources-tools" aria-labelledby="resources-tools">
      <div className="section-intro"><h2 id="resources-tools">Tools for a clearer start.</h2><p>Use these alongside your team’s own numbers and project context.</p></div>
      <a className="directory-row" href="/services/workflow-automation/"><h3>Workflow time-savings calculator</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/services/website-design/"><h3>Website redesign brief and URL map</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/regional-launch-checklist/"><h3>Product launch checklist for regional markets</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/game-hud-handoff/"><h3>Game HUD design handoff checklist</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/gtm-engineering-sales-sequences/"><h3>What does a GTM engineer do after a buyer says yes?</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/website-redesign-handover/"><h3>Website redesign handover checklist</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/tourism-website-redesign/"><h3>Tourism website redesign: from event discovery to a trip plan</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/sports-club-website-redesign/"><h3>Sports club website redesign checklist</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/choose-first-workflow-automation/"><h3>Which workflow should you automate first?</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
      <a className="directory-row" href="/resources/animated-explainer-brief/"><h3>Animated explainer video brief</h3><ArrowUpRight size={24} aria-hidden="true"/></a>
    </section>
  </>;
}

export function ExplainerBriefArticle() {
  return <article className="resource-article">
    <header className="section resource-article-header">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/resources/">Resources</a><span>/</span><span aria-current="page">Explainer video brief</span></nav>
      <p className="resource-kicker">Guide · Animation · <time dateTime="2026-11-21">November 21, 2026</time></p>
      <h1>Plan an animated explainer that gets to the point.</h1>
      <p className="resource-intro">A practical brief for the audience, message, review decisions and files behind your video.</p>
      <p className="resource-byline">By NasyrTech</p>
    </header>
    <figure className="section resource-article-image"><img src="/images/resources/explainer-brief.webp" alt="Blank storyboard panels and blue motion shapes on a creative desk" width="1440" height="810" decoding="async"/><figcaption>Illustration created for NasyrTech.</figcaption></figure>
    <div className="section resource-reading">
      <p className="resource-lead">A useful brief gives a creative team the problem to solve before prescribing every scene. Start with one viewer, one idea and one next step.</p>
      <p>Copy the questions below into a document and answer what you can. “Open to advice” is a useful answer when you need help deciding. Agree the final scope, price, rights and revision terms before production begins.</p>
      <h2>Start with the audience and the action</h2>
      <ul><li>Who is the video for, and what do they already understand or misunderstand?</li><li>What one idea should they remember?</li><li>What should they do after watching, and where will that action happen?</li></ul>
      <h2>Give the team the facts</h2>
      <p>Describe the service, product or process in plain language. List essential facts, limitations and wording, along with the person who can verify them. Supply the relevant brand files, screenshots and references you have, and say what needs to be developed. Explain what you like about each reference rather than asking a team to copy it.</p>
      <h2>List the versions and viewing needs</h2>
      <p>Where will people watch: on a website, in a sales presentation or on social media? Identify the main video, shorter cuts, aspect ratios and stills you may need. Include language, captions, transcripts, voice and accessibility requirements. Decide which information must remain understandable with sound off.</p>
      <h2>Set decisions at each review</h2>
      <ol><li><strong>Script:</strong> Is the message accurate and understandable?</li><li><strong>Storyboard or animatic:</strong> Does the sequence explain the idea?</li><li><strong>Voice and visual direction:</strong> Are pronunciation, tone and visual treatment right?</li><li><strong>Animation review:</strong> Do movement, captions and sound work together?</li><li><strong>Final files:</strong> Are the versions and destinations correct?</li></ol>
      <p>Name a project owner, the people who check accuracy or legal wording, and one final approver. Set feedback dates and a launch date. Ask what a revision round includes and how changes to an approved script or storyboard are handled; do not assume unlimited revisions.</p>
      <h2>Clarify budget, rights and delivery</h2>
      <p>Share a budget range or limit and separate must-have versions from optional ones. State the countries, channels and duration of intended use. Identify the assets you supply and the permissions you hold. Ask how music, voice, stock material and generated media may be used, whether source files are included, and what future editing or renewal may cost. Confirm the agreed rights in writing.</p>
      <h2>A fictional example</h2>
      <p>A print shop wants first-time customers to understand how to approve artwork. The intended action is to check a proof and reply with approval or a correction. The video will appear on a proof-help page and may also be shared in an email. The shop supplies its actual wording, assigns its production manager to check the steps and signs off the script before detailed animation. It confirms captions, a short version and music use in email as part of the quote. This is an illustrative scenario, not a client project or result.</p>
      <h2>Decide what to learn</h2>
      <p>Choose a measure that matches the purpose, such as completion on a specific player or qualified enquiries from a clearly defined campaign. Record the baseline, the observation period and who will review it. Views alone do not establish understanding or sales.</p>
      <p>Explore <a href="/services/animated-explainer-videos/">NasyrTech’s animated explainer video service</a>, or discuss your requirements through the <a href="/contact/">project enquiry form</a>.</p>
    </div>
  </article>;
}

export function EnquiryHandoffArticle() {
  return <article className="resource-article">
    <header className="section resource-article-header">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/resources/">Resources</a><span>/</span><span aria-current="page">Website enquiries</span></nav>
      <p className="resource-kicker">Guide · Workflow automation · <time dateTime="2026-11-21">November 21, 2026</time></p>
      <h1>How to stop website enquiries falling between the cracks.</h1>
      <p className="resource-intro">A practical way to test the handoff, assign an owner and make the next step visible.</p>
      <p className="resource-byline">By NasyrTech</p>
    </header>
    <figure className="section resource-article-image"><img src={image} alt="A blue glass envelope passed between two hands" width="1440" height="810" decoding="async"/><figcaption>Illustration created for NasyrTech.</figcaption></figure>
    <div className="section resource-reading">
      <p className="resource-lead">A contact form can work perfectly and still leave a customer waiting. The notification reaches a shared inbox, two people assume the other will respond, and the request has no owner or follow-up date.</p>
      <p>Before buying another tool or redesigning your website, test what happens after someone presses Send. Does the right person receive the request, know what to do next, and have a way to record that it happened?</p>
      <h2>Follow one enquiry from the customer’s side</h2>
      <p>On a phone, submit a clearly labelled test through each route customers use: contact, quote request and, where applicable, booking or chat. Check the confirmation shown to the visitor. Then check the destination inbox or work queue, including spam and forwarding rules.</p>
      <p>For each route, write down five things:</p>
      <ol><li><strong>Source:</strong> Which page and channel produced the request?</li><li><strong>Owner:</strong> Who is responsible for the next action, including when the usual person is away?</li><li><strong>Deadline:</strong> When should the team follow up, based on its actual working hours?</li><li><strong>Next step:</strong> Call, email, request missing details or politely decline?</li><li><strong>Completion:</strong> Where does the team record that the response was sent?</li></ol>
      <p>A shared spreadsheet may be enough for a low-volume business. The goal is a visible process, not a new app for its own sake.</p>
      <h2>Start with one routing rule</h2>
      <p>Imagine a print shop receiving quote requests by email and through its website. Both arrive in a shared inbox. A first workflow could put each new request in one queue, assign an owner and create a follow-up task. If the owner is unavailable or the request remains untouched past an agreed time, the queue can notify a backup.</p>
      <p>This is an illustrative example, not a client case or a promised result. Decide how to handle duplicates, incomplete requests and spam before turning on automation. Keep a person responsible for accepting a job and reviewing any AI-drafted response.</p>
      <h2>Measure the handoff, not just the form</h2>
      <p>Over a consistent period, count received requests, requests assigned to an owner, responses sent and enquiries the team considers a fit. Record the source only where it is known. A form submission is not automatically a qualified lead, and a visitor count is not the same thing as an enquiry.</p>
      <p>Compare the same definitions before and after a change. With a small number of enquiries, review individual cases rather than drawing conclusions from percentages. Avoid putting personal information in a public report.</p>
      <h2>Choose one workflow to improve</h2>
      <p>Choose a repeated handoff with a clear owner and a visible failure path. Start with one source and a way to review exceptions. Expand when the team can see what happens if a message fails or arrives twice. If you’re comparing several processes, use the <a href="/resources/choose-first-workflow-automation/">guide to choosing your first automation</a>.</p>
      <p>Explore NasyrTech’s <a href="/services/workflow-automation/">workflow automation service and time-savings calculator</a>, or discuss your requirements through the <a href="/contact/">project enquiry form</a>.</p>
      <p className="resource-publication">An earlier version of this guide was published on <a href="https://www.linkedin.com/pulse/practical-way-stop-website-enquiries-falling-between-cracks-w89xf/" target="_blank" rel="noopener noreferrer">NasyrTech’s LinkedIn page</a>.</p>
    </div>
  </article>;
}
