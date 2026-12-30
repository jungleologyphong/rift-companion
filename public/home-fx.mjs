// Home page enhancements:
// 1. Animated 4D Ryze parallax + crackling Realm Warp arcane particle canvas inside #ryze-hero.
// 2. Cloned schedule with official local team & league logos, team names, and match scores/stats.
import { t, onLangChange } from './i18n.mjs';

const TEAM_LIGHT_BG = new Set(['ig', 'fur']);

const LEAGUES = {
  worlds: { name: 'Worlds', logo: 'assets/esports/leagues/worlds.png' },
  'lcp-pr': { name: 'LCP P&R', logo: 'assets/esports/leagues/lcp-pr.png' },
  lec: { name: 'LEC', logo: 'assets/esports/leagues/lec.png' },
  cblol: { name: 'CBLOL', logo: 'assets/esports/leagues/cblol.png' }
};

// All 27 matches cloned from the live schedule (15 upcoming first + 12 completed underneath).
const SCHEDULE_GROUPS = [
  {
    id: 'upcoming-lec-cblol',
    label: 'Sắp diễn ra · Tháng 01/2027',
    matches: [
      { league: 'lec', day: '15/01 · 23:00', fmt: 'BO3', a: ['vit', 'Team Vitality'], b: ['gx', 'GIANTX'] },
      { league: 'lec', day: '16/01 · 01:15', fmt: 'BO3', a: ['mkoi', 'Movistar KOI'], b: ['kc', 'Karmine Corp'] },
      { league: 'lec', day: '16/01 · 23:00', fmt: 'BO3', a: ['shft', 'Shifters'], b: ['navi', 'Natus Vincere'] },
      { league: 'lec', day: '17/01 · 01:15', fmt: 'BO3', a: ['g2', 'G2 Esports'], b: ['th', 'Team Heretics'] },
      { league: 'lec', day: '17/01 · 23:00', fmt: 'BO3', a: ['gx', 'GIANTX'], b: ['sk', 'SK Gaming'] },
      { league: 'lec', day: '18/01 · 01:15', fmt: 'BO3', a: ['kc', 'Karmine Corp'], b: ['fnc', 'Fnatic'] },
      { league: 'lec', day: '18/01 · 23:00', fmt: 'BO3', a: ['th', 'Team Heretics'], b: ['shft', 'Shifters'] },
      { league: 'lec', day: '19/01 · 01:15', fmt: 'BO3', a: ['fnc', 'Fnatic'], b: ['mkoi', 'Movistar KOI'] },
      { league: 'lec', day: '21/01 · 23:00', fmt: 'BO3', a: ['shft', 'Shifters'], b: ['sk', 'SK Gaming'] },
      { league: 'lec', day: '22/01 · 01:15', fmt: 'BO3', a: ['navi', 'Natus Vincere'], b: ['gx', 'GIANTX'] },
      { league: 'lec', day: '22/01 · 23:00', fmt: 'BO3', a: ['vit', 'Team Vitality'], b: ['fnc', 'Fnatic'] },
      { league: 'lec', day: '23/01 · 01:15', fmt: 'BO3', a: ['sk', 'SK Gaming'], b: ['kc', 'Karmine Corp'] },
      { league: 'lec', day: '23/01 · 23:00', fmt: 'BO3', a: ['gx', 'GIANTX'], b: ['g2', 'G2 Esports'] },
      { league: 'cblol', day: '23/01 · 23:00', fmt: 'BO1', a: ['los', 'LOS'], b: ['fur', 'FURIA'] },
      { league: 'cblol', day: '24/01 · 00:00', fmt: 'BO1', a: ['kbm', 'KaBuM! Esports'], b: ['pain', 'paiN Gaming'] }
    ]
  },
  {
    id: 'recent-worlds-lcp',
    label: 'Kết quả gần đây',
    matches: [
      { league: 'worlds', day: '15/11', fmt: 'BO5', a: ['gen', 'Gen.G Esports'], b: ['blg', 'BILIBILI GAMING'], score: '1 – 3' },
      { league: 'lcp-pr', day: '13/11', fmt: 'BO5', a: ['sgw', 'Saigon Warrior'], b: ['dfm', 'DetonatioN FocusMe'], score: '3 – 1' },
      { league: 'lcp-pr', day: '12/11', fmt: 'BO5', a: ['nth', "Nothin'Here"], b: ['sgw', 'Saigon Warrior'], score: '0 – 3' },
      { league: 'lcp-pr', day: '11/11', fmt: 'BO5', a: ['fak', 'Frank Esports'], b: ['gz', 'Ground Zero Gaming'], score: '2 – 3' },
      { league: 'lcp-pr', day: '10/11', fmt: 'BO5', a: ['sgw', 'Saigon Warrior'], b: ['tgm', 'Team Gromp'], score: '3 – 0' },
      { league: 'lcp-pr', day: '10/11', fmt: 'BO5', a: ['fl', 'FENNEL'], b: ['nth', "Nothin'Here"], score: '0 – 3' },
      { league: 'worlds', day: '09/11', fmt: 'BO5', a: ['blg', 'BILIBILI GAMING'], b: ['t1', 'T1'], score: '3 – 1' },
      { league: 'worlds', day: '08/11', fmt: 'BO5', a: ['gen', 'Gen.G Esports'], b: ['ig', 'Invictus Gaming'], score: '3 – 0' },
      { league: 'worlds', day: '07/11', fmt: 'BO5', a: ['t1', 'T1'], b: ['kc', 'Karmine Corp'], score: '3 – 1' },
      { league: 'worlds', day: '06/11', fmt: 'BO5', a: ['blg', 'BILIBILI GAMING'], b: ['dk', 'Dplus KIA'], score: '3 – 0' },
      { league: 'worlds', day: '05/11', fmt: 'BO5', a: ['gen', 'Gen.G Esports'], b: ['lyon', 'LYON'], score: '3 – 0' },
      { league: 'worlds', day: '04/11', fmt: 'BO5', a: ['ig', 'Invictus Gaming'], b: ['tes', 'TOP ESPORTS'], score: '3 – 1' }
    ]
  }
];

let cleanupRyze = null;
let selectedLeague = 'all';

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function teamLogo(slug, name) {
  const light = TEAM_LIGHT_BG.has(slug) ? ' is-light-bg' : '';
  return `<span class="esports-team-badge is-img${light}"><img src="assets/esports/teams/${esc(slug)}.png" alt="${esc(name)}" loading="lazy" width="40" height="40"></span>`;
}

function mountRyze4D(hero) {
  cleanupRyze?.();
  cleanupRyze = null;
  if (!hero) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onMove = e => {
    const r = hero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / Math.max(r.width, 1) - 0.5) * 2;
    const ny = ((e.clientY - r.top) / Math.max(r.height, 1) - 0.5) * 2;
    hero.style.setProperty('--ryze-mx', nx.toFixed(3));
    hero.style.setProperty('--ryze-my', ny.toFixed(3));
  };
  const onLeave = () => {
    hero.style.setProperty('--ryze-mx', '0');
    hero.style.setProperty('--ryze-my', '0');
  };
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', onLeave, { passive: true });

  const canvas = hero.querySelector('.ryze-fx-canvas');
  let raf = 0, closed = false;
  const ctx = canvas?.getContext?.('2d');
  if (canvas && ctx) {
    const sparks = Array.from({ length: 42 }, (_, i) => ({
      x: 0.42 + Math.random() * 0.58,
      y: Math.random(),
      vx: (Math.random() - 0.65) * 0.035,
      vy: -0.015 - Math.random() * 0.035,
      r: 1.2 + Math.random() * 2.4,
      hue: i % 4 === 0 ? '#f7d797' : (i % 3 === 0 ? '#a985ff' : '#58c7ff'),
      phase: Math.random() * Math.PI * 2
    }));
    const resize = () => {
      const r = hero.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(hero);
    resize();

    let last = performance.now();
    const draw = now => {
      if (closed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = hero.getBoundingClientRect();
      const w = r.width, h = r.height;
      ctx.clearRect(0, 0, w, h);

      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.phase += dt * 3.2;
        if (s.y < -0.05 || s.x < 0.25 || s.x > 1.05) {
          s.x = 0.72 + Math.random() * 0.28;
          s.y = 0.2 + Math.random() * 0.75;
        }
        const px = s.x * w;
        const py = s.y * h + Math.sin(s.phase) * 5;
        const alpha = 0.35 + Math.abs(Math.sin(s.phase)) * 0.55;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.hue;
        ctx.shadowColor = s.hue;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!reduced && !document.hidden) raf = requestAnimationFrame(draw);
    };
    draw(performance.now());

    cleanupRyze = () => {
      closed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  } else {
    cleanupRyze = () => {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }
}

function renderMatchCard(m) {
  const lg = LEAGUES[m.league];
  const scoreHtml = m.score
    ? `<strong class="esports-score">${esc(m.score)}</strong><span class="esports-stat">${esc(m.fmt)} · ${esc(m.day)}</span>`
    : `<strong class="esports-score is-vs">VS</strong><span class="esports-stat">${esc(m.fmt)} · ${esc(m.day)}</span>`;
  return `<article class="esports-card esports-card-min">
    <span class="esports-lg-icon" title="${esc(lg.name)}"><img src="${esc(lg.logo)}" alt="${esc(lg.name)}" loading="lazy" width="22" height="22"></span>
    <div class="esports-side is-left">
      <span class="esports-team-name">${esc(m.a[1])}</span>
      ${teamLogo(m.a[0], m.a[1])}
    </div>
    <div class="esports-score-box">${scoreHtml}</div>
    <div class="esports-side is-right">
      ${teamLogo(m.b[0], m.b[1])}
      <span class="esports-team-name">${esc(m.b[1])}</span>
    </div>
  </article>`;
}

function mountSchedule(root) {
  if (!root) return;
  function draw() {
    const leagueTabs = [
      ['all', t('common.all'), null],
      ...Object.entries(LEAGUES).map(([id, lg]) => [id, lg.name, lg.logo])
    ];
    const groupsHtml = SCHEDULE_GROUPS.map(group => {
      const list = group.matches.filter(m => selectedLeague === 'all' || m.league === selectedLeague);
      if (!list.length) return '';
      return `<div class="esports-group">
        <div class="esports-day-label">${esc(t('schedule.' + group.id))}</div>
        <div class="esports-cards">${list.map(renderMatchCard).join('')}</div>
      </div>`;
    }).filter(Boolean).join('') || `<div class="empty"><p>${esc(t('home.scheduleEmpty'))}</p></div>`;

    root.innerHTML = `
      <div class="esports-controls" role="group" aria-label="${esc(t('home.scheduleFilterAria'))}">
        <div class="esports-leagues">
          ${leagueTabs.map(([id, name, logo]) => `
            <button type="button" class="esports-tab" data-es-lg="${id}" aria-pressed="${selectedLeague === id}">
              ${logo ? `<img src="${esc(logo)}" alt="" width="16" height="16">` : ''}
              <span>${esc(name)}</span>
            </button>`).join('')}
        </div>
      </div>
      <div class="esports-list">${groupsHtml}</div>
    `;

    root.querySelectorAll('[data-es-lg]').forEach(btn => {
      btn.onclick = () => { selectedLeague = btn.dataset.esLg; draw(); };
    });
  }
  draw();
}

function hydrateHome() {
  const hero = document.getElementById('ryze-hero');
  if (hero && !hero.dataset.fxReady) {
    hero.dataset.fxReady = '1';
    mountRyze4D(hero);
  } else if (!hero && cleanupRyze) {
    cleanupRyze();
    cleanupRyze = null;
  }
  const sched = document.getElementById('esports-schedule');
  if (sched && !sched.dataset.ready) {
    sched.dataset.ready = '1';
    mountSchedule(sched);
  }
}

const appRoot = document.getElementById('app');
if (appRoot) {
  const mo = new MutationObserver(hydrateHome);
  mo.observe(appRoot, { childList: true });
}
window.addEventListener('hashchange', () => requestAnimationFrame(hydrateHome));
onLangChange(() => requestAnimationFrame(hydrateHome));
hydrateHome();
