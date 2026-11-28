ALTER TABLE `assistant_lead_reviews` ADD COLUMN `campaign_source` text
  CONSTRAINT `assistant_lead_reviews_campaign_source`
  CHECK (`campaign_source` IN ('linkedin', 'facebook', 'instagram', 'threads', 'youtube', 'reddit', 'quora', 'stackoverflow'));
