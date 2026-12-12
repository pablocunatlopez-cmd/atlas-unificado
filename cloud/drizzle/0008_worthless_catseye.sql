CREATE TABLE `saved_videos` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `saved_videos_user_created` ON `saved_videos` (`user_id`,`created_at`);