import { ArrowUpRight, DownloadSimple } from '@phosphor-icons/react';
import { AnimatedWords } from './MotionExperience';
import { useProjectLink } from './project-market-links';
import { offeringContact, type Offering } from './service-offerings';

export const websiteRedesignBriefPath = '/services/website-design/#website-redesign-brief';

export function WebsiteRedesignBrief({ item }: { item: Offering }) {
  const projectLink = useProjectLink();

  return <section className="section website-redesign-brief" id="website-redesign-brief" aria-labelledby="redesign-brief-title" tabIndex={-1}>
    <div className="redesign-brief-layout">
      <header className="redesign-brief-intro">
        <h2 id="redesign-brief-title"><AnimatedWords text="Website redesign brief"/></h2>
        <p>Agree what visitors need to do, which pages and URLs to keep, and who will check the new site before it goes live.</p>
        <div className="redesign-brief-downloads">
          <a href="/downloads/website-redesign-brief.txt" download="website-redesign-brief.txt"><DownloadSimple size={18} aria-hidden="true"/>Download the brief (.txt)</a>
          <a href="/downloads/website-redesign-url-map.csv" download="website-redesign-url-map.csv"><DownloadSimple size={18} aria-hidden="true"/>Download the URL map (.csv)</a>
        </div>
      </header>

      <figure className="redesign-brief-example">
        <figcaption>A permanent redirect on NasyrTech</figcaption>
        <p>We moved the Toronto explainer page into the city guide. A visitor using the old address still lands on the animation section.</p>
        <dl>
          <dt>Old address</dt><dd><code>/services/explainer-videos-toronto/</code></dd>
          <dt>Expected result</dt><dd>HTTP 308 and the new animation section</dd>
        </dl>
        <a href="/service-areas/toronto/#animation">See where the old address leads <ArrowUpRight size={17} aria-hidden="true"/></a>
      </figure>
    </div>

    <div className="redesign-brief-checks">
      <div><h3>Visitor tasks</h3><p>Pick three tasks visitors must complete. For each one, record how they enter, what they see when they succeed and where you can verify the result.</p></div>
      <div><h3>Content and URLs</h3><p>Start with pages people already find or bookmark. Decide what to keep, redirect to a relevant replacement or retire. Record the new destination and expected HTTP status.</p></div>
      <div><h3>Editing and launch</h3><p>Have an editor publish a test change. Check keyboard access and form errors, confirm a test enquiry reaches its owner, and agree who can roll back the release.</p></div>
    </div>

    <footer className="redesign-brief-footer">
      <a className="pill-button dark" href={projectLink(offeringContact(item))}>Start a redesign enquiry <ArrowUpRight size={18} aria-hidden="true"/></a>
      <p>Use the <a href="/resources/website-redesign-handover/">website redesign handover checklist</a> to assign launch checks and account owners. See guidance from <a href="https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes">Google Search Central</a> and <a href="https://www.w3.org/WAI/test-evaluate/preliminary/">W3C’s Web Accessibility Initiative</a>.</p>
    </footer>
  </section>;
}
