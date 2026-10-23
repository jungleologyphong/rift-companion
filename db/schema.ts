import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core';
export const players = sqliteTable('players', {
  playerKey: text('player_key').primaryKey(), platform: text('platform').notNull(), puuid: text('puuid').notNull(),
  gameName: text('game_name').notNull(), tagLine: text('tag_line').notNull(),
  profileJson: text('profile_json').notNull(), rankJson: text('rank_json').notNull(), updatedAt: integer('updated_at').notNull(),
});
export const masteries = sqliteTable('masteries', {
  playerKey: text('player_key').notNull(), championId: integer('champion_id').notNull(),
  points: integer('points').notNull(), level: integer('level').notNull(), lastPlayTime: integer('last_play_time').notNull(), updatedAt: integer('updated_at').notNull(),
}, t => [primaryKey({columns:[t.playerKey,t.championId]}),index('mastery_champion_points').on(t.championId,t.points)]);
export const matches = sqliteTable('matches', {
  matchId:text('match_id').primaryKey(), platform:text('platform').notNull(), payloadJson:text('payload_json').notNull(), updatedAt:integer('updated_at').notNull(),
});
export const playerMatches = sqliteTable('player_matches', {
  playerKey:text('player_key').notNull(), matchId:text('match_id').notNull(), championId:integer('champion_id').notNull(),
  queue:integer('queue').notNull(), startedAt:integer('started_at').notNull(), duration:integer('duration').notNull(),
  win:integer('win').notNull(), kills:integer('kills').notNull(), deaths:integer('deaths').notNull(), assists:integer('assists').notNull(),
  role:text('role').notNull(),
},t=>[primaryKey({columns:[t.playerKey,t.matchId]}),index('player_champion_window').on(t.championId,t.startedAt,t.queue)]);
export const cache = sqliteTable('api_cache', {cacheKey:text('cache_key').primaryKey(),payloadJson:text('payload_json').notNull(),expiresAt:integer('expires_at').notNull()});
export const buckets = sqliteTable('rate_buckets',{bucket:text('bucket').primaryKey(),count:integer('count').notNull(),expiresAt:integer('expires_at').notNull()});
