CREATE TABLE `recipes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`area` text,
	`cooking_time` integer NOT NULL,
	`servings` integer DEFAULT 1 NOT NULL,
	`ingredients` text NOT NULL,
	`steps` text NOT NULL,
	`image_uri` text,
	`source` text DEFAULT 'local' NOT NULL,
	`external_id` text,
	`source_url` text,
	`youtube_url` text,
	`is_favorite` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
