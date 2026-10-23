export const FORMULA_VERSION = 'rift-champion-v1';
export const DAY = 86400000;
export function wilsonLower(wins, games, z = 1.96) {
  if (!Number.isFinite(games) || games <= 0) return 0;
  const n = games, p = Math.max(0, Math.min(wins, n)) / n, z2 = z*z;
  return Math.max(0, (p + z2/(2*n) - z*Math.sqrt((p*(1-p)+z2/(4*n))/n))/(1+z2/n));
}
export function windowScore(s) {
  const games = Math.max(0,Number(s.games)||0);
  if (!games) return 0;
  const w = wilsonLower(Number(s.wins)||0,games);
  const kda = ((Number(s.kills)||0)+(Number(s.assists)||0))/Math.max(1,Number(s.deaths)||0);
  const k = Math.min(5,kda)/5;
  const volume = Math.min(1,Math.log1p(games)/Math.log(201));
  return 1000*(.60*w+.25*k+.15*volume);
}
export function championScore(s, now=Date.now()) {
  const recent = s.recent || {};
  const n = Number(s.games)||0, r = Number(recent.games)||0;
  const lastPlayed = Number(s.lastPlayed)||0;
  if (n<20) return {eligible:false,reason:'Cần ít nhất 20 trận Đơn/Đôi đã thu thập trong 90 ngày.',score:0};
  if (r<1 || lastPlayed < now-30*DAY) return {eligible:false,reason:'Cần ít nhất một trận với tướng này trong 30 ngày.',score:0};
  const reliability = Math.min(1,n/80);
  const recentPenalty = 2**(-Math.max(0,5-r));
  const activity = 2**(-Math.max(0,now-lastPlayed)/(30*DAY));
  const base90 = windowScore(s), base30 = windowScore(recent);
  const score = (.75*base90+.25*base30)*reliability*recentPenalty*activity;
  return {eligible:true,score:Number(score.toFixed(3)),base90,base30,reliability,recentPenalty,activity,version:FORMULA_VERSION};
}
export function aggregateMatches(rows,now=Date.now()) {
  const out={games:0,wins:0,kills:0,deaths:0,assists:0,lastPlayed:0,recent:{games:0,wins:0,kills:0,deaths:0,assists:0}};
  for(const row of rows){
    const time=Number(row.started_at ?? row.startedAt);
    if(Number(row.queue)!==420 || time<now-90*DAY || time>now || Number(row.duration)<300)continue;
    for(const s of time>=now-30*DAY?[out,out.recent]:[out]){s.games++;s.wins+=Number(row.win)?1:0;for(const k of ['kills','deaths','assists'])s[k]+=Number(row[k])||0;}
    out.lastPlayed=Math.max(out.lastPlayed,time);
  }
  return out;
}
export function compareLeaderboard(a,b,metric='performance') {
  const primary=metric==='mastery'?b.points-a.points:b.ranking.score-a.ranking.score;
  return primary || b.points-a.points || b.stats.games-a.stats.games || b.stats.lastPlayed-a.stats.lastPlayed || a.playerKey.localeCompare(b.playerKey,'en');
}
