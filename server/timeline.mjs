import { ApiError } from './riot.mjs';

export function timelineEvents(raw) {
  const frames = raw?.info?.frames;
  if (!Array.isArray(frames) || !frames.length)
    throw new ApiError(502, 'NO_TIMELINE', 'Riot chưa cung cấp diễn biến trận này.');
  const events = [];
  for (const frame of frames) for (const event of frame.events || []) {
    const {type, monsterType, timestamp, position, killerId, victimId, assistingParticipantIds} = event;
    const kind = type === 'CHAMPION_KILL' ? 'kill'
      : type === 'ELITE_MONSTER_KILL' && monsterType === 'DRAGON' ? 'dragon'
      : type === 'ELITE_MONSTER_KILL' && monsterType === 'BARON_NASHOR' ? 'baron' : null;
    if (!kind || !Number.isFinite(timestamp)) continue;
    events.push({
      kind, time: Math.floor(timestamp / 1000), killer: killerId || 0, victim: victimId,
      assists: assistingParticipantIds || [], team: event.killerTeamId,
      x: position?.x, y: position?.y, subtype: event.monsterSubType
    });
  }
  return events.sort((a,b) => a.time - b.time);
}
