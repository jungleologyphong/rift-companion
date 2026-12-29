import * as T from './vendor/three.module.js';

// Mood palettes smoothly interpolated per app route.
const MOODS = {
  rift: {
    bg: 0x091119,
    fog: 0x091119,
    primary: 0x2ad8ff,   // Hextech cyan
    secondary: 0xe6be6e, // League gold
    tertiary: 0x9ef06c,  // Rift arcane lime
    wave: 0x165e7a,
    nexus: 0x4de8ff
  },
  team: {
    bg: 0x14070b,
    fog: 0x14070b,
    primary: 0xff4859,   // T1 royal crimson
    secondary: 0xf7d797, // Championship gold
    tertiary: 0xff8a7a,
    wave: 0x5c1420,
    nexus: 0xffd27a
  },
  ranked: {
    bg: 0x080f1d,
    fog: 0x080f1d,
    primary: 0x58a6ff,   // Challenger sapphire
    secondary: 0xf4d284, // Grandmaster gold
    tertiary: 0x70e4dc,
    wave: 0x183c72,
    nexus: 0x7cc4ff
  }
};

export function moodForHash(hash = location.hash) {
  const path = String(hash || '#/').replace(/^#\/?/, '').split('/')[0];
  if (path === 'team') return 'team';
  if (['players', 'rankings', 'match', 'formula'].includes(path)) return 'ranked';
  return 'rift';
}

function makeGlowSpriteTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function mountRiftBackground(host, { initialMood = 'rift' } = {}) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    host.dataset.mode = 'css';
    return { setMood() {}, setEnabled() {}, dispose() {} };
  }

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.innerHTML = '';
  host.append(renderer.domElement);
  host.dataset.mode = 'webgl';

  const scene = new T.Scene();
  const activeMood = MOODS[initialMood] || MOODS.rift;
  const fog = new T.FogExp2(activeMood.fog, 0.032);
  scene.fog = fog;

  const camera = new T.PerspectiveCamera(48, 1, 0.1, 120);
  camera.position.set(0, 2.4, 18.5);

  // Dynamic lights tinted smoothly by current route mood
  const ambient = new T.AmbientLight(0x88b4cc, 0.45);
  const keyLight = new T.PointLight(activeMood.primary, 28, 60, 1.5);
  keyLight.position.set(-7, 6, 8);
  const goldLight = new T.PointLight(activeMood.secondary, 22, 60, 1.5);
  goldLight.position.set(8, 3.5, 6);
  const coreLight = new T.PointLight(activeMood.nexus, 34, 30, 1.7);
  coreLight.position.set(0, 1.2, -6);
  scene.add(ambient, keyLight, goldLight, coreLight);

  const world = new T.Group();
  world.position.set(2.2, 0.4, -7.5);
  scene.add(world);

  // 1. Hextech Nexus Crystal & 4D Astrolabe Rings
  const nexusGeo = new T.OctahedronGeometry(1.55, 0);
  const nexusMat = new T.MeshStandardMaterial({
    color: activeMood.nexus,
    emissive: activeMood.primary,
    emissiveIntensity: 0.72,
    metalness: 0.35,
    roughness: 0.14,
    transparent: true,
    opacity: 0.72,
    flatShading: true
  });
  const nexus = new T.Mesh(nexusGeo, nexusMat);
  world.add(nexus);

  const innerGeo = new T.IcosahedronGeometry(0.88, 0);
  const innerMat = new T.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.38
  });
  const innerCore = new T.Mesh(innerGeo, innerMat);
  nexus.add(innerCore);

  const haloTex = makeGlowSpriteTexture();
  const coreHaloMat = new T.SpriteMaterial({
    map: haloTex,
    color: activeMood.primary,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const coreHalo = new T.Sprite(coreHaloMat);
  coreHalo.scale.set(11, 11, 1);
  world.add(coreHalo);

  // Three nested Hextech astrolabe rings rotating across multiple axes (4D feel)
  const rings = [];
  const ringConfigs = [
    { r: 3.1, tube: 0.045, tiltX: 0.9, tiltZ: 0.35, color: 'secondary', opacity: 0.56, speed: [0.14, 0.22, 0.06] },
    { r: 4.35, tube: 0.032, tiltX: 1.25, tiltZ: -0.5, color: 'primary', opacity: 0.44, speed: [-0.11, 0.16, 0.12] },
    { r: 5.9, tube: 0.025, tiltX: 0.65, tiltZ: 0.92, color: 'secondary', opacity: 0.3, speed: [0.06, -0.09, 0.08] }
  ];
  for (const cfg of ringConfigs) {
    const geo = new T.TorusGeometry(cfg.r, cfg.tube, 10, 96);
    const mat = new T.MeshBasicMaterial({
      color: activeMood[cfg.color],
      transparent: true,
      opacity: cfg.opacity,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    world.add(mesh);
    rings.push({ mesh, mat, cfg });
  }

  // Orbiting rune diamonds on the mid ring
  const runeNodes = [];
  const runeGeo = new T.OctahedronGeometry(0.18, 0);
  for (let i = 0; i < 8; i++) {
    const mat = new T.MeshBasicMaterial({
      color: i % 2 === 0 ? activeMood.secondary : activeMood.primary,
      transparent: true,
      opacity: 0.78,
      blending: T.AdditiveBlending
    });
    const m = new T.Mesh(runeGeo, mat);
    const a = (i / 8) * Math.PI * 2;
    m.position.set(Math.cos(a) * 4.35, Math.sin(a) * 4.35, 0);
    rings[1].mesh.add(m);
    runeNodes.push({ mat, alt: i % 2 !== 0 });
  }

  // 2. Floating 3D Rune Shards at varied depths
  const shards = [];
  const shardGeo = new T.OctahedronGeometry(0.32, 0);
  for (let i = 0; i < 24; i++) {
    const isGold = i % 3 === 0;
    const mat = new T.MeshStandardMaterial({
      color: isGold ? activeMood.secondary : activeMood.primary,
      emissive: isGold ? activeMood.secondary : activeMood.primary,
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.22,
      transparent: true,
      opacity: 0.42 + (i % 4) * 0.08,
      flatShading: true
    });
    const mesh = new T.Mesh(shardGeo, mat);
    const angle = (i / 24) * Math.PI * 2 + (i % 5) * 0.35;
    const radius = 5.5 + (i % 7) * 2.1;
    const baseY = ((i % 9) - 4) * 1.45;
    const baseZ = -18 + (i % 8) * 3.4;
    const scale = 0.48 + (i % 5) * 0.22;
    mesh.scale.set(scale * 0.75, scale * 1.45, scale * 0.75);
    mesh.position.set(Math.cos(angle) * radius, baseY, baseZ);
    scene.add(mesh);
    shards.push({
      mesh, mat, isGold,
      angle, radius, baseY, baseZ,
      orbitSpeed: (0.04 + (i % 4) * 0.015) * (i % 2 ? 1 : -1),
      bobSpeed: 0.5 + (i % 5) * 0.14,
      bobAmp: 0.35 + (i % 4) * 0.16,
      spin: 0.22 + (i % 3) * 0.18
    });
  }

  // 3. Arcane Rift Energy Wave Plane (ley-line grid undulating smoothly)
  const waveGeo = new T.PlaneGeometry(58, 42, 42, 30);
  waveGeo.rotateX(-Math.PI / 2);
  const wavePos = waveGeo.attributes.position;
  const waveBaseY = new Float32Array(wavePos.count);
  for (let i = 0; i < wavePos.count; i++) waveBaseY[i] = wavePos.getY(i);
  const waveMat = new T.MeshBasicMaterial({
    color: activeMood.wave,
    wireframe: true,
    transparent: true,
    opacity: 0.2,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const wave = new T.Mesh(waveGeo, waveMat);
  wave.position.set(0, -6.2, -10);
  scene.add(wave);

  // 4. Rising Summoner's Rift Wisps / Energy Motes
  const moteCount = 190;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 44;
    motePositions[i * 3 + 1] = (Math.random() - 0.5) * 24;
    motePositions[i * 3 + 2] = -24 + Math.random() * 28;
    moteSeeds[i * 3] = 0.22 + Math.random() * 0.48; // rise speed
    moteSeeds[i * 3 + 1] = Math.random() * Math.PI * 2; // sway phase
    moteSeeds[i * 3 + 2] = 0.25 + Math.random() * 0.45; // sway amp
  }
  const moteGeo = new T.BufferGeometry();
  moteGeo.setAttribute('position', new T.BufferAttribute(motePositions, 3));
  const moteMat = new T.PointsMaterial({
    map: haloTex,
    color: activeMood.primary,
    size: 0.34,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const motes = new T.Points(moteGeo, moteMat);
  scene.add(motes);

  // 5. Golden dust motes layer for warm depth contrast
  const dustCount = 90;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 38;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 22;
    dustPositions[i * 3 + 2] = -18 + Math.random() * 22;
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute('position', new T.BufferAttribute(dustPositions, 3));
  const dustMat = new T.PointsMaterial({
    map: haloTex,
    color: activeMood.secondary,
    size: 0.26,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const dust = new T.Points(dustGeo, dustMat);
  scene.add(dust);

  // Smooth color interpolation targets
  const targetColors = {
    fog: new T.Color(activeMood.fog),
    primary: new T.Color(activeMood.primary),
    secondary: new T.Color(activeMood.secondary),
    wave: new T.Color(activeMood.wave),
    nexus: new T.Color(activeMood.nexus)
  };
  const currentColors = {
    fog: new T.Color(activeMood.fog),
    primary: new T.Color(activeMood.primary),
    secondary: new T.Color(activeMood.secondary),
    wave: new T.Color(activeMood.wave),
    nexus: new T.Color(activeMood.nexus)
  };

  let pointerX = 0, pointerY = 0, smoothX = 0, smoothY = 0, scrollRatio = 0;
  let enabled = true, closed = false, rafId = 0, lastTime = performance.now(), elapsed = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    if (closed) return;
    const w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (!rafId && enabled) renderer.render(scene, camera);
  }
  const onPointer = e => {
    pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    pointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
  };
  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollRatio = Math.min(1, Math.max(0, window.scrollY / max));
  };
  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else if (enabled && !reducedMotion) startLoop();
  };

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  resize();

  function step(dt) {
    elapsed += dt;
    const colorLerp = Math.min(1, dt * 2.2);
    for (const k of Object.keys(currentColors)) {
      currentColors[k].lerp(targetColors[k], colorLerp);
    }
    fog.color.copy(currentColors.fog);
    keyLight.color.copy(currentColors.primary);
    goldLight.color.copy(currentColors.secondary);
    coreLight.color.copy(currentColors.nexus);
    nexusMat.color.copy(currentColors.nexus);
    nexusMat.emissive.copy(currentColors.primary);
    coreHaloMat.color.copy(currentColors.primary);
    waveMat.color.copy(currentColors.wave);
    moteMat.color.copy(currentColors.primary);
    dustMat.color.copy(currentColors.secondary);
    for (const r of rings) {
      r.mat.color.copy(r.cfg.color === 'secondary' ? currentColors.secondary : currentColors.primary);
    }
    for (const rn of runeNodes) {
      rn.mat.color.copy(rn.alt ? currentColors.primary : currentColors.secondary);
    }
    for (const s of shards) {
      s.mat.color.copy(s.isGold ? currentColors.secondary : currentColors.primary);
      s.mat.emissive.copy(s.isGold ? currentColors.secondary : currentColors.primary);
    }

    // Parallax response to pointer & scroll
    smoothX += (pointerX - smoothX) * Math.min(1, dt * 3.5);
    smoothY += (pointerY - smoothY) * Math.min(1, dt * 3.5);
    camera.position.x = smoothX * 1.85;
    camera.position.y = 2.35 - smoothY * 1.05 - scrollRatio * 1.6;
    camera.position.z = 18.5 - scrollRatio * 2.2;
    camera.lookAt(smoothX * 0.4, -0.35 - scrollRatio * 0.8, -7);

    // Animate Hextech Nexus Core & 4D Astrolabe Rings
    const pulse = 1 + Math.sin(elapsed * 1.75) * 0.06;
    nexus.scale.setScalar(pulse);
    nexus.rotation.y += dt * 0.42;
    nexus.rotation.x = Math.sin(elapsed * 0.5) * 0.25;
    innerCore.rotation.y -= dt * 0.85;
    innerCore.rotation.z += dt * 0.48;
    coreHalo.scale.setScalar(10.5 + Math.sin(elapsed * 1.75) * 1.3);
    coreLight.intensity = 30 + Math.sin(elapsed * 1.75) * 8;
    world.position.y = 0.4 + Math.sin(elapsed * 0.65) * 0.45;

    for (const r of rings) {
      const [sx, sy, sz] = r.cfg.speed;
      r.mesh.rotation.x += dt * sx;
      r.mesh.rotation.y += dt * sy;
      r.mesh.rotation.z += dt * sz;
    }

    // Animate drifting rune shards
    for (const s of shards) {
      const a = s.angle + elapsed * s.orbitSpeed;
      s.mesh.position.x = Math.cos(a) * s.radius;
      s.mesh.position.y = s.baseY + Math.sin(elapsed * s.bobSpeed + s.angle) * s.bobAmp;
      s.mesh.rotation.y += dt * s.spin;
      s.mesh.rotation.x += dt * s.spin * 0.55;
    }

    // Animate undulating Rift energy wave mesh
    for (let i = 0; i < wavePos.count; i++) {
      const x = wavePos.getX(i);
      const z = wavePos.getZ(i);
      const h =
        Math.sin(x * 0.14 + elapsed * 0.8) * 0.82 +
        Math.cos(z * 0.17 + elapsed * 0.65) * 0.68 +
        Math.sin((x + z) * 0.09 - elapsed * 0.5) * 0.4;
      wavePos.setY(i, waveBaseY[i] + h);
    }
    wavePos.needsUpdate = true;

    // Animate rising arcane motes
    const mp = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      let y = mp.getY(i) + moteSeeds[i * 3] * dt * 1.45;
      if (y > 12) y = -12;
      const x = mp.getX(i) + Math.sin(elapsed * 0.6 + moteSeeds[i * 3 + 1]) * moteSeeds[i * 3 + 2] * dt * 0.45;
      mp.setY(i, y);
      mp.setX(i, x);
    }
    mp.needsUpdate = true;
    dust.rotation.y += dt * 0.025;
  }

  function frame(now) {
    if (closed || !enabled) { rafId = 0; return; }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    step(dt);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(frame);
  }
  function startLoop() {
    if (rafId || closed || !enabled || reducedMotion) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  // Render initial frame right away; animate unless reduced motion is preferred.
  step(0.016);
  renderer.render(scene, camera);
  if (!reducedMotion && !document.hidden) startLoop();

  return {
    setMood(name) {
      const m = MOODS[name] || MOODS.rift;
      targetColors.fog.setHex(m.fog);
      targetColors.primary.setHex(m.primary);
      targetColors.secondary.setHex(m.secondary);
      targetColors.wave.setHex(m.wave);
      targetColors.nexus.setHex(m.nexus);
      host.dataset.mood = name in MOODS ? name : 'rift';
      if (reducedMotion && enabled) { step(1); renderer.render(scene, camera); }
    },
    setEnabled(flag) {
      enabled = Boolean(flag);
      host.classList.toggle('is-paused', !enabled);
      if (enabled) {
        if (!reducedMotion && !document.hidden) startLoop();
        else renderer.render(scene, camera);
      } else {
        stopLoop();
      }
    },
    dispose() {
      closed = true;
      stopLoop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse(obj => { obj.geometry?.dispose?.(); obj.material?.dispose?.(); });
      haloTex.dispose();
      renderer.dispose();
    }
  };
}
