import { useProjectLink } from './project-market-links';
import { websiteRedesignBriefPath } from './WebsiteRedesignBrief';

export default function WebsiteRedesignHandoverArticle() {
  const projectLink = useProjectLink();
  return <article className="resource-article">
    <header className="section resource-article-header">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a><span>/</span><a href="/resources/">Resources</a><span>/</span><span aria-current="page">Website redesign handover</span>
      </nav>
      <p className="resource-kicker">Guide · Websites · <time dateTime="2026-11-22">November 22, 2026</time></p>
      <h1>Website redesign handover checklist</h1>
      <p className="resource-intro">Plan how to move important pages, test customer enquiries, and give your team control of the new site.</p>
      <p className="resource-byline">By NasyrTech</p>
    </header>
    <figure className="section resource-article-image">
      <img src="/images/resources/website-redesign-handover.webp" alt="Two people pass a notebook over a desk with a website sitemap and laptop" width="1440" height="960" decoding="async"/>
      <figcaption>Illustration created for NasyrTech.</figcaption>
    </figure>
    <div className="section resource-reading">
      <p className="resource-lead">Before a redesigned website goes live, map the pages customers already use, verify that enquiries reach the right person, and confirm that the business controls the accounts needed to run the site. Give each check an owner, an expected result, and a way to verify it after launch.</p>
      <p>Imagine a café whose private-events page moves during a redesign. A customer follows the old link from a business directory. A permanent redirect can take that customer to the new private-events page without asking them to start over. This fictional example is one journey a launch team could test.</p>
      <p><a href="/downloads/website-redesign-brief.txt" download>Download the editable redesign brief (TXT)</a> and <a href="/downloads/website-redesign-url-map.csv" download>download the URL map (CSV)</a> to record your checks.</p>

      <h2>Start with the jobs visitors need to do</h2>
      <p>Pick three important tasks, such as getting a quote, booking an appointment, or checking whether you serve a particular area. Ask the people who answer the phone and inbox which pages they send customers to. Record where each journey starts, where it should end, and who will check it.</p>

      <h2>Map old URLs to relevant new pages</h2>
      <p>List the old address, the planned destination, and the expected result. Include links from search, directory profiles, campaigns, printed materials, and bookmarked pages. In the café example, the URL map would pair <code>/functions</code> with <code>/private-events</code>. The tester would open the old address and confirm that the new page explains how to book an event.</p>
      <p>Where a suitable replacement exists, ask your developer to set up a permanent redirect and test it. Decide explicitly which pages should be retired. See <a href="https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes">Google’s guidance on URL mapping and redirects</a>.</p>

      <h2>Confirm who owns the essential accounts</h2>
      <p>Inventory the registrar, DNS, host, content management system, business email, analytics, and booking or payment providers. Record the provider, account owner, renewal owner, and recovery contact in the handover. Keep credentials and recovery codes in the business’s password manager. If the launch involves DNS changes, identify who will verify that existing email records keep working.</p>

      <h2>Follow an enquiry through to its owner</h2>
      <p>Send a clearly labelled test enquiry from a phone and from a computer. Confirm that the expected inbox or queue receives it and that the right person knows what to do next. Repeat after launch, when the form uses the live configuration. If several people share the inbox, agree who covers absences and how to flag an unassigned request.</p>
      <p>Use the <a href="/resources/website-enquiry-handoff/">website enquiry handoff guide</a> to record the owner and fallback for each step.</p>

      <h2>Check what will be published and transferred</h2>
      <p>Confirm public contact details, services, prices, offers, and important links. Record who supplied images, fonts, and video and where usage rights are documented. Ask a staff editor to publish a test change and replace an image in the preview. Name the person who approves launch and the person who can restore the site from a usable backup.</p>

      <h2>Agree what happens after launch</h2>
      <p>Keep the final URL map, tested journeys, account inventory, known issues, and support contacts together. Check representative redirects, form delivery, and the sitemap after launch. Review reported errors and search visibility over the following weeks. Assign one person to keep the handover current when providers or contact details change.</p>
      <p>Use <a href={projectLink(websiteRedesignBriefPath)}>NasyrTech’s website redesign brief and URL map</a> to scope the work, or <a href={projectLink("/contact/?service=websites-ecommerce&offering=website-design#project-brief")}>start a website redesign enquiry</a>.</p>
    </div>
  </article>;
}
