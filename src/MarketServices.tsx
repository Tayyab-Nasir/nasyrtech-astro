import { Browser, FlowArrow, Megaphone, FilmSlate } from '@phosphor-icons/react';
import { services } from './content';
import { type MarketBrief } from './market-briefs';
import { type Market, withProjectMarket } from './market-index';
import { plansFor, priceSummary } from './pricing-data';
import { offeringContact, offeringPath, offerings, pricingPath } from './service-offerings';

export const capabilities = [
  { key: 'website', title: 'Website design & development', Icon: Browser },
  { key: 'automation', title: 'Workflow automation', Icon: FlowArrow },
  { key: 'marketing', title: 'Digital marketing', Icon: Megaphone },
  { key: 'animation', title: 'Animation & video', Icon: FilmSlate },
] as const;

export function ServiceChoice({ market, brief, capability }: {
  market: Market; brief: MarketBrief; capability: (typeof capabilities)[number];
}) {
  const { key, title, Icon } = capability;
  const useCase = brief.services[key];
  const item = offerings.find(offering => offering.slug === useCase.slug)!;
  const related = useCase.relatedSlug && offerings.find(offering => offering.slug === useCase.relatedSlug);
  const focusedPlan = plansFor(item)[0];
  return <article className="market-service" id={key} aria-labelledby={key + '-heading'}>
    <Icon size={30} weight="regular" aria-hidden="true"/>
    <h3 id={key + '-heading'}>{title}</h3>
    <p>{useCase.text}</p>
    <a className="market-offering-link" href={withProjectMarket(offeringPath(item), market)}>{item.title}</a>
    {market.slug === 'toronto' && key === 'animation' &&
      <a className="market-film-jump location-inline" href="#reconciliation-example">Watch the four-second reconciliation example</a>}
    <div className="market-service-actions">
      <a href={withProjectMarket(pricingPath(services[item.parent].id, item.slug), market)}
        aria-label={'From ' + priceSummary(focusedPlan) + '. Compare ' + item.title + ' packages'}>
        From {priceSummary(focusedPlan)}
      </a>
      <a href={withProjectMarket(offeringContact(item), market)} aria-label={'Brief this service for ' + market.city + ' (' + item.title + ')'}>Brief this service</a>
    </div>
    <details className="market-package">
      <summary>What the starting price includes<span className="sr-only">{' for ' + item.title}</span></summary>
      <dl>
        <dt>Deliverable</dt><dd>{focusedPlan.summary}</dd>
        <dt>Estimated delivery</dt><dd>{focusedPlan.delivery}</dd>
        <dt>Reviews</dt><dd>{focusedPlan.revisions}</dd>
      </dl>
    </details>
    {related && <a className="market-offering-link" href={withProjectMarket(offeringPath(related), market)}>{related.title}</a>}
  </article>;
}
