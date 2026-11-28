CREATE TABLE `assistant_lead_reviews` (
	`lead_id` text PRIMARY KEY NOT NULL,
	`market_slug` text NOT NULL,
	`received_at` integer NOT NULL,
	`qualification` text NOT NULL,
	FOREIGN KEY (`lead_id`) REFERENCES `assistant_leads`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "assistant_lead_reviews_outcome" CHECK("assistant_lead_reviews"."qualification" IN ('unreviewed', 'qualified', 'excluded'))
);

--> statement-breakpoint
CREATE INDEX `assistant_lead_reviews_received` ON `assistant_lead_reviews` (`received_at`,`market_slug`);
