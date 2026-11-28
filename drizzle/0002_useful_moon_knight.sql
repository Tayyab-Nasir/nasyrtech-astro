CREATE TABLE `assistant_bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`session_hash` text NOT NULL,
	`calendar_key` text NOT NULL,
	`start_at` integer NOT NULL,
	`end_at` integer NOT NULL,
	`state` text NOT NULL,
	`hold_until` integer NOT NULL,
	`conference` text DEFAULT '' NOT NULL,
	`meet_url` text DEFAULT '' NOT NULL,
	`notifications` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `assistant_bookings_availability` ON `assistant_bookings` (`calendar_key`,`start_at`,`end_at`,`state`);--> statement-breakpoint
CREATE INDEX `assistant_bookings_session` ON `assistant_bookings` (`session_hash`,`created_at`);