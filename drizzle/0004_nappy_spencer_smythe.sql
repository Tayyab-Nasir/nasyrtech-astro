CREATE TABLE `assistant_notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`recipient_role` text NOT NULL,
	`state` text NOT NULL,
	`provider_reference` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assistant_notification_target` ON `assistant_notifications` (`booking_id`,`recipient_role`);--> statement-breakpoint
CREATE INDEX `assistant_notification_review` ON `assistant_notifications` (`state`,`updated_at`);