CREATE TABLE `feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`kind` text NOT NULL,
	`team` text,
	`choice` text,
	`note` text,
	`evaluation` text
);
--> statement-breakpoint
CREATE TABLE `historical_trades` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`payload` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `refresh_runs` (
	`day` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`details` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`updated_at` text NOT NULL
);
