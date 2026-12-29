export const PLATFORMS = {
  vn2: { name: 'Việt Nam', routing: 'sea' }, kr: { name: 'Hàn Quốc', routing: 'asia' }, jp1: { name: 'Nhật Bản', routing: 'asia' },
  euw1: { name: 'Tây Âu', routing: 'europe' }, eun1: { name: 'Đông Âu', routing: 'europe' }, tr1: { name: 'Thổ Nhĩ Kỳ', routing: 'europe' }, ru: { name: 'Nga', routing: 'europe' },
  na1: { name: 'Bắc Mỹ', routing: 'americas' }, br1: { name: 'Brazil', routing: 'americas' }, la1: { name: 'Mỹ Latin Bắc', routing: 'americas' }, la2: { name: 'Mỹ Latin Nam', routing: 'americas' },
  oc1: { name: 'Châu Đại Dương', routing: 'sea' }, sg2: { name: 'Singapore', routing: 'sea' }, tw2: { name: 'Đài Loan', routing: 'sea' },
  ph2: { name: 'Philippines', routing: 'sea' }, th2: { name: 'Thái Lan', routing: 'sea' }, me1: { name: 'Trung Đông', routing: 'europe' },
};
export class ApiError extends Error { constructor(status, code, message, retryAfter = 0) { super(message); Object.assign(this, { status, code, retryAfter }); } }
export function platform(value) { const p = String(value || 'vn2').toLowerCase(); if (!PLATFORMS[p]) throw new ApiError(400, 'INVALID_REGION', 'Máy chủ không được hỗ trợ.'); return p; }
export function riotId(value) { const input = String(value || '').trim().normalize('NFC'); const at = input.lastIndexOf('#'); const name = input.slice(0, at).trim(), tag = input.slice(at + 1).trim(); if (at <= 0 || !name || !tag || name.length > 64 || tag.length > 16 || /[\x00-\x1f/#?]/.test(name + tag)) throw new ApiError(400, 'INVALID_RIOT_ID', 'Nhập Riot ID đầy đủ theo dạng Tên người chơi#TAG.'); return { name, tag }; }
export function puuid(value) { if (!/^[A-Za-z0-9_-]{20,160}$/.test(value || '')) throw new ApiError(400, 'INVALID_PUUID', 'Mã người chơi không hợp lệ.'); return value; }
export async function takeBudget(db, key, limit, seconds, now = Date.now()) {
  const end = Math.floor(now / (seconds * 1000)) * seconds * 1000 + seconds * 1000;
  const row = await db.prepare('INSERT INTO rate_buckets (bucket,count,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END, expires_at=? RETURNING count').bind(key, end, now, end).first();
  if (row.count > limit) throw new ApiError(429, 'RATE_LIMIT', 'Đang có nhiều yêu cầu. Vui lòng thử lại sau.', Math.max(1, Math.ceil((end - now) / 1000)));
}
export class RiotClient {
  constructor(env, fetcher = fetch, now = () => Date.now()) { this.env = env; this.db = env.DB; this.fetcher = fetcher; this.now = now; }
  async get(host, path, ttl = 300, transform = data => data) {
    if (!this.env.RIOT_API_KEY) throw new ApiError(503, 'RIOT_NOT_CONFIGURED', 'Chưa cấu hình RIOT_API_KEY trên máy chủ.');
    if (![...Object.keys(PLATFORMS), 'americas', 'europe', 'asia', 'sea'].includes(host) || !path.startsWith('/')) throw new ApiError(400, 'INVALID_ROUTE', 'Đường dẫn Riot không hợp lệ.');
    const key = `riot:${host}:${path}`, now = this.now();
    const cached = await this.db.prepare('SELECT payload_json FROM api_cache WHERE cache_key=? AND expires_at>?').bind(key, now).first();
    if (cached) return JSON.parse(cached.payload_json);
    const cooldown = await this.db.prepare('SELECT expires_at FROM rate_buckets WHERE bucket=? AND expires_at>?').bind('riot:cooldown', now).first();
    if (cooldown) throw new ApiError(429, 'RIOT_RATE_LIMIT', 'Riot đang giới hạn truy cập. Vui lòng thử lại sau.', Math.ceil((cooldown.expires_at - now) / 1000));
    await takeBudget(this.db, 'riot:second', 15, 1, now); await takeBudget(this.db, 'riot:two-minutes', 90, 120, now);
    let response;
    try { response = await this.fetcher(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': this.env.RIOT_API_KEY }, signal: AbortSignal.timeout(15000), redirect: 'manual' }); } catch { throw new ApiError(502, 'RIOT_UNAVAILABLE', 'Không kết nối được Riot. Vui lòng thử lại.'); }
    if (response.status >= 300 && response.status < 400) throw new ApiError(502, 'RIOT_UNAVAILABLE', 'Phản hồi chuyển hướng không hợp lệ từ Riot.');
    if (!response.ok) {
      if (response.status === 429) { const retry = Math.min(3600, Math.max(1, Number(response.headers.get('Retry-After')) || 120)); await this.db.prepare('INSERT INTO rate_buckets (bucket,count,expires_at) VALUES (?,0,?) ON CONFLICT(bucket) DO UPDATE SET expires_at=MAX(expires_at,excluded.expires_at)').bind('riot:cooldown', now + retry * 1000).run(); throw new ApiError(429, 'RIOT_RATE_LIMIT', 'Riot đang giới hạn truy cập.', retry); }
      if (response.status === 404) throw new ApiError(404, 'RIOT_NOT_FOUND', 'Không tìm thấy dữ liệu trên máy chủ đã chọn.');
      if (response.status === 401 || response.status === 403) throw new ApiError(503, 'RIOT_KEY_INVALID', 'Riot API key chưa hợp lệ, hết hạn hoặc thiếu quyền.');
      throw new ApiError(502, 'RIOT_UPSTREAM_ERROR', 'Riot tạm thời không trả được dữ liệu.');
    }
    const payload = transform(await response.json());
    await this.db.prepare('INSERT INTO api_cache (cache_key,payload_json,expires_at) VALUES (?,?,?) ON CONFLICT(cache_key) DO UPDATE SET payload_json=excluded.payload_json,expires_at=excluded.expires_at').bind(key, JSON.stringify(payload), now + ttl * 1000).run();
    return payload;
  }
}
