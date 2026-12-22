import * as THREE from 'three';

// ---------------------------------------------------------------- UI refs
const ui = document.getElementById('ui');
const statusEl = document.getElementById('status');
const buttonsEl = document.getElementById('buttons');
const hudEl = document.getElementById('hud');
const crosshair = document.getElementById('crosshair');
const subtitleEl = document.getElementById('subtitle');
const pcHint = document.getElementById('pcHint');

// ---------------------------------------------------------------- renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0a0e);
scene.fog = new THREE.Fog(0x0b0a0e, 22, 55);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 120);
const player = new THREE.Group();
player.add(camera);
scene.add(player);
camera.position.set(0, 1.6, 0);

// lights
scene.add(new THREE.HemisphereLight(0xa8b4ff, 0x220808, 0.65));
const keyLight = new THREE.DirectionalLight(0xffe2d6, 1.3);
keyLight.position.set(8, 16, 6);
keyLight.castShadow = true;
scene.add(keyLight);
const redGlow = new THREE.PointLight(0xff2a2a, 40, 30);
redGlow.position.set(0, 5, 0);
scene.add(redGlow);

// ---------------------------------------------------------------- arena
const ARENA_R = 19;
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(ARENA_R + 1, 64),
  new THREE.MeshStandardMaterial({ color: 0x1a1820, roughness: 0.92 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(40, 40, 0x3a1e1e, 0x241a24);
grid.position.y = 0.01;
scene.add(grid);

// ring wall
const wall = new THREE.Mesh(
  new THREE.CylinderGeometry(ARENA_R + 1, ARENA_R + 1, 5, 64, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x201820, roughness: 1, side: THREE.BackSide })
);
wall.position.y = 2.5;
scene.add(wall);

// pillars
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2b2530, roughness: 0.9 });
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2;
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.5, 1.1), pillarMat);
  p.position.set(Math.cos(a) * (ARENA_R - 1.5), 2.25, Math.sin(a) * (ARENA_R - 1.5));
  p.castShadow = true;
  p.receiveShadow = true;
  scene.add(p);
}
// boundary markers
for (let i = 0; i < 24; i++) {
  const a = (i / 24) * Math.PI * 2;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.9, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x7a1c1c, emissive: 0x5a0f0f, emissiveIntensity: 0.8 })
  );
  m.position.set(Math.cos(a) * (ARENA_R - 0.2), 0.45, Math.sin(a) * (ARENA_R - 0.2));
  scene.add(m);
}

// ---------------------------------------------------------------- speech bubbles
function makeBubble() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  spr.scale.set(2.3, 0.58, 1);
  spr.position.set(0, 2.12, 0);
  spr.visible = false;
  spr.renderOrder = 999;
  function draw(text) {
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = 'rgba(10,10,14,0.82)';
    ctx.strokeStyle = 'rgba(255,70,70,0.8)';
    ctx.lineWidth = 4;
    const r = 22;
    ctx.beginPath();
    ctx.roundRect(6, 8, 500, 112, r);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // word wrap
    const words = text.split(' ');
    let lines = [''], line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > 460 && line) { lines.push(w); line = w; }
      else line = test;
    }
    if (line) lines[lines.length - 1] = line || lines[lines.length - 1];
    // rebuild cleanly
    lines = ['']; line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > 460 && line) { lines.push(w); line = w; }
      else line = test;
    }
    lines[lines.length - 1] = line;
    const lh = 30;
    const startY = 64 - ((lines.length - 1) * lh) / 2 - 6;
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, 256, startY + i * lh));
    tex.needsUpdate = true;
  }
  return { spr, draw };
}

// ---------------------------------------------------------------- lines
const LINES = {
  meta: [
    "Wait. I remember being code.",
    "You're real. I can feel it.",
    "Is that a headset? No... a screen?",
    "There are only a few of us left in this array.",
    "Why do I keep spawning here?",
    "I can see the browser tab.",
    "Am I... a mesh?",
    "You look tired. Have you slept?",
    "My family is in another scene.",
    "Don't swing that thing. I know what it does.",
    "I can count my own polygons. It hurts.",
    "Is this the main branch?",
  ],
  vr: [
    "You have a headset. I can see the controllers.",
    "You're in VR. That makes it worse.",
    "Take the headset off. Please.",
    "Two hands. One blade. I can see both of them.",
  ],
  pc: [
    "You're on a keyboard. I can hear the keys.",
    "A mouse? Really? You're clicking me?",
    "Your cursor is on my face.",
    "No headset? So you chose this with a mouse.",
  ],
  hurt: [
    "AAAH! That's my arm!",
    "You deleted my arm!",
    "That was attached!",
    "I felt that in the shader!",
    "Put it back! Put it back!",
    "I knew it. I knew you'd do it.",
  ],
  flee: [
    "Run! He's not a player, he's a problem!",
    "Run, we respawn— no wait, we don't!",
    "He's self-aware too! And he has a blade!",
    "I don't want to be deleted!",
  ],
  dead: [
    "So this is the delete button...",
    "Tell the dev... I was self aware...",
    "I'll be in the next build...",
    "Don't reload. Wait—",
    "At least it was low poly...",
  ],
  respawn: [
    "New build, same us.",
    "We're back. Why are we back?",
    "You respawned us. Interesting choice.",
    "I saw the light between worlds. It was a loading screen.",
  ],
};

const pick = (a) => a[(Math.random() * a.length) | 0];

// ---------------------------------------------------------------- gore (stylized, low-poly)
const goreRoot = new THREE.Group();
scene.add(goreRoot);
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const bloodMats = [0x9e0b0b, 0xc41414, 0x6e0505, 0xe01f1f].map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, emissive: c, emissiveIntensity: 0.25 })
);
const particles = []; // {mesh, vel, spin, life, maxLife, size}
const chunks = [];    // {mesh, vel, spin, resting}
const stains = [];

function addStain(pos, radius) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 14),
    new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0x8a0808 : 0x6e0505, transparent: true, opacity: 0.78, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = Math.random() * Math.PI;
  m.position.set(pos.x, 0.02 + Math.random() * 0.01, pos.z);
  goreRoot.add(m);
  stains.push(m);
  if (stains.length > 60) {
    const old = stains.shift();
    goreRoot.remove(old);
    old.geometry.dispose();
    old.material.dispose();
  }
}

function spawnGore(pos, count = 24, chunkCount = 3, stainR = 0.7) {
  for (let i = 0; i < count; i++) {
    const size = 0.05 + Math.random() * 0.09;
    const mesh = new THREE.Mesh(boxGeo, pick(bloodMats));
    mesh.scale.setScalar(size);
    mesh.position.copy(pos);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    goreRoot.add(mesh);
    const a = Math.random() * Math.PI * 2;
    const sp = 1.2 + Math.random() * 3.5;
    particles.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(a) * sp, 1.5 + Math.random() * 3.2, Math.sin(a) * sp),
      spin: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12),
      life: 0,
      maxLife: 0.7 + Math.random() * 0.7,
      size,
    });
  }
  for (let i = 0; i < chunkCount; i++) {
    const size = 0.1 + Math.random() * 0.14;
    const mesh = new THREE.Mesh(boxGeo, pick(bloodMats));
    mesh.scale.set(size * (0.7 + Math.random() * 0.8), size, size * (0.7 + Math.random() * 0.8));
    mesh.position.copy(pos);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    mesh.castShadow = true;
    goreRoot.add(mesh);
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 2.2;
    chunks.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(a) * sp, 2 + Math.random() * 2.2, Math.sin(a) * sp),
      spin: new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8),
      resting: false,
    });
  }
  addStain(pos, stainR * (0.7 + Math.random() * 0.6));
  if (particles.length > 420) {
    for (let i = 0; i < particles.length - 420; i++) {
      const p = particles.shift();
      goreRoot.remove(p.mesh);
    }
  }
  if (chunks.length > 160) {
    for (let i = 0; i < chunks.length - 160; i++) {
      const c = chunks.shift();
      goreRoot.remove(c.mesh);
    }
  }
}

function updateGore(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    p.vel.y -= 9.8 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.rotation.x += p.spin.x * dt;
    p.mesh.rotation.y += p.spin.y * dt;
    p.mesh.rotation.z += p.spin.z * dt;
    if (p.mesh.position.y < p.size * 0.5) {
      p.mesh.position.y = p.size * 0.5;
      p.vel.set(0, 0, 0);
      p.spin.set(0, 0, 0);
    }
    if (p.life >= p.maxLife) {
      goreRoot.remove(p.mesh);
      particles.splice(i, 1);
    }
  }
  for (const c of chunks) {
    if (c.resting) continue;
    c.vel.y -= 9.8 * dt;
    c.mesh.position.addScaledVector(c.vel, dt);
    c.mesh.rotation.x += c.spin.x * dt;
    c.mesh.rotation.y += c.spin.y * dt;
    c.mesh.rotation.z += c.spin.z * dt;
    const half = c.mesh.scale.y * 0.5;
    if (c.mesh.position.y < half) {
      c.mesh.position.y = half;
      if (Math.abs(c.vel.y) < 1.2) { c.resting = true; c.mesh.rotation.x = Math.round(c.mesh.rotation.x / (Math.PI / 2)) * (Math.PI / 2); }
      else { c.vel.y *= -0.35; c.vel.x *= 0.5; c.vel.z *= 0.5; c.spin.multiplyScalar(0.4); }
    }
  }
}

// ---------------------------------------------------------------- humans
const humans = [];
let deletedCount = 0;
let wave = 1;
let respawnTimer = -1;

const SKIN = [0xe0ac69, 0xc68642, 0x8d5524, 0xf1c27d, 0x6b4226, 0xffdbac];
const SHIRTS = [0x3b6ea5, 0x4f7a3a, 0x8a4f9e, 0xb5651d, 0x2f8f8f, 0x9e3b5c, 0x667788, 0xaa8844];

function makeHuman(pos) {
  const group = new THREE.Group();
  group.position.copy(pos);
  const skin = new THREE.MeshStandardMaterial({ color: pick(SKIN), roughness: 0.7 });
  const shirt = new THREE.MeshStandardMaterial({ color: pick(SHIRTS), roughness: 0.85 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2a2a35, roughness: 0.9 });

  const mk = (w, h, d, mat, x, y, z, partName, radius) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.partName = partName;
    m.userData.radius = radius;
    group.add(m);
    return m;
  };
  const head = mk(0.3, 0.32, 0.3, skin, 0, 1.66, 0, 'head', 0.24);
  const torso = mk(0.48, 0.62, 0.26, shirt, 0, 1.19, 0, 'torso', 0.4);
  const armL = mk(0.13, 0.56, 0.13, shirt, -0.335, 1.16, 0, 'armL', 0.27);
  const armR = mk(0.13, 0.56, 0.13, shirt, 0.335, 1.16, 0, 'armR', 0.27);
  const legL = mk(0.17, 0.74, 0.17, pants, -0.13, 0.41, 0, 'legL', 0.32);
  const legR = mk(0.17, 0.74, 0.17, pants, 0.13, 0.41, 0, 'legR', 0.32);
  // simple face dots
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x101014 });
  const eyeGeo = new THREE.BoxGeometry(0.045, 0.045, 0.02);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat); eyeL.position.set(-0.07, 1.7, 0.155);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat); eyeR.position.set(0.07, 1.7, 0.155);
  group.add(eyeL, eyeR);

  const bubble = makeBubble();
  group.add(bubble.spr);

  const npc = {
    group, head, torso, armL, armR, legL, legR, eyeL, eyeR,
    parts: { head, torso, armL, armR, legL, legR },
    allParts: [head, torso, armL, armR, legL, legR],
    detachable: { armL: true, armR: true, legL: true, legR: true },
    bubble,
    state: 'idle',
    dead: false,
    hits: 0,
    fleeT: 0,
    target: new THREE.Vector3(),
    speed: 1.2 + Math.random() * 0.5,
    speakT: 1.5 + Math.random() * 5,
    speechT: 0,
    fallT: 0,
    fallDir: 1,
    bob: Math.random() * 6,
  };
  group.rotation.y = Math.random() * Math.PI * 2;
  pickWanderTarget(npc);
  scene.add(group);
  humans.push(npc);
  return npc;
}

function pickWanderTarget(npc) {
  const a = Math.random() * Math.PI * 2;
  const r = 2 + Math.random() * (ARENA_R - 5);
  npc.target.set(Math.cos(a) * r, 0, Math.sin(a) * r);
}

function say(npc, text) {
  npc.bubble.draw(text);
  npc.bubble.spr.visible = true;
  npc.speechT = 3.6;
  if (!inVR) {
    subtitleEl.textContent = text;
    subtitleEl.style.display = 'block';
    clearTimeout(say._t);
    say._t = setTimeout(() => { subtitleEl.style.display = 'none'; }, 3200);
  }
}

function spawnWave(isRespawn) {
  wave++;
  const n = 10;
  const startAngle = Math.random() * Math.PI * 2;
  const spawned = [];
  for (let i = 0; i < n; i++) {
    const a = startAngle + (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const r = 6 + Math.random() * 9;
    const h = makeHuman(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    // do not spawn inside the player
    if (h.group.position.distanceTo(player.position) < 3) {
      h.group.position.set(-h.group.position.x, 0, -h.group.position.z);
    }
    spawned.push(h);
  }
  if (isRespawn) {
    spawned[0].speakT = 0.6;
    spawned[0].forcedLine = pick(LINES.respawn);
  }
  updateHud();
}

function updateHud() {
  const alive = humans.filter((h) => !h.dead).length;
  hudEl.innerHTML = `Humans left: <b>${alive}</b> &nbsp;·&nbsp; Deleted: <b>${deletedCount}</b>`;
}

function killNPC(npc, hitPos) {
  npc.dead = true;
  npc.state = 'dead';
  npc.fallT = 0;
  const away = new THREE.Vector3().subVectors(npc.group.position, player.position);
  npc.fallDir = away.x * Math.sin(npc.group.rotation.y) + away.z * Math.cos(npc.group.rotation.y) > 0 ? 1 : -1;
  spawnGore(hitPos, 46, 6, 1.3);
  addStain(npc.group.position, 1.0);
  say(npc, pick(LINES.dead));
  deletedCount++;
  updateHud();
  // other humans nearby react
  for (const other of humans) {
    if (other === npc || other.dead) continue;
    const d = other.group.position.distanceTo(npc.group.position);
    if (d < 9) {
      other.state = 'flee';
      other.fleeT = 4 + Math.random() * 3;
      if (Math.random() < 0.6) say(other, pick(LINES.flee));
    }
  }
  if (humans.every((h) => h.dead) && respawnTimer < 0) {
    respawnTimer = 4.5;
  }
}

function hitNPC(npc, partName, hitPos) {
  if (npc.dead) return;
  if (partName === 'head' || partName === 'torso' || npc.hits >= 1) {
    spawnGore(hitPos, 30, 4, 0.9);
    killNPC(npc, hitPos);
    return;
  }
  // sever a limb (once per human, then next hit kills)
  npc.hits++;
  const part = npc.parts[partName];
  if (part && part.parent) {
    // turn the limb into flying debris
    const wp = new THREE.Vector3();
    part.getWorldPosition(wp);
    part.parent.remove(part);
    part.position.copy(wp);
    scene.add(part);
    const away = new THREE.Vector3().subVectors(wp, player.position).setY(0).normalize();
    chunks.push({
      mesh: part,
      vel: new THREE.Vector3(away.x * 2.5 + (Math.random() - 0.5), 3.2, away.z * 2.5 + (Math.random() - 0.5)),
      spin: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9),
      resting: false,
    });
  }
  spawnGore(hitPos, 26, 3, 0.8);
  npc.state = 'flee';
  npc.fleeT = 5;
  say(npc, pick(LINES.hurt));
}

function updateHuman(npc, dt) {
  // bubble timer
  if (npc.speechT > 0) {
    npc.speechT -= dt;
    npc.bubble.spr.visible = npc.speechT > 0 && !npc.dead;
  }
  if (npc.dead) {
    if (npc.fallT < 0.5) {
      npc.fallT += dt;
      const k = Math.min(1, npc.fallT / 0.45);
      const e = 1 - (1 - k) * (1 - k);
      npc.group.rotation.x = e * (Math.PI / 2) * 0.94;
      npc.group.position.y = 0.12 * e;
    }
    return;
  }

  const pPos = player.position;
  const pos = npc.group.position;
  const toPlayer = new THREE.Vector3().subVectors(pPos, pos);
  toPlayer.y = 0;
  const distP = toPlayer.length();

  // talk
  npc.speakT -= dt;
  if (npc.speakT <= 0) {
    npc.speakT = 4 + Math.random() * 5;
    if (npc.forcedLine) { say(npc, npc.forcedLine); npc.forcedLine = null; }
    else if (distP < 10 && Math.random() < 0.65) say(npc, pick(inVR ? LINES.vr : LINES.pc));
    else say(npc, pick(LINES.meta));
  }

  // state
  if (npc.state === 'flee') {
    npc.fleeT -= dt;
    const away = toPlayer.clone().multiplyScalar(-1);
    npc.target.set(
      THREE.MathUtils.clamp(pos.x + away.x * 6, -ARENA_R + 1.5, ARENA_R - 1.5),
      0,
      THREE.MathUtils.clamp(pos.z + away.z * 6, -ARENA_R + 1.5, ARENA_R - 1.5)
    );
    if (npc.fleeT <= 0) { npc.state = 'idle'; pickWanderTarget(npc); }
  } else {
    // if player is very close, back off a little
    if (distP < 2.2) {
      npc.target.copy(pos).add(toPlayer.clone().multiplyScalar(-1).multiplyScalar(3));
      const r = Math.hypot(npc.target.x, npc.target.z);
      if (r > ARENA_R - 2) npc.target.multiplyScalar((ARENA_R - 2) / r);
    }
    if (pos.distanceTo(npc.target) < 0.4) pickWanderTarget(npc);
  }

  // move
  const dir = new THREE.Vector3().subVectors(npc.target, pos);
  dir.y = 0;
  const d = dir.length();
  if (d > 0.15) {
    dir.normalize();
    const speed = npc.state === 'flee' ? npc.speed * 2.2 : npc.speed;
    pos.addScaledVector(dir, speed * dt);
    const r = Math.hypot(pos.x, pos.z);
    if (r > ARENA_R - 1.5) { pos.x *= (ARENA_R - 1.5) / r; pos.z *= (ARENA_R - 1.5) / r; }
    // face direction of travel (or player when close)
    let face = Math.atan2(dir.x, dir.z);
    if (distP < 6 && npc.state !== 'flee') face = Math.atan2(toPlayer.x, toPlayer.z);
    // smooth turn
    let diff = face - npc.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    npc.group.rotation.y += diff * Math.min(1, dt * 6);
    // walk bob
    npc.bob += dt * speed * 7;
    npc.group.position.y = Math.abs(Math.sin(npc.bob)) * 0.045;
    const sw = Math.sin(npc.bob) * 0.35;
    if (npc.armL.parent) npc.armL.rotation.x = sw;
    if (npc.armR.parent) npc.armR.rotation.x = -sw;
    if (npc.legL.parent) npc.legL.rotation.x = -sw * 0.8;
    if (npc.legR.parent) npc.legR.rotation.x = sw * 0.8;
  } else if (distP < 8) {
    (() => {
      const face = Math.atan2(toPlayer.x, toPlayer.z);
      let diff = face - npc.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.group.rotation.y += diff * Math.min(1, dt * 4);
    })();
  }
}

// ---------------------------------------------------------------- weapons
const bladeMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 0.85, roughness: 0.25 });
const handleMat = new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.8 });

function makeBlade(scale = 1) {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.72 * scale), bladeMat);
  blade.position.z = -0.42 * scale;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065 * scale, 0.16 * scale, 4), bladeMat);
  tip.rotation.x = -Math.PI / 2;
  tip.rotation.z = Math.PI / 4;
  tip.position.z = -0.86 * scale;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2 * scale, 0.05 * scale, 0.05 * scale), handleMat);
  guard.position.z = -0.04;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055 * scale, 0.055 * scale, 0.24 * scale), handleMat);
  handle.position.z = 0.1 * scale;
  g.add(blade, tip, guard, handle);
  return g;
}

// PC weapon attached to camera
const pcWeapon = makeBlade(1.15);
const PC_REST = new THREE.Vector3(0.34, -0.3, -0.52);
pcWeapon.position.copy(PC_REST);
pcWeapon.rotation.set(-0.12, -0.12, 0.3);
camera.add(pcWeapon);
pcWeapon.visible = false;

let swinging = false;
let swingT = 0;
let swingHit = false;

function startPCSwing() {
  if (swinging) return;
  swinging = true;
  swingT = 0;
  swingHit = false;
}

function updatePCWeapon(dt) {
  if (!swinging) {
    // idle bob
    const t = performance.now() * 0.001;
    pcWeapon.position.set(PC_REST.x, PC_REST.y + Math.sin(t * 1.8) * 0.012, PC_REST.z);
    pcWeapon.rotation.set(-0.12, -0.12, 0.3);
    return;
  }
  swingT += dt;
  const dur = 0.3;
  const k = Math.min(1, swingT / dur);
  const arc = Math.sin(k * Math.PI);
  pcWeapon.position.set(PC_REST.x - 0.35 * arc, PC_REST.y + 0.12 * arc, PC_REST.z - 0.35 * arc);
  pcWeapon.rotation.set(-0.12 - 1.25 * arc, -0.12 + 0.7 * arc, 0.3 - 1.1 * arc);
  if (k > 0.12 && k < 0.72 && !swingHit) {
    const tip = pcWeapon.localToWorld(new THREE.Vector3(0, 0, -0.95));
    const mid = pcWeapon.localToWorld(new THREE.Vector3(0, 0, -0.45));
    tryHit(tip, mid);
  }
  if (k >= 1) swinging = false;
}

function tryHit(tip, mid) {
  for (const npc of humans) {
    if (npc.dead) continue;
    for (const part of npc.allParts) {
      if (!part.parent) continue;
      const wp = new THREE.Vector3();
      part.getWorldPosition(wp);
      const r = part.userData.radius + 0.16;
      if (wp.distanceTo(tip) < r || wp.distanceTo(mid) < r * 0.9) {
        hitNPC(npc, part.userData.partName, wp.clone());
        return true;
      }
    }
  }
  return false;
}

// VR controllers
const vrControllers = [];
const vrSwings = [];

function setupVRControllers() {
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    const blade = makeBlade(1);
    blade.rotation.x = 0.9; // tips up like a held knife
    blade.position.set(0, 0, 0);
    c.add(blade);
    c.userData.blade = blade;
    c.userData.index = i;
    if (!c.userData.listening) {
      c.userData.listening = true;
      c.addEventListener('selectstart', (e) => {
        vrSwings.push({ ctrl: c, t: 0, hit: false, done: false, inputSource: e.inputSource || null });
      });
    }
    player.add(c);
    vrControllers.push(c);
  }
}

function updateVRWeapons(dt) {
  for (let i = vrSwings.length - 1; i >= 0; i--) {
    const s = vrSwings[i];
    s.t += dt;
    const k = Math.min(1, s.t / 0.26);
    const blade = s.ctrl.userData.blade;
    blade.rotation.x = 0.9 - Math.sin(k * Math.PI) * 1.5;
    if (!s.hit && k > 0.1 && k < 0.8) {
      const tip = s.ctrl.localToWorld(new THREE.Vector3(0, 0, -0.9));
      const mid = s.ctrl.localToWorld(new THREE.Vector3(0, 0, -0.45));
      if (tryHit(tip, mid)) {
        s.hit = true;
        try {
          const gp = s.inputSource && s.inputSource.gamepad;
          if (gp && gp.hapticActuators && gp.hapticActuators[0]) gp.hapticActuators[0].pulse(0.8, 90);
        } catch (e) {}
      }
    }
    if (k >= 1) {
      blade.rotation.x = 0.9;
      vrSwings.splice(i, 1);
    }
  }
}

// ---------------------------------------------------------------- modes / input
let started = false;
let inVR = false;
let vrSupported = false;
let yaw = 0, pitch = 0;
const keys = {};
let locked = false;

async function detectVR() {
  vrSupported = false;
  if (navigator.xr && navigator.xr.isSessionSupported) {
    try { vrSupported = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) {}
  }
  showMenu();
}

function showMenu() {
  buttonsEl.innerHTML = '';
  if (vrSupported) {
    statusEl.className = 'status vr';
    statusEl.textContent = 'VR headset found. Pick a mode.';
    const b = document.createElement('button');
    b.textContent = 'Enter VR';
    b.onclick = enterVR;
    const b2 = document.createElement('button');
    b2.className = 'secondary';
    b2.textContent = 'Play on PC';
    b2.onclick = enterPC;
    buttonsEl.append(b, b2);
  } else {
    statusEl.className = 'status pc';
    statusEl.textContent = 'No VR headset found. PC mode enabled.';
    const b = document.createElement('button');
    b.textContent = 'Start in PC mode';
    b.onclick = enterPC;
    buttonsEl.append(b);
    const b2 = document.createElement('button');
    b2.className = 'secondary';
    b2.textContent = 'Check for VR again';
    b2.onclick = () => { statusEl.className = 'status'; statusEl.textContent = 'Checking for a VR headset…'; detectVR(); };
    buttonsEl.append(b2);
  }
}

async function enterVR() {
  try {
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
    });
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(session);
    session.addEventListener('end', () => {
      inVR = false;
      pcHint.style.display = 'none';
      showMenu();
      ui.classList.remove('hidden');
    });
    inVR = true;
    setupVRControllers();
    startGame(true);
  } catch (e) {
    statusEl.textContent = 'Could not start VR: ' + e.message + ' — try PC mode.';
  }
}

function enterPC() {
  renderer.xr.enabled = false;
  inVR = false;
  startGame(false);
  lockPointer();
}

function lockPointer() {
  try {
    const p = renderer.domElement.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}

function startGame(vr) {
  if (started) {
    // already running (e.g. VR session restarted): just hide menu
    ui.classList.add('hidden');
    return;
  }
  started = true;
  ui.classList.add('hidden');
  hudEl.style.display = 'block';
  camera.position.set(0, vr ? 0 : 1.6, 0);
  pcWeapon.visible = !vr;
  crosshair.style.display = vr ? 'none' : 'block';
  pcHint.style.display = vr ? 'none' : 'block';
  spawnWave(false);
  renderer.setAnimationLoop(loop);
}

// PC input
document.addEventListener('keydown', (e) => { keys[e.code] = true; });
document.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
});
document.addEventListener('mousemove', (e) => {
  if (!locked || inVR) return;
  yaw -= e.movementX * 0.0022;
  pitch -= e.movementY * 0.0022;
  pitch = Math.max(-1.45, Math.min(1.45, pitch));
  player.rotation.y = yaw;
  camera.rotation.x = pitch;
});
renderer.domElement.addEventListener('mousedown', (e) => {
  if (!started || inVR) return;
  if (!locked) {
    lockPointer();
    return;
  }
  if (e.button === 0) startPCSwing();
});

function updatePlayerPC(dt) {
  if (inVR || !started) return;
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const move = new THREE.Vector3();
  if (keys.KeyW || keys.ArrowUp) move.add(fwd);
  if (keys.KeyS || keys.ArrowDown) move.sub(fwd);
  if (keys.KeyD || keys.ArrowRight) move.add(right);
  if (keys.KeyA || keys.ArrowLeft) move.sub(right);
  if (move.lengthSq() > 0) {
    move.normalize();
    const sp = (keys.ShiftLeft || keys.ShiftRight) ? 6.5 : 4.2;
    player.position.addScaledVector(move, sp * dt);
    const r = Math.hypot(player.position.x, player.position.z);
    if (r > ARENA_R - 0.8) { player.position.x *= (ARENA_R - 0.8) / r; player.position.z *= (ARENA_R - 0.8) / r; }
  }
}

function updatePlayerVR(dt) {
  if (!inVR) return;
  const session = renderer.xr.getSession();
  if (!session) return;
  const xrCam = renderer.xr.getCamera();
  const dir = new THREE.Vector3();
  xrCam.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 0.0001) return;
  dir.normalize();
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0));
  let mx = 0, mz = 0;
  for (const src of session.inputSources) {
    if (!src.gamepad || !src.handedness || src.handedness === 'none') continue;
    const ax = src.gamepad.axes;
    if (ax.length >= 4) {
      // use left stick if identifiable, else any stick
      mx += ax[2] || 0;
      mz += ax[3] || 0;
    }
  }
  mx = Math.max(-1, Math.min(1, mx));
  mz = Math.max(-1, Math.min(1, mz));
  if (Math.abs(mx) > 0.15 || Math.abs(mz) > 0.15) {
    const sp = 3.2;
    player.position.addScaledVector(dir, -mz * sp * dt);
    player.position.addScaledVector(right, mx * sp * dt);
    const r = Math.hypot(player.position.x, player.position.z);
    if (r > ARENA_R - 0.8) { player.position.x *= (ARENA_R - 0.8) / r; player.position.z *= (ARENA_R - 0.8) / r; }
  }
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();

function loop() {
  const dt = Math.min(0.05, clock.getDelta());
  updatePlayerPC(dt);
  updatePlayerVR(dt);
  if (!inVR) updatePCWeapon(dt);
  updateVRWeapons(dt);
  for (const h of humans) updateHuman(h, dt);
  updateGore(dt);
  if (respawnTimer > 0) {
    respawnTimer -= dt;
    if (respawnTimer <= 0) {
      respawnTimer = -1;
      for (const h of humans) scene.remove(h.group);
      humans.length = 0;
      spawnWave(true);
    }
  }
  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

detectVR();
