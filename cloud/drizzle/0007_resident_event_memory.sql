CREATE TABLE `world_process_state` (
	`process_id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`phase` text,
	`telemetry_at` text,
	`observed_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `world_events` (
	`id` text PRIMARY KEY NOT NULL,
	`process_id` text NOT NULL,
	`resident_id` text NOT NULL,
	`previous_state` text,
	`previous_phase` text,
	`state` text NOT NULL,
	`phase` text,
	`telemetry_at` text NOT NULL,
	`observed_at` integer NOT NULL,
	`event_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `world_events_key` ON `world_events` (`event_key`);
--> statement-breakpoint
CREATE INDEX `world_events_resident_observed` ON `world_events` (`resident_id`,`observed_at`);
--> statement-breakpoint
CREATE TABLE `lia_memories` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`resident_id` text NOT NULL,
	`source_message_id` text NOT NULL,
	`category` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`source_message_id`) REFERENCES `cloud_messages`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lia_memories_source` ON `lia_memories` (`user_id`,`resident_id`,`source_message_id`);
--> statement-breakpoint
CREATE INDEX `lia_memories_user_resident_created` ON `lia_memories` (`user_id`,`resident_id`,`created_at`);
