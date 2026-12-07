CREATE TABLE `assessment_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`mooc_slug` text DEFAULT 'placement' NOT NULL,
	`score_percent` integer NOT NULL,
	`total_questions` integer NOT NULL,
	`correct_answers` integer NOT NULL,
	`recommended_level` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `mooc_modules` (
	`id` text PRIMARY KEY NOT NULL,
	`mooc_id` text NOT NULL,
	`order_index` integer DEFAULT 1 NOT NULL,
	`title` text NOT NULL,
	`instructions` text,
	`external_url` text,
	`r2_object_key` text,
	`is_free_preview` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`mooc_id`) REFERENCES `moocs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `moocs` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`subtitle` text,
	`level` text DEFAULT 'Beginner' NOT NULL,
	`is_published` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `moocs_slug_unique` ON `moocs` (`slug`);--> statement-breakpoint
ALTER TABLE `live_sessions` ADD `prerecorded_url` text;--> statement-breakpoint
ALTER TABLE `live_sessions` ADD `includes_software` integer DEFAULT true NOT NULL;