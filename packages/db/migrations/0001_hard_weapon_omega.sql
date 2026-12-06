CREATE TABLE `live_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`title` text NOT NULL,
	`session_type` text NOT NULL,
	`description` text,
	`scheduled_at` integer NOT NULL,
	`duration_min` integer DEFAULT 60 NOT NULL,
	`price_in_paise` integer DEFAULT 0 NOT NULL,
	`max_seats` integer DEFAULT 30 NOT NULL,
	`meeting_url` text,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `session_bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`student_id` text NOT NULL,
	`razorpay_payment_id` text,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `live_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_student_unique` ON `session_bookings` (`session_id`,`student_id`);--> statement-breakpoint
ALTER TABLE `video_lessons` ADD `teacher_id` text REFERENCES user(id);--> statement-breakpoint
ALTER TABLE `video_lessons` ADD `instructions` text;