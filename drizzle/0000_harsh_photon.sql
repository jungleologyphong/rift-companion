CREATE TABLE `rate_buckets` (
	`bucket` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `api_cache` (
	`cache_key` text PRIMARY KEY NOT NULL,
	`payload_json` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `masteries` (
	`player_key` text NOT NULL,
	`champion_id` integer NOT NULL,
	`points` integer NOT NULL,
	`level` integer NOT NULL,
	`last_play_time` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`player_key`, `champion_id`)
);
--> statement-breakpoint
CREATE INDEX `mastery_champion_points` ON `masteries` (`champion_id`,`points`);--> statement-breakpoint
CREATE TABLE `matches` (
	`match_id` text PRIMARY KEY NOT NULL,
	`platform` text NOT NULL,
	`payload_json` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `player_matches` (
	`player_key` text NOT NULL,
	`match_id` text NOT NULL,
	`champion_id` integer NOT NULL,
	`queue` integer NOT NULL,
	`started_at` integer NOT NULL,
	`duration` integer NOT NULL,
	`win` integer NOT NULL,
	`kills` integer NOT NULL,
	`deaths` integer NOT NULL,
	`assists` integer NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`player_key`, `match_id`)
);
--> statement-breakpoint
CREATE INDEX `player_champion_window` ON `player_matches` (`champion_id`,`started_at`,`queue`);--> statement-breakpoint
CREATE TABLE `players` (
	`player_key` text PRIMARY KEY NOT NULL,
	`platform` text NOT NULL,
	`puuid` text NOT NULL,
	`game_name` text NOT NULL,
	`tag_line` text NOT NULL,
	`profile_json` text NOT NULL,
	`rank_json` text NOT NULL,
	`updated_at` integer NOT NULL
);
