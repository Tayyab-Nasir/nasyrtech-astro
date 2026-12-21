import { ArrowUpRight } from '@phosphor-icons/react';
import { useProjectLink } from './project-market-links';
import { matchdayCasePath, matchdayDemoPath, ticketingEnquiry, ticketingGuideModified, ticketingGuidePath, ticketingGuideTitle } from './matchday-content';

const selectionImage = '/images/matchday-pass/selection.webp';
const entryImage = '/images/matchday-pass/entry.webp';
const selectionAlt = 'Annotated North Stand booking preview showing the front rail at seat B14, its restricted-view warning and its €22 all-in price';
const entryAlt = 'Annotated mock confirmation showing the North Stand wheelchair space and adjacent companion seat, Gate N2 and the level access note';

export function MatchdayCaseEvidence() {
  return <section className="section completed-project-gallery matchday-evidence" aria-labelledby="matchday-evidence-title">
    <div className="section-intro">
      <h2 id="matchday-evidence-title">What changed with the seat?</h2>
      <p>Two checks from the local prototype. Open either annotated screenshot to inspect the details.</p>
    </div>
    <div className="completed-gallery-grid">
      <figure>
        <a href={selectionImage} aria-label="Open the full-size restricted-view seat screenshot">
          <img src={selectionImage} alt={selectionAlt} width="1440" height="810" loading="lazy" decoding="async"/>
        </a>
        <figcaption>
          <h3>A rail changes the choice.</h3>
          <p>In North block N12, row B, seat 14 carries a rail warning and a €22 all-in price. Changing to seat 12 changes the view note and brings the total to €28. The sold-out seat between them stays unavailable.</p>
          <a className="text-link" href={matchdayDemoPath + 'seats/north/b14/'}>Inspect North Stand seat B14 <ArrowUpRight size={16} aria-hidden="true"/></a>
        </figcaption>
      </figure>
      <figure>
        <a href={entryImage} aria-label="Open the full-size wheelchair and companion confirmation">
          <img src={entryImage} alt={entryAlt} width="1440" height="810" loading="lazy" decoding="async"/>
        </a>
        <figcaption>
          <h3>Two places, one gate.</h3>
          <p>On the North platform, row P, space 01 costs €28 and the optional adjacent companion seat 02 adds €0. The mock confirmation lists both places, Gate N2 and the level route. The companion price is a rule of this fictional fixture.</p>
          <a className="text-link" href={matchdayDemoPath + 'view/north/p01-pair/'}>Review the wheelchair and companion pair <ArrowUpRight size={16} aria-hidden="true"/></a>
        </figcaption>
      </figure>
    </div>
    <div className="resource-reading matchday-test-note">
      <h2>Why build the ground in 3D?</h2>
      <p>A camera at North B14 has to show the same rail when someone turns away and looks back. We placed the seats, steps, tunnel and goals in one model, then gave each seat an eye position. The west tunnel opens at halfway. From there the east stand is ahead and both goals are off to the sides. <a href={matchdayDemoPath + '#walkout'}>Take the walk from the tunnel to the stadium overview</a>.</p>
      <p>Rendering thousands of chairs has a cost on a phone. Repeated seats share geometry. Someone using the step-by-step route can still compare places, see a rendered view from their seat and get the same pass when 3D is unavailable.</p>
      <h2>How we checked the journey</h2>
      <p>We followed the booking on desktop and phone-sized screens, then selected a seat by keyboard with reduced motion enabled. We went back from review, changed the seat and checked the new total and gate against the mock confirmation. These are functional checks on the prototype. Validation with supporters, stewards and the club’s access officer would be a separate stage.</p>
      <p>For a live venue, use the <a href={ticketingGuidePath}>football ticketing website checklist for clubs</a> to assign the pricing, inventory and entry checks to their owners.</p>
    </div>
  </section>;
}

export function FootballTicketingArticle() {
  const projectLink = useProjectLink();
  return <article className="resource-article">
    <header className="section resource-article-header">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/resources/">Resources</a><span>/</span><span aria-current="page">Football ticketing website design</span></nav>
      <p className="resource-kicker">Guide · Websites · <time dateTime="2026-11-29">November 29, 2026</time> · Updated <time dateTime={ticketingGuideModified}>December 21, 2026</time></p>
      <h1>{ticketingGuideTitle}</h1>
      <p className="resource-intro">A football ticketing website should tell a supporter which fixture they’re buying for, what they’ll see from a seat, what their party will pay and which gate to use. Test all four answers with one home fixture before opening sales.</p>
      <p className="resource-byline">By NasyrTech</p>
    </header>
    <figure className="section resource-article-image">
      <a href={selectionImage} aria-label="Open the full-size annotated seat selection">
        <img src={selectionImage} alt={selectionAlt} width="1440" height="810" decoding="async"/>
      </a>
      <figcaption>Seat B14 in the simulated Camp Nou concept. The labels identify the selected place and its sightline warning in the Matchday Pass prototype.</figcaption>
    </figure>
    <div className="section resource-reading">
      <h2 id="keep-integrate-or-build">Should a football club keep its ticketing software or build a custom booking site?</h2>
      <p>Keep hosted ticketing if it already handles your seat holds, payments, refunds and gate scans. Redesign the club site around that checkout when supporters struggle to find a fixture or choose a seat. Scope a custom booking flow only where a specific requirement remains unmet and the club can test and support it.</p>
      <ul>
        <li><strong>Keep the hosted checkout.</strong> Test that each fixture button leads to the right match and retains the selected price and accessibility information. Confirm who owns edits, refund requests and fan support.</li>
        <li><strong>Integrate the club site with the ticketing provider.</strong> Check which endpoints your contract includes, which system controls availability and fees, and how fans reach the hosted booking page if the connection fails. Never show a cached seat as available when the provider cannot confirm it.</li>
        <li><strong>Scope a custom booking flow.</strong> Name the requirement the current system cannot meet. Ask the box office to demonstrate seat holds, payment reconciliation, partial refunds, gate scanning and the recovery plan before moving real ticket sales.</li>
      </ul>
      <p>Compare what providers show publicly with what your contract covers. For example, <a href="https://www.kaizenticketing.com/product/">Kaizen describes access-control integrations and scanning reports</a>. Ask each supplier which scanner, refund and data export capabilities can be tested for your club.</p>
      <p><a href="/downloads/football-ticketing-platform-checklist.csv" download>Download the football ticketing platform comparison checklist</a> and compare all three approaches against the same home fixture.</p>
      <h2>Which fixture is on sale?</h2>
      <p>Show the home and away teams, venue, date, kick-off time and time zone on the fixture card and again at review. Label a provisional kick-off explicitly. For a soccer club hosting teams from different time zones, say whether the published time is local to the ground. Have the fixture editor move a test match from Saturday to Sunday and check every place that still quotes Saturday.</p>
      <h2>Can someone select the same seat without using the map?</h2>
      <p>Pair the plan with a keyboard-operable list. Use the same stand, block, row and seat identifiers in both. Write “Sold out” beside an unavailable place and label each wheelchair space and its adjacent companion place separately. Let someone choose the space on its own and find the companion price before proceeding. W3C explains the principles behind <a href="https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html">keyboard operation</a> and <a href="https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html">conveying information beyond colour</a>.</p>
      <p>Ask the venue’s access lead to verify the seating locations and routes the online map describes. UK clubs can use <a href="https://sgsa.org.uk/document/accessible-stadia/">the Sports Grounds Safety Authority’s Accessible Stadia guidance</a> alongside their own venue records.</p>
      <h2>What will the supporter see?</h2>
      <p>Identify which stand or seat a preview represents. A photograph from the front of a block can mislead someone sitting behind a rail three rows up. Describe the obstruction and the part of play it affects next to the seat price. Ask the venue team to verify the view at seated eye level, including from each wheelchair platform.</p>
      <p><a href="https://burnleyfc.freshdesk.com/support/solutions/articles/201000113128-virtual-venue">Burnley FC’s Virtual Venue guide</a> shows how supporters can compare seat views and see warnings before adding tickets to the basket. It also explains a separate path for supporters eligible to book an accessible and companion place. Ask your box office to test both paths under its own access rules.</p>
      <h2>What will the whole party pay?</h2>
      <p>Give the all-in price in the sale currency as soon as a seat is priced. Show the ticket amount, compulsory fees and any companion charge, then carry the same total into review. In our fictional North Stand, seat B12 is €26 plus a €2 booking fee. The supporter sees €28 before confirming. Set your own prices and companion policy with the ticket office. <a href={matchdayDemoPath + 'view/north/b12/'}>See the sample €28 price breakdown</a>.</p>
      <p>For UK sales, review how to present mandatory booking fees and other charges with <a href="https://www.gov.uk/government/publications/price-transparency-cma209/providing-clear-and-accurate-information-about-prices-summary">the Competition and Markets Authority’s price transparency guidance</a>.</p>
      <h2>What if a seat sells while someone is choosing?</h2>
      <p>Agree with the inventory provider when a seat is held, when the hold expires and when the system checks again. If another buyer takes the seat, keep the match and stand, explain what changed and let the supporter pick again. Keep any access requirements in view. Test that the change is announced to a screen reader without moving focus away from the choice. <a href="https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html">W3C guidance on status messages</a>.</p>
      <h2>Can a steward use the confirmation at the gate?</h2>
      <p>Repeat the stand, block, row, seat and gate in text the supporter can find on a phone. State the route from the named entrance, including a lift or step-free approach where the venue has verified one. Give matchday operations a way to publish a gate change. At Spotify Camp Nou, the club identifies where to find matchday assistance and describes adjacent companion seating. <a href="https://www.fcbarcelona.com/en/club/accessibility-facilities/spotify-camp-nou">FC Barcelona’s stadium accessibility guide</a>.</p>
      <h2>What belongs on the prelaunch checklist?</h2>
      <ol>
        <li><strong>Fixture editor.</strong> Change kick-off in the test schedule. Open the original fixture link and compare its date with the review and confirmation.</li>
        <li><strong>Access officer.</strong> Start with a keyboard on a small screen. Select a wheelchair space, add and remove a companion, then find the step-free route.</li>
        <li><strong>Ticket office.</strong> Move from a restricted seat to an unrestricted one. Check the warning, fee and final total against the price sheet.</li>
        <li><strong>Ticketing supplier.</strong> In its test environment, use two sessions to request the last seat. Check which session gets the seat and what the other buyer sees.</li>
        <li><strong>Matchday steward.</strong> Stand at the indicated gate with a sample confirmation. Trace the route to the block and record any mismatch in gate names or access instructions.</li>
      </ol>
      <p>Give each failed check a named owner, an example fixture and a retest date. For registration and volunteer publishing across the wider club site, use the <a href="/resources/sports-club-website-redesign/">sports club website redesign checklist</a>.</p>
      <h2>What should a club bring to a ticketing brief?</h2>
      <p>Bring a sample fixture, a seat plan, your fee rules and the accessible entry notes used by stewards. Walk through <a href={matchdayDemoPath}>Matchday Pass, our simulated stadium demo</a>, or read <a href={projectLink(matchdayCasePath)}>how we designed and tested its mobile ticketing journey</a> to see the decisions in context.</p>
      <p><a href={projectLink(ticketingEnquiry)}>Discuss your ticketing project <ArrowUpRight size={16} aria-hidden="true"/></a></p>
    </div>
  </article>;
}
