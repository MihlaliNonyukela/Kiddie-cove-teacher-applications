CREATE TABLE `applications` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`experience` text NOT NULL,
	`play` text NOT NULL,
	`support` text NOT NULL,
	`content_type` text NOT NULL,
	`duration` real NOT NULL,
	`consent_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `applications_created` ON `applications` (`consent_at`);--> statement-breakpoint
CREATE TABLE `uploads` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`upload_id` text NOT NULL,
	`bytes` integer NOT NULL,
	`created` integer NOT NULL,
	`source` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uploads_token_hash_unique` ON `uploads` (`token_hash`);--> statement-breakpoint
CREATE INDEX `uploads_created` ON `uploads` (`created`);