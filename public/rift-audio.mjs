// Royalty-free procedural Web Audio anthem jukebox & Hextech UI SFX inspired by League of Legends.
// No copyrighted recordings are bundled. Users may also load their own local audio files into the playlist.

export const DEFAULT_VOLUME = 0.35;

// Verified official League of Legends YouTube channel video IDs (checked via YouTube oEmbed).
export const OFFICIAL_ANTHEMS = [
  { id: 'r6zIGXun57U', title: 'Legends Never Die', subtitle: 'Worlds 2017 · Against The Current' },
  { id: 'fB8TyLTD7EE', title: 'RISE', subtitle: 'Worlds 2018 · The Glitch Mob, Mako, The Word Alive' },
  { id: 'C3GouGa0noM', title: 'GODS', subtitle: 'Worlds 2023 · NewJeans' },
  { id: 'fmI_Ndrxy14', title: 'Warriors', subtitle: 'Worlds 2014 · Imagine Dragons' },
  { id: '5FrhtahQiRc', title: 'Heavy Is The Crown', subtitle: 'Worlds 2024 · Linkin Park' }
];

export const ANTHEM_TRACKS = [
  {
    id: 'legends',
    title: 'Huyền Thoại Bất Tử',
    subtitle: 'Phong cách Legends Never Die · Ambient Epic',
    bpm: 72,
    chords: [
      [220.00, 261.63, 329.63, 392.00], // Am7
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [196.00, 246.94, 293.66, 392.00], // G
      [164.81, 196.00, 246.94, 329.63], // Em
    ],
    lead: [440, 523.25, 659.25, 587.33, 523.25, 440, 392, 440],
    wave: 'triangle'
  },
  {
    id: 'rise',
    title: 'Vươn Tới Đỉnh Cao',
    subtitle: 'Phong cách RISE · Anthem Pulse',
    bpm: 108,
    chords: [
      [164.81, 246.94, 329.63, 392.00], // Em
      [130.81, 196.00, 261.63, 329.63], // C
      [196.00, 246.94, 293.66, 392.00], // G
      [146.83, 220.00, 293.66, 369.99], // D
    ],
    lead: [329.63, 392, 493.88, 659.25, 587.33, 493.88, 392, 440],
    wave: 'sawtooth'
  },
  {
    id: 'gods',
    title: 'Thần Thoại Đấu Trường',
    subtitle: 'Phong cách GODS · Heavy Heroic',
    bpm: 96,
    chords: [
      [146.83, 220.00, 293.66, 349.23], // Dm
      [116.54, 174.61, 233.08, 293.66], // Bb
      [130.81, 196.00, 261.63, 329.63], // C
      [110.00, 164.81, 220.00, 261.63], // Am
    ],
    lead: [293.66, 440, 523.25, 587.33, 440, 349.23, 392, 293.66],
    wave: 'sawtooth'
  },
  {
    id: 'warriors',
    title: 'Chiến Binh Rừng Rậm',
    subtitle: 'Phong cách Warriors · Driving Pulse',
    bpm: 88,
    chords: [
      [174.61, 261.63, 349.23, 415.30], // Fm
      [138.59, 207.65, 277.18, 349.23], // Db
      [155.56, 233.08, 311.13, 392.00], // Eb
      [130.81, 196.00, 261.63, 311.13], // Cm
    ],
    lead: [349.23, 415.30, 523.25, 622.25, 523.25, 415.30, 392, 349.23],
    wave: 'triangle'
  },
  {
    id: 'rift',
    title: 'Khúc Ca Summoner’s Rift',
    subtitle: 'Hextech Sanctuary · Ambient Chill',
    bpm: 64,
    chords: [
      [146.83, 220.00, 261.63, 329.63], // Dm9
      [130.81, 196.00, 246.94, 293.66], // Cmaj9
      [116.54, 174.61, 220.00, 261.63], // Bbmaj7
      [110.00, 164.81, 220.00, 261.63], // Am7
    ],
    lead: [587.33, 659.25, 698.46, 880.00, 1046.50, 880.00, 659.25, 587.33],
    wave: 'sine'
  }
];

function createImpulseBuffer(ctx, duration = 2.4, decay = 2.8) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

function createNoiseBuffer(ctx, seconds = 4) {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.025 * white) / 1.025;
    out[i] = last * 3.0;
  }
  return buffer;
}

export function createRiftAudio({ volume = DEFAULT_VOLUME, bgm = true, sfx = true, trackIndex = 0 } = {}) {
  let ctx = null;
  let master = null;
  let bgmGain = null;
  let sfxGain = null;
  let reverb = null;
  let stepTimer = null;
  let windNode = null;
  let beatStep = 0;
  let active = false;
  let lastHoverAt = 0;
  let currentIndex = Math.max(0, Number(trackIndex) || 0);
  const userTracks = [];
  let mediaEl = null;
  let mediaUrl = '';
  const listeners = new Set();

  const prefs = {
    volume: Number.isFinite(Number(volume)) ? Math.min(1, Math.max(0, Number(volume))) : DEFAULT_VOLUME,
    bgm: Boolean(bgm),
    sfx: Boolean(sfx)
  };

  const getAllTracks = () => [...ANTHEM_TRACKS, ...userTracks];
  const currentTrack = () => {
    const list = getAllTracks();
    return list[currentIndex % list.length] || ANTHEM_TRACKS[0];
  };
  const notify = () => listeners.forEach(fn => fn({ active, track: currentTrack(), index: currentIndex, tracks: getAllTracks() }));

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = prefs.volume;
    master.connect(ctx.destination);

    reverb = ctx.createConvolver();
    reverb.buffer = createImpulseBuffer(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.36;
    reverb.connect(wet);
    wet.connect(master);

    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0;
    bgmGain.connect(master);
    bgmGain.connect(reverb);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = prefs.sfx ? 0.65 : 0;
    sfxGain.connect(master);
    sfxGain.connect(reverb);
    return ctx;
  }

  function startWind() {
    if (!ctx || windNode) return;
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 4);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.65;
    const gain = ctx.createGain();
    gain.gain.value = 0.025;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bgmGain);
    src.start();
    windNode = src;
  }

  function stopMedia() {
    if (mediaEl) { mediaEl.pause(); mediaEl.src = ''; }
    if (mediaUrl) { URL.revokeObjectURL(mediaUrl); mediaUrl = ''; }
  }

  function stopSynthLoop() {
    if (stepTimer) { clearInterval(stepTimer); stepTimer = null; }
  }

  function playSynthStep() {
    if (!ctx || !active || !prefs.bgm) return;
    const track = currentTrack();
    if (track.isLocal) return;
    const now = ctx.currentTime;
    const beatDur = 60 / track.bpm;
    const chord = track.chords[Math.floor(beatStep / 4) % track.chords.length];

    // Pad + sub hit on downbeat of every 4-beat bar
    if (beatStep % 4 === 0) {
      const barDur = beatDur * 4;
      for (let i = 0; i < chord.length; i++) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : (track.wave === 'sawtooth' ? 'sawtooth' : 'sine');
        osc.frequency.setValueAtTime(i === 0 ? chord[i] * 0.5 : chord[i], now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(i === 0 ? 220 : 640, now);
        filter.frequency.linearRampToValueAtTime(i === 0 ? 320 : 1080, now + barDur * 0.45);
        filter.frequency.linearRampToValueAtTime(i === 0 ? 200 : 520, now + barDur);

        const peak = i === 0 ? 0.13 : 0.036;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(peak, now + Math.min(0.9, barDur * 0.25));
        env.gain.setValueAtTime(peak * 0.82, now + barDur * 0.72);
        env.gain.exponentialRampToValueAtTime(0.0001, now + barDur + 0.25);

        osc.connect(filter);
        filter.connect(env);
        env.connect(bgmGain);
        osc.start(now);
        osc.stop(now + barDur + 0.3);
      }
    }

    // Heroic melodic pulse every beat
    const noteFreq = track.lead[beatStep % track.lead.length];
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = track.wave;
    osc.frequency.setValueAtTime(noteFreq, now);
    filter.type = 'lowpass';
    filter.frequency.value = track.id === 'gods' ? 1400 : 1900;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(track.id === 'rift' ? 0.045 : 0.06, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + beatDur * 0.95);
    osc.connect(filter);
    filter.connect(env);
    env.connect(bgmGain);
    osc.start(now);
    osc.stop(now + beatDur);

    // Subtle cinematic drum thump on strong beats for energetic anthems
    if (track.bpm >= 85 && beatStep % 2 === 0) {
      const kick = ctx.createOscillator();
      const kEnv = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(112, now);
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      kEnv.gain.setValueAtTime(0.001, now);
      kEnv.gain.exponentialRampToValueAtTime(track.id === 'gods' ? 0.18 : 0.11, now + 0.01);
      kEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      kick.connect(kEnv);
      kEnv.connect(bgmGain);
      kick.start(now);
      kick.stop(now + 0.24);
    }

    beatStep++;
  }

  function startTrackPlayback() {
    stopSynthLoop();
    stopMedia();
    if (!active || !prefs.bgm) return;
    const track = currentTrack();
    if (track.isLocal && track.file) {
      if (!mediaEl) {
        mediaEl = new Audio();
        mediaEl.loop = false;
        mediaEl.addEventListener('ended', () => {
          currentIndex = (currentIndex + 1) % getAllTracks().length;
          startTrackPlayback();
          notify();
        });
      }
      mediaUrl = URL.createObjectURL(track.file);
      mediaEl.src = mediaUrl;
      mediaEl.volume = prefs.volume;
      mediaEl.play().catch(() => {});
      return;
    }
    const c = ensureContext();
    if (!c) return;
    startWind();
    beatStep = 0;
    playSynthStep();
    const intervalMs = Math.round((60 / track.bpm) * 1000);
    stepTimer = window.setInterval(playSynthStep, intervalMs);
  }

  function syncGains() {
    if (mediaEl) mediaEl.volume = active && prefs.bgm ? prefs.volume : 0;
    if (!ctx) return;
    const now = ctx.currentTime;
    master.gain.setTargetAtTime(active ? prefs.volume : 0, now, 0.08);
    bgmGain.gain.setTargetAtTime(active && prefs.bgm ? 0.9 : 0, now, 0.2);
    sfxGain.gain.setTargetAtTime(active && prefs.sfx ? 0.7 : 0, now, 0.04);
  }

  function playTone(freq, { type = 'sine', dur = 0.18, gain = 0.12, slide = 0, delay = 0 } = {}) {
    if (!ctx || !active || !prefs.sfx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env);
    env.connect(sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  return {
    isActive: () => active,
    getPrefs: () => ({ ...prefs, trackIndex: currentIndex }),
    getTracks: getAllTracks,
    getCurrentTrack: currentTrack,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    async start() {
      const c = ensureContext();
      if (c && c.state === 'suspended') {
        try { await c.resume(); } catch { return false; }
      }
      if (c && c.state !== 'running') return false;
      active = true;
      syncGains();
      if (prefs.bgm) startTrackPlayback();
      notify();
      return true;
    },
    stop() {
      active = false;
      stopSynthLoop();
      stopMedia();
      syncGains();
      notify();
    },
    selectTrack(idx) {
      const list = getAllTracks();
      currentIndex = ((idx % list.length) + list.length) % list.length;
      if (active && prefs.bgm) startTrackPlayback();
      notify();
    },
    nextTrack() { this.selectTrack(currentIndex + 1); },
    prevTrack() { this.selectTrack(currentIndex - 1); },
    addLocalFiles(fileList) {
      const added = [];
      for (const file of fileList || []) {
        if (!file.type.startsWith('audio/')) continue;
        added.push({
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: file.name.replace(/\.[^.]+$/, ''),
          subtitle: 'Tệp nhạc cá nhân của bạn',
          isLocal: true,
          file
        });
      }
      if (added.length) {
        const firstNewIdx = getAllTracks().length;
        userTracks.push(...added);
        currentIndex = firstNewIdx;
        if (active && prefs.bgm) startTrackPlayback();
        notify();
      }
      return added.length;
    },
    setVolume(v) {
      prefs.volume = Math.min(1, Math.max(0, Number(v) || 0));
      syncGains();
    },
    setBgm(flag) {
      prefs.bgm = Boolean(flag);
      if (active) {
        if (prefs.bgm) startTrackPlayback();
        else { stopSynthLoop(); stopMedia(); }
      }
      syncGains();
    },
    setSfx(flag) {
      prefs.sfx = Boolean(flag);
      syncGains();
    },
    sfxHover() {
      const now = performance.now();
      if (now - lastHoverAt < 90) return;
      lastHoverAt = now;
      playTone(987.77, { type: 'sine', dur: 0.07, gain: 0.025, slide: 120 });
    },
    sfxNav() {
      playTone(392.00, { type: 'triangle', dur: 0.12, gain: 0.06, slide: 60 });
      playTone(587.33, { type: 'sine', dur: 0.22, gain: 0.05, delay: 0.045 });
    },
    sfxSelect() {
      playTone(523.25, { type: 'triangle', dur: 0.11, gain: 0.055 });
      playTone(783.99, { type: 'sine', dur: 0.2, gain: 0.05, delay: 0.04 });
    },
    sfxTrophy() {
      playTone(293.66, { type: 'triangle', dur: 0.55, gain: 0.08, delay: 0 });
      playTone(440.00, { type: 'triangle', dur: 0.62, gain: 0.07, delay: 0.05 });
      playTone(587.33, { type: 'sine', dur: 0.72, gain: 0.07, delay: 0.11 });
      playTone(880.00, { type: 'sine', dur: 0.9, gain: 0.05, delay: 0.17 });
    },
    dispose() {
      this.stop();
      if (windNode) { try { windNode.stop(); } catch {} windNode = null; }
      if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    }
  };
}
