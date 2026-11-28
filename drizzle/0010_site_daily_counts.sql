CREATE TABLE `site_daily_counts` (
	`day` text NOT NULL,
	`page` text NOT NULL,
	`event` text NOT NULL,
	`channel` text NOT NULL,
	`total` integer NOT NULL,
	PRIMARY KEY(`day`, `page`, `event`, `channel`),
	CONSTRAINT "site_daily_counts_positive" CHECK("site_daily_counts"."total" > 0)
);
