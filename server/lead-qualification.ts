import { campaignBriefLine, campaignName, campaignSources, launchCampaign, redesignCampaign } from '../shared/workflow-campaign';
import { services } from '../src/content';
import { markets } from '../src/market-index';
import { catalog } from './catalog';
import { HttpError } from './validation';

// The contact form writes this header when a visitor selects a project market.
const marketHeaders = JSON.stringify(Object.fromEntries(
  markets.map(({ slug, city, country }) => [slug, 'Project market: ' + city + ', ' + country + '\nServices: ']),
));
const familyTitles = JSON.stringify(Object.fromEntries(services.map(({ id, title }) => [id, title])));
const offeringFamilies = JSON.stringify(Object.fromEntries(catalog.map(({ slug, family }) => [slug, family])));
const campaignHeaders = JSON.stringify(campaignSources.flatMap(source => [
  {source, header: campaignBriefLine({name: campaignName, source})},
  {source, offering: redesignCampaign.offering, header: campaignBriefLine({name: redesignCampaign.name, source})},
  {source, offering: launchCampaign.offering, header: campaignBriefLine({name: launchCampaign.name, source})},
]));
const referencePattern = /^NT-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
type Qualification = 'unreviewed' | 'qualified' | 'excluded';

export async function saveLeadQualification(db: D1Database, body: unknown, now: number) {
  const { reference, qualification } = (body ?? {}) as Record<string, unknown>;
  if (typeof reference !== 'string' || !referencePattern.test(reference)
    || (qualification !== 'qualified' && qualification !== 'excluded' && qualification !== 'unreviewed')) {
    throw new HttpError(400, 'invalid_review', 'Choose a valid enquiry and qualification.');
  }
  // The form's first blank line separates its declared fields from visitor notes.
  // A campaign key records the tagged path in those fields, never a referrer.
  const saved = await db.prepare(`
    WITH enquiry AS (
      SELECT id, created_at, offering, replace(brief, char(13) || char(10), char(10)) AS brief
      FROM assistant_leads WHERE id = ? AND expires_at > ?
    ), form AS (
      SELECT enquiry.*, CASE WHEN instr(brief, 'Project market: ') = 1
        THEN substr(brief, instr(brief, char(10)) + 1) ELSE brief END AS fields
      FROM enquiry
    ), selection AS (
      SELECT form.*, CASE WHEN instr(fields, 'Services: ') = 1 AND instr(fields, char(10)) > 0
        AND instr(fields, char(10) || 'Budget: ') = instr(fields, char(10))
        THEN ', ' || substr(fields, length('Services: ') + 1, instr(fields, char(10)) - length('Services: ') - 1) || ', '
        END AS titles,
        CASE WHEN instr(fields, char(10) || char(10)) > 0 THEN
          substr(fields, instr(fields, char(10)) + 1,
            instr(fields, char(10) || char(10)) - instr(fields, char(10)) - 1)
        END AS budget_header
      FROM form
    ), families AS (
      SELECT key, value AS title FROM json_each(?)
    )
    INSERT INTO assistant_lead_reviews (lead_id, market_slug, received_at, qualification, service_families, offering_slug, campaign_source)
    SELECT selection.id, COALESCE(market.key, 'unattributed'), selection.created_at, ?,
      (SELECT json_group_array(family.key ORDER BY family.key)
       FROM families AS family
       WHERE family.key = offering.value OR instr(selection.titles, ', ' || family.title || ', ') > 0),
      offering.key, json_extract(campaign.value, '$.source')
    FROM selection
    LEFT JOIN json_each(?) AS offering ON offering.key = selection.offering
    LEFT JOIN json_each(?) AS market
      ON substr(selection.brief, 1, length(market.value)) = market.value
    LEFT JOIN json_each(?) AS campaign
      ON (selection.fields = selection.brief OR market.key IS NOT NULL)
      AND EXISTS (SELECT 1 FROM families WHERE instr(selection.titles, ', ' || title || ', ') > 0)
      AND instr(trim(substr(selection.budget_header, 1, instr(selection.budget_header, char(10)) - 1)), 'Budget: ') = 1
      AND substr(selection.budget_header, instr(selection.budget_header, char(10)) + 1) = json_extract(campaign.value, '$.header')
      AND (json_extract(campaign.value, '$.offering') IS NULL OR offering.key = json_extract(campaign.value, '$.offering'))
    WHERE true
    ON CONFLICT(lead_id) DO UPDATE SET qualification = excluded.qualification,
      service_families = excluded.service_families, offering_slug = excluded.offering_slug,
      campaign_source = excluded.campaign_source
    RETURNING qualification
  `).bind(reference.slice(3).toLowerCase(), now, familyTitles, qualification, offeringFamilies, marketHeaders, campaignHeaders)
    .first<{ qualification: Qualification }>();
  if (!saved) throw new HttpError(404, 'request_not_found', 'This enquiry is no longer available.');
  return saved;
}
