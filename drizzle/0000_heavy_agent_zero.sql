CREATE TABLE `assistant_leads` (
	`id` text PRIMARY KEY NOT NULL,
	`session_hash` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`company` text DEFAULT '' NOT NULL,
	`website` text DEFAULT '' NOT NULL,
	`offering` text NOT NULL,
	`plan` text DEFAULT '' NOT NULL,
	`specialist` text NOT NULL,
	`brief` text NOT NULL,
	`timezone` text NOT NULL,
	`preferred_time` text DEFAULT '' NOT NULL,
	`status` text NOT NULL,
	`consent_version` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assistant_lead_request` ON `assistant_leads` (`session_hash`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `assistant_leads_expiry` ON `assistant_leads` (`expires_at`);--> statement-breakpoint
CREATE TABLE `assistant_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `assistant_limits_expiry` ON `assistant_limits` (`expires_at`);--> statement-breakpoint
CREATE TABLE `assistant_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`csrf` text NOT NULL,
	`expires_at` integer NOT NULL,
	`locked_until` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `assistant_sessions_expiry` ON `assistant_sessions` (`expires_at`);