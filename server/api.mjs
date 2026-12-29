import { championBoard } from './champion-board.mjs';
import { latestMeta } from './meta.mjs';
import { tierStats } from './tiers.mjs';
import { ladder } from './ladder.mjs';
import { timelineEvents } from './timeline.mjs';
import { PLATFORMS, RiotClient, ApiError, platform, riotId, puuid, takeBudget } from './riot.mjs';
import { DAY, FORMULA_VERSION, aggregateMatches, championScore, compareLeaderboard } from './ranking.mjs';
const enc = encodeURIComponent;
function json(data, status = 200, headers = {}) { return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } }); }
function number(value, min, max, fallback) { if (value === null || value === undefined || value === '') return fallback; const n = Number(value); if (!Number.isInteger(n) || n < min || n > max) throw new ApiError(400, 'INVALID_PARAMETER', 'Tham số phân trang hoặc bộ lọc không hợp lệ.'); return n; }
export function normalizeMatch(raw, p) {
  if (!raw?.metadata?.matchId || !Array.isArray(raw.info?.participants)) throw new ApiError(502, 'INVALID_MATCH', 'Dữ liệu trận đấu từ Riot chưa đầy đủ.');
  const info = raw.info;
  // Older Match-V5 versions use milliseconds for duration; modern games use seconds.
  const duration = Number(info.gameDuration) > 100000 ? Math.round(info.gameDuration / 1000) : Number(info.gameDuration) || 0;
  return {
    id: raw.metadata.matchId, mapId: info.mapId, platform: p, queue: info.queueId, mode: info.gameMode, version: info.gameVersion, startedAt: info.gameStartTimestamp || info.gameCreation, duration,
    teams: (info.teams || []).map(t => ({ id: t.teamId, win: t.win, bans: t.bans || [], objectives: t.objectives || {} })),
    participants: info.participants.map(x => ({
      participantId: x.participantId, puuid: x.puuid, gameName: x.riotIdGameName || '', tagLine: x.riotIdTagline || '',
      championId: x.championId, championName: x.championName, teamId: x.teamId, win: Boolean(x.win), kills: x.kills || 0, deaths: x.deaths || 0, assists: x.assists || 0,
      role: x.teamPosition || x.individualPosition || '', cs: (x.totalMinionsKilled || 0) + (x.neutralMinionsKilled || 0),
      damage: x.totalDamageDealtToChampions || 0, damageTaken: x.totalDamageTaken || 0, gold: x.goldEarned || 0, vision: x.visionScore || 0,
      level: x.champLevel || 0, items: [0, 1, 2, 3, 4, 5, 6].map(i => x[`item${i}`] || 0), spells: [x.summoner1Id, x.summoner2Id],
      perks: x.perks || null, wardsPlaced: x.wardsPlaced || 0, wardsKilled: x.wardsKilled || 0,
      doubleKills: x.doubleKills || 0, tripleKills: x.tripleKills || 0, quadraKills: x.quadraKills || 0, pentaKills: x.pentaKills || 0,
      remake: Boolean(x.gameEndedInEarlySurrender), totalHeal: x.totalHeal || 0
    }))
  };
}
async function findPlayer(db, key) { const r = await db.prepare('SELECT * FROM players WHERE player_key=?').bind(key).first(); if (!r) throw new ApiError(404, 'PLAYER_NOT_INDEXED', 'Hãy tìm người chơi bằng Riot ID trước khi tải lịch sử.'); return r; }
async function profile(client, db, p, id, now) {
  const routing = PLATFORMS[p].routing;
  const account = await client.get(routing === 'sea' ? 'asia' : routing, `/riot/account/v1/accounts/by-riot-id/${enc(id.name)}/${enc(id.tag)}`);
  const uid = puuid(account.puuid);
  const [summoner, rank, mastery] = await Promise.all([
    client.get(p, `/lol/summoner/v4/summoners/by-puuid/${enc(uid)}`),
    client.get(p, `/lol/league/v4/entries/by-puuid/${enc(uid)}`),
    client.get(p, `/lol/champion-mastery/v4/champion-masteries/by-puuid/${enc(uid)}`),
  ]);
  const key = `${p}:${uid}`;
  const name = account.gameName || id.name, tag = account.tagLine || id.tag;
  const summary = { level: summoner.summonerLevel, icon: summoner.profileIconId };
  const statements = [db.prepare('INSERT INTO players (player_key,platform,puuid,game_name,tag_line,profile_json,rank_json,updated_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(player_key) DO UPDATE SET game_name=excluded.game_name,tag_line=excluded.tag_line,profile_json=excluded.profile_json,rank_json=excluded.rank_json,updated_at=excluded.updated_at').bind(key, p, uid, name, tag, JSON.stringify(summary), JSON.stringify(rank), now), db.prepare('DELETE FROM masteries WHERE player_key=?').bind(key), ...mastery.map(m => db.prepare('INSERT INTO masteries (player_key,champion_id,points,level,last_play_time,updated_at) VALUES (?,?,?,?,?,?)').bind(key, m.championId, m.championPoints, m.championLevel, m.lastPlayTime || 0, now))];
  // D1 batches are transactional; a partial refresh must never erase mastery records.
  await db.batch(statements);
  return { playerKey: key, platform: p, puuid: uid, gameName: name, tagLine: tag, ...summary, rank, masteries: mastery.map(m => ({ championId: m.championId, points: m.championPoints, level: m.championLevel, lastPlayed: m.lastPlayTime })), updatedAt: now, source: 'riot' };
}
function validateMatchId(p, id) {
  if (!new RegExp(`^${p.toUpperCase()}_[0-9]{1,20}$`).test(id || '')) throw new ApiError(400, 'INVALID_MATCH_ID', 'Mã trận đấu không khớp máy chủ.');
}
async function match(client, db, p, id, now) {
  validateMatchId(p, id);
  const stored = await db.prepare('SELECT payload_json FROM matches WHERE match_id=?').bind(id).first();
  if (stored) return JSON.parse(stored.payload_json);
  const raw = await client.get(PLATFORMS[p].routing, `/lol/match/v5/matches/${enc(id)}`, 86400);
  const result = normalizeMatch(raw, p);
  await db.prepare('INSERT INTO matches (match_id,platform,payload_json,updated_at) VALUES (?,?,?,?) ON CONFLICT(match_id) DO UPDATE SET payload_json=excluded.payload_json,updated_at=excluded.updated_at').bind(id, p, JSON.stringify(result), now).run();
  return result;
}
async function history(client, db, p, uid, start, queue, now) {
  const key = `${p}:${uid}`; await findPlayer(db, key);
  const path = `/lol/match/v5/matches/by-puuid/${enc(uid)}/ids?start=${start}&count=10${queue ? `&queue=${queue}` : ''}`;
  const ids = await client.get(PLATFORMS[p].routing, path, 120);
  const games = [], failures = [];
  // Two upstream calls at a time; client budgets bound total calls across requests.
  for (let i = 0; i < ids.length; i += 2) { const results = await Promise.allSettled(ids.slice(i, i + 2).map(id => match(client, db, p, id, now))); for (let j = 0; j < results.length; j++) { const r = results[j]; if (r.status === 'fulfilled') games.push(r.value); else failures.push({ id: ids[i + j], code: r.reason?.code || 'MATCH_UNAVAILABLE', retryAfter: r.reason?.retryAfter || 0 }); } }
  const statements = [];
  for (const m of games) { const x = m.participants.find(x => x.puuid === uid); if (!x) continue; statements.push(db.prepare('INSERT OR IGNORE INTO player_matches (player_key,match_id,champion_id,queue,started_at,duration,win,kills,deaths,assists,role) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(key, m.id, x.championId, m.queue, m.startedAt, m.duration, x.win ? 1 : 0, x.kills, x.deaths, x.assists, x.role)); }
  if (statements.length) await db.batch(statements);
  return { games, start, nextStart: start + ids.length, hasMore: ids.length === 10, failures, queue: queue || null, source: 'riot', scope: 'Các trận đã tải; không phải toàn bộ mùa giải.' };
}
async function rankings(db, championId, p, metric, page, now) {
  // No candidate pre-limit: all indexed players participate before sorting and pagination.
  const clause = p === 'all' ? '' : ' AND p.platform=?';
  const q = db.prepare(`SELECT p.player_key,p.platform,p.puuid,p.game_name,p.tag_line,p.profile_json,p.rank_json,p.updated_at,m.points,m.level,m.last_play_time FROM masteries m JOIN players p ON p.player_key=m.player_key WHERE m.champion_id=?${clause}`);
  const candidates = (await (p === 'all' ? q.bind(championId) : q.bind(championId, p)).all()).results;
  const q2 = db.prepare(`SELECT pm.* FROM player_matches pm JOIN players p ON p.player_key=pm.player_key WHERE pm.champion_id=? AND pm.queue=420 AND pm.started_at>=?${clause}`);
  const rows = (await (p === 'all' ? q2.bind(championId, now - 90 * DAY) : q2.bind(championId, now - 90 * DAY, p)).all()).results;
  const grouped = new Map(); for (const row of rows) { if (!grouped.has(row.player_key)) grouped.set(row.player_key, []); grouped.get(row.player_key).push(row); }
  const all = candidates.map(c => { const s = aggregateMatches(grouped.get(c.player_key) || [], now); return { playerKey: c.player_key, platform: c.platform, puuid: c.puuid, gameName: c.game_name, tagLine: c.tag_line, profile: JSON.parse(c.profile_json), rank: JSON.parse(c.rank_json), points: c.points, masteryLevel: c.level, lastMasteryPlayed: c.last_play_time, updatedAt: c.updated_at, stats: s, ranking: championScore(s, now) }; });
  const eligible = all.filter(x => metric === 'mastery' || x.ranking.eligible).sort((a, b) => compareLeaderboard(a, b, metric));
  return { rows: eligible.slice(page * 25, (page + 1) * 25).map((x, i) => ({ ...x, position: page * 25 + i + 1 })), total: eligible.length, candidates: all.length, page, hasMore: eligible.length > (page + 1) * 25, championId, platform: p, metric, formula: FORMULA_VERSION, computedAt: now, scope: 'indexed_players', description: 'Chỉ gồm người chơi đã tra cứu và trận đấu đã tải trên Rift; không phải thứ hạng toàn máy chủ hoặc toàn thế giới.' };
}
export async function handleApi(request, env, { fetcher = fetch, now = () => Date.now() } = {}) {
  try {
    const url = new URL(request.url), path = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
    if (request.method !== 'GET') throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Phương thức không được hỗ trợ.');
    if (path === 'status') return json({ configured: Boolean(env.RIOT_API_KEY), storage: Boolean(env.DB), platforms: PLATFORMS, formula: FORMULA_VERSION });
    if (!env.DB) throw new ApiError(503, 'DATABASE_NOT_CONFIGURED', 'Cơ sở dữ liệu chưa sẵn sàng.');
    if (!['player', 'history', 'match', 'timeline', 'ladder', 'tiers', 'meta', 'champion-board', 'rankings'].includes(path)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy API.');
    const user = request.headers.get('oai-authenticated-user-id') || request.headers.get('cf-connecting-ip') || 'local';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user));
    const userKey = Array.from(new Uint8Array(digest)).map(n => n.toString(16).padStart(2, '0')).join('');
    await takeBudget(env.DB, `client:${userKey}`, 40, 60, now());
    const client = new RiotClient(env, fetcher, now), q = url.searchParams;
    if (path === 'champion-board') return json(await championBoard(env.DB,fetcher,q.get('champion')||'',q.get('region')||'all',now()));
    if (path === 'meta') return json(await latestMeta(env.DB,fetcher,now()));
    if (path === 'tiers') return json({patches:await tierStats(env.DB)});
    if (path === 'rankings') {
      const champion = number(q.get('champion'), 1, 100000, 0); if (!champion) throw new ApiError(400, 'CHAMPION_REQUIRED', 'Hãy chọn một tướng.');
      const p = q.get('region') === 'all' ? 'all' : platform(q.get('region')); const metric = q.get('metric') || 'performance';
      if (!['performance', 'mastery'].includes(metric)) throw new ApiError(400, 'INVALID_METRIC', 'Kiểu bảng xếp hạng không hợp lệ.');
      return json(await rankings(env.DB, champion, p, metric, number(q.get('page'), 0, 10000, 0), now()));
    }
    const p = platform(q.get('region'));
    if (path === 'ladder') return json(await ladder(client,p,q.get('queue')||'RANKED_SOLO_5x5',number(q.get('page'),0,100,0)));
    if (path === 'player') return json(await profile(client, env.DB, p, riotId(q.get('riotId')), now()));
    if (path === 'timeline') {
      const id = q.get('id');
      validateMatchId(p, id);
      const events = await client.get(PLATFORMS[p].routing, `/lol/match/v5/matches/${enc(id)}/timeline`, 86400, timelineEvents);
      return json({ events });
    }
    if (path === 'match') return json({ match: await match(client, env.DB, p, q.get('id'), now()), source: 'riot' });
    if (path === 'history') {
      const queue = number(q.get('queue'), 0, 3000, 0); if (queue && ![420, 440, 450, 400, 430, 1700].includes(queue)) throw new ApiError(400, 'INVALID_QUEUE', 'Hàng chờ không được hỗ trợ.');
      return json(await history(client, env.DB, p, puuid(q.get('puuid')), number(q.get('start'), 0, 1000, 0), queue, now()));
    }
  } catch (error) { const known = error instanceof ApiError; return json({ error: { code: known ? error.code : 'INTERNAL_ERROR', message: known ? error.message : 'Không thể xử lý dữ liệu. Vui lòng thử lại.', retryAfter: error.retryAfter || 0 } }, known ? error.status : 500, error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {}); }
}
