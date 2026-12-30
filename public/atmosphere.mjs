import { mountRiftBackground, moodForHash } from './rift-bg.mjs';
import { createRiftAudio, DEFAULT_VOLUME, OFFICIAL_ANTHEMS } from './rift-audio.mjs';
import { t, onLangChange } from './i18n.mjs';

const read = (k, fallback) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
};
const write = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};

function ensureStage() {
  let host = document.getElementById('rift-bg');
  if (!host) {
    host = document.createElement('div');
    host.id = 'rift-bg';
    host.setAttribute('aria-hidden', 'true');
    document.body.prepend(host);
  }
  return host;
}

const fxEnabledDefault = read('rift-fx-enabled', true);
const sfxDefault = read('rift-sfx-enabled', true);
const savedVol = read('rift-audio-vol', null);
const volDefault = savedVol !== null && Number.isFinite(Number(savedVol)) ? Math.min(1, Math.max(0, Number(savedVol))) : DEFAULT_VOLUME;
const trackDefault = Math.max(0, Number(read('rift-yt-track', 0)) || 0) % OFFICIAL_ANTHEMS.length;
const autoplayWanted = read('rift-audio-muted', false) !== true;

const host = ensureStage();
const bg = mountRiftBackground(host, { initialMood: moodForHash() });
bg.setEnabled(Boolean(fxEnabledDefault));
bg.setMood(moodForHash());

// Keep Web Audio strictly for crisp Hextech UI SFX so it never clashes with the official YouTube tracks.
const sfxEngine = createRiftAudio({ volume: volDefault, bgm: false, sfx: Boolean(sfxDefault) });

function syncBodyMood() {
  const mood = moodForHash();
  document.body.dataset.riftMood = mood;
  bg.setMood(mood);
}
syncBodyMood();
window.addEventListener('hashchange', syncBodyMood);

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Official YouTube IFrame Player API loader (shared singleton promise)
let ytReadyPromise = null;
function loadYouTubeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytReadyPromise) {
    ytReadyPromise = new Promise(resolve => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(window.YT);
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        document.head.append(s);
      }
    });
  }
  return ytReadyPromise;
}

// Mount persistent mini floating YouTube dock in bottom-right corner (keeps iframe visible per YouTube policy)
const dock = document.createElement('aside');
dock.className = 'rift-yt-dock is-compact';
dock.id = 'rift-yt-dock';
dock.setAttribute('aria-label', t('atmos.dockAria'));
dock.innerHTML = `
  <div class="rift-yt-head">
    <div class="rift-yt-meta">
      <strong id="rift-yt-now">${esc(OFFICIAL_ANTHEMS[trackDefault].title)}</strong>
      <small id="rift-yt-sub">${esc(OFFICIAL_ANTHEMS[trackDefault].subtitle)}</small>
    </div>
    <div class="rift-yt-actions">
      <button type="button" id="rift-yt-prev" aria-label="${esc(t('atmos.prev'))}" title="${esc(t('atmos.prev'))}">‹</button>
      <button type="button" id="rift-yt-play" aria-label="${esc(t('atmos.playPause'))}" title="${esc(t('atmos.playPause'))}">▶</button>
      <button type="button" id="rift-yt-next" aria-label="${esc(t('atmos.next'))}" title="${esc(t('atmos.next'))}">›</button>
      <button type="button" id="rift-yt-size" aria-label="${esc(t('atmos.toggleSize'))}" title="${esc(t('atmos.toggleSize'))}">▾</button>
    </div>
  </div>
  <div class="rift-yt-frame-wrap">
    <div id="rift-yt-player"></div>
  </div>
`;
document.body.append(dock);

let ytPlayer = null;
let ytReady = false;
let isPlaying = false;
let currentIdx = trackDefault;
let userVolume = Math.round(volDefault * 100);
let wantedPlay = autoplayWanted;
let errorStreak = 0;

const topbar = document.querySelector('.topbar');
let syncUI = () => {};

function playTrack(idx) {
  currentIdx = ((idx % OFFICIAL_ANTHEMS.length) + OFFICIAL_ANTHEMS.length) % OFFICIAL_ANTHEMS.length;
  write('rift-yt-track', currentIdx);
  wantedPlay = true;
  write('rift-audio-muted', false);
  const track = OFFICIAL_ANTHEMS[currentIdx];
  if (ytReady && ytPlayer) {
    ytPlayer.setVolume(userVolume);
    ytPlayer.loadVideoById({ videoId: track.id, startSeconds: 0 });
    ytPlayer.playVideo();
  }
  syncUI();
}

function togglePlay() {
  if (!ytReady || !ytPlayer) {
    wantedPlay = !wantedPlay;
    write('rift-audio-muted', !wantedPlay);
    syncUI();
    return;
  }
  if (isPlaying) {
    wantedPlay = false;
    write('rift-audio-muted', true);
    ytPlayer.pauseVideo();
    sfxEngine.stop();
  } else {
    wantedPlay = true;
    write('rift-audio-muted', false);
    ytPlayer.unMute?.();
    ytPlayer.setVolume(userVolume);
    ytPlayer.playVideo();
    sfxEngine.start().catch(() => {});
  }
  syncUI();
}

function setVolumePct(pct) {
  userVolume = Math.min(100, Math.max(0, Math.round(Number(pct) || 0)));
  write('rift-audio-vol', userVolume / 100);
  sfxEngine.setVolume(userVolume / 100);
  if (ytReady && ytPlayer) {
    ytPlayer.setVolume(userVolume);
    if (userVolume > 0 && ytPlayer.isMuted?.()) ytPlayer.unMute();
  }
}

if (topbar) {
  const wrap = document.createElement('div');
  wrap.className = 'rift-atmos-wrap';
  wrap.innerHTML = `
    <button type="button" class="rift-atmos-toggle" id="rift-sound-toggle" aria-label="${esc(t('atmos.turnOnAria'))}" aria-pressed="false" title="${esc(t('atmos.soundTitle'))}">
      <span class="rift-eq" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="rift-atmos-label">${esc(t('atmos.soundOff'))}</span>
    </button>
    <button type="button" class="rift-atmos-more" id="rift-atmos-more" aria-label="${esc(t('atmos.moreAria'))}" aria-expanded="false" aria-controls="rift-atmos-panel" title="${esc(t('atmos.moreTitle'))}">⚙</button>
    <div class="rift-atmos-panel" id="rift-atmos-panel" hidden>
      <div class="rift-atmos-title" data-i18n="atmos.panelTitle">${esc(t('atmos.panelTitle'))}</div>
      <div class="rift-playlist" id="rift-playlist"></div>
      <label class="rift-atmos-vol">
        <span><em class="nav-text" data-i18n="atmos.volume">${esc(t('atmos.volume'))}</em> <b id="rift-vol-val">${userVolume}%</b></span>
        <input type="range" id="rift-opt-vol" min="0" max="100" value="${userVolume}">
      </label>
      <label class="rift-atmos-row">
        <span data-i18n="atmos.optFx">${esc(t('atmos.optFx'))}</span>
        <input type="checkbox" id="rift-opt-fx"${fxEnabledDefault ? ' checked' : ''}>
      </label>
      <label class="rift-atmos-row">
        <span data-i18n="atmos.optSfx">${esc(t('atmos.optSfx'))}</span>
        <input type="checkbox" id="rift-opt-sfx"${sfxDefault ? ' checked' : ''}>
      </label>
      <label class="rift-atmos-row">
        <span data-i18n="atmos.optDock">${esc(t('atmos.optDock'))}</span>
        <input type="checkbox" id="rift-opt-dock" checked>
      </label>
      <small class="rift-atmos-note" data-i18n="atmos.note">${esc(t('atmos.note'))}</small>
    </div>
  `;
  const searchBtn = document.getElementById('open-search');
  const langWrap = document.getElementById('rift-lang-wrap');
  topbar.insertBefore(wrap, langWrap || searchBtn || null);

  const soundBtn = wrap.querySelector('#rift-sound-toggle');
  const labelEl = wrap.querySelector('.rift-atmos-label');
  const moreBtn = wrap.querySelector('#rift-atmos-more');
  const panel = wrap.querySelector('#rift-atmos-panel');
  const listEl = wrap.querySelector('#rift-playlist');
  const fxOpt = wrap.querySelector('#rift-opt-fx');
  const sfxOpt = wrap.querySelector('#rift-opt-sfx');
  const dockOpt = wrap.querySelector('#rift-opt-dock');
  const volOpt = wrap.querySelector('#rift-opt-vol');
  const volVal = wrap.querySelector('#rift-vol-val');

  const nowEl = dock.querySelector('#rift-yt-now');
  const subEl = dock.querySelector('#rift-yt-sub');
  const dockPlayBtn = dock.querySelector('#rift-yt-play');

  syncUI = () => {
    const cur = OFFICIAL_ANTHEMS[currentIdx];
    soundBtn.setAttribute('aria-pressed', String(isPlaying));
    soundBtn.classList.toggle('is-on', isPlaying);
    labelEl.textContent = isPlaying ? t('atmos.soundOn') : t('atmos.soundOff');
    soundBtn.setAttribute('aria-label', isPlaying ? t('atmos.turnOffAria') : t('atmos.turnOnAria'));
    soundBtn.setAttribute('title', t('atmos.soundTitle'));
    moreBtn.setAttribute('aria-label', t('atmos.moreAria'));
    moreBtn.setAttribute('title', t('atmos.moreTitle'));
    dock.setAttribute('aria-label', t('atmos.dockAria'));
    dock.querySelector('#rift-yt-prev').title = t('atmos.prev');
    dock.querySelector('#rift-yt-prev').setAttribute('aria-label', t('atmos.prev'));
    dock.querySelector('#rift-yt-play').title = t('atmos.playPause');
    dock.querySelector('#rift-yt-play').setAttribute('aria-label', t('atmos.playPause'));
    dock.querySelector('#rift-yt-next').title = t('atmos.next');
    dock.querySelector('#rift-yt-next').setAttribute('aria-label', t('atmos.next'));
    dock.querySelector('#rift-yt-size').title = t('atmos.toggleSize');
    dock.querySelector('#rift-yt-size').setAttribute('aria-label', t('atmos.toggleSize'));
    nowEl.textContent = cur.title;
    subEl.textContent = cur.subtitle;
    dockPlayBtn.textContent = isPlaying ? '❚❚' : '▶';
    dock.classList.toggle('is-playing', isPlaying);
    listEl.innerHTML = OFFICIAL_ANTHEMS.map((tItem, i) => `
      <button type="button" class="rift-track-item${i === currentIdx ? ' is-current' : ''}" data-yt-idx="${i}">
        <span>${i === currentIdx && isPlaying ? '♪ ' : ''}${esc(tItem.title)}</span>
        <small>${esc(tItem.subtitle.split(' · ')[0])}</small>
      </button>`).join('');
    listEl.querySelectorAll('[data-yt-idx]').forEach(btn => {
      btn.onclick = () => playTrack(Number(btn.dataset.ytIdx));
    });
  };
  syncUI();
  onLangChange(syncUI);

  soundBtn.addEventListener('click', togglePlay);
  dock.querySelector('#rift-yt-play').addEventListener('click', togglePlay);
  dock.querySelector('#rift-yt-prev').addEventListener('click', () => playTrack(currentIdx - 1));
  dock.querySelector('#rift-yt-next').addEventListener('click', () => playTrack(currentIdx + 1));
  dock.querySelector('#rift-yt-size').addEventListener('click', e => {
    const collapsed = dock.classList.toggle('is-collapsed');
    e.currentTarget.textContent = collapsed ? '▴' : '▾';
  });

  moreBtn.addEventListener('click', () => {
    const open = panel.hidden;
    panel.hidden = !open;
    moreBtn.setAttribute('aria-expanded', String(open));
    if (isPlaying) sfxEngine.sfxSelect();
  });
  fxOpt.addEventListener('change', () => {
    write('rift-fx-enabled', fxOpt.checked);
    bg.setEnabled(fxOpt.checked);
  });
  sfxOpt.addEventListener('change', () => {
    write('rift-sfx-enabled', sfxOpt.checked);
    sfxEngine.setSfx(sfxOpt.checked);
    if (sfxOpt.checked && isPlaying) sfxEngine.sfxSelect();
  });
  dockOpt.addEventListener('change', () => {
    dock.classList.toggle('is-hidden', !dockOpt.checked);
  });
  volOpt.addEventListener('input', () => {
    volVal.textContent = `${volOpt.value}%`;
    setVolumePct(volOpt.value);
  });

  document.addEventListener('click', e => {
    if (!panel.hidden && !wrap.contains(e.target)) {
      panel.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
    }
  });
  window.addEventListener('hashchange', () => {
    if (!panel.hidden) {
      panel.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

// Initialize official YouTube IFrame Player at 35% volume with autoplay attempt & first-gesture unlock.
loadYouTubeAPI().then(YT => {
  ytPlayer = new YT.Player('rift-yt-player', {
    width: '264',
    height: '149',
    videoId: OFFICIAL_ANTHEMS[currentIdx].id,
    playerVars: {
      autoplay: autoplayWanted ? 1 : 0,
      controls: 1,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
      origin: location.origin
    },
    events: {
      onReady: event => {
        ytReady = true;
        event.target.setVolume(userVolume);
        if (wantedPlay) {
          event.target.playVideo();
        }
      },
      onStateChange: event => {
        const S = YT.PlayerState;
        if (event.data === S.PLAYING) {
          isPlaying = true;
          errorStreak = 0;
          event.target.setVolume(userVolume);
          sfxEngine.start().catch(() => {});
        } else if (event.data === S.PAUSED) {
          isPlaying = false;
        } else if (event.data === S.ENDED) {
          isPlaying = false;
          playTrack(currentIdx + 1);
          return;
        }
        syncUI();
      },
      onError: () => {
        errorStreak++;
        if (wantedPlay && errorStreak < OFFICIAL_ANTHEMS.length) playTrack(currentIdx + 1);
      }
    }
  });
}).catch(() => {});

// Unlock unmuted playback on the first user click/keypress if the browser blocked autoplay.
if (autoplayWanted) {
  const unlock = () => {
    if (!wantedPlay || isPlaying) {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      return;
    }
    if (ytReady && ytPlayer) {
      ytPlayer.unMute?.();
      ytPlayer.setVolume(userVolume);
      ytPlayer.playVideo();
      sfxEngine.start().catch(() => {});
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    }
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

// Subtle Hextech UI SFX while music is active
document.addEventListener('pointerover', e => {
  if (!isPlaying) return;
  if (e.target.closest('nav a, .t1-cabinet button, .t1-years button, .role-tabs button, .champion-card')) {
    sfxEngine.sfxHover();
  }
}, { passive: true });

document.addEventListener('click', e => {
  if (!isPlaying) return;
  if (e.target.closest('[data-cup], .t1-years button')) {
    sfxEngine.sfxTrophy();
  } else if (e.target.closest('nav a, .t1-links a')) {
    sfxEngine.sfxNav();
  } else if (e.target.closest('.champion-card, .t1-detail-btn, .top-search, [data-role], [data-view]')) {
    sfxEngine.sfxSelect();
  }
});
