/* 3D hex grid background for the inner pages.
   A near-black honeycomb of small beveled tiles with a soft light in the middle, like brushed carbon.
   Cards, buttons, links, and text get the cursor first: the grid only reacts when the pointer is over
   empty background, where nearby tiles lift slightly and glow softly. Falls back to the flat grid without WebGL. */
import * as THREE from './vendor/three.module.min.js';

const cv = document.querySelector('.bg-fx');
const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fallback = () => { if (window.startHex2D) window.startHex2D(); };

let renderer = null;
if (cv && !window.__hex2d) {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { renderer = null; }
}
if (cv && !renderer) fallback();
if (renderer) { window.__hex3d = true; start(renderer); }

/* anything here owns the cursor, so the background stays calm underneath it */
const FOCUS = '.panel,a,button,input,summary,details,.island,.tag,.mtag,.memo-toolbar,.memo-filters,.memo-status,p,h1,h2,h3,h4,li,.eyebrow,.hero-kicker,.hero-line,.lead,.cv-head,img,figure,table,.doc-lead,.doc-stat,.doc-byline,footer';

function start(renderer) {
  const root = document.documentElement;
  const isLight = () => root.getAttribute('data-theme') === 'light';
  const small = () => innerWidth < 700;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small() ? 1.25 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const DIST = 30;
  camera.position.set(0, 0, DIST);
  const group = new THREE.Group();
  group.rotation.x = -0.1;             // barely tipped, so it reads as a surface with a little depth
  scene.add(group);

  const amb = new THREE.AmbientLight(0xffffff, 0.04);
  const key = new THREE.DirectionalLight(0x9aaabb, 0.16);
  key.position.set(-4, 8, 12);
  const center = new THREE.PointLight(0xc9d4e0, 0, 0, 2);   // the soft glow in the middle of the screen
  const cursor = new THREE.PointLight(0xdfe7f0, 0, 0, 2);   // follows the mouse over empty background
  scene.add(amb, key, center, cursor);

  const glowColor = new THREE.Color(0xc9d3df);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.5 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = { value: glowColor };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGlow;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat faceUp = smoothstep(0.4, 0.95, normal.z);\ntotalEmissiveRadiance += uGlow * vGlow * mix(0.35, 1.0, faceUp);');
  };

  let mesh = null, glow = null, N = 0, CX = [], CY = [], E = null, TONE = null, R = 1, k = 1, visW = 1, visH = 1;
  const tmp = new THREE.Object3D(), col = new THREE.Color();

  function hexShape(r) {
    const s = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i - 30), x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i) s.lineTo(x, y); else s.moveTo(x, y);
    }
    s.closePath();
    return s;
  }

  function build() {
    const W = innerWidth, H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    visH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
    k = visH / H;
    R = (small() ? 15 : 19) * k;

    if (mesh) { group.remove(mesh); mesh.geometry.dispose(); mesh.dispose(); }
    const bevel = R * 0.12, depth = R * 0.5;
    const geo = new THREE.ExtrudeGeometry(hexShape(R * 0.9 - bevel), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 1 });
    geo.translate(0, 0, -depth);

    const w = Math.sqrt(3) * R, vs = 1.5 * R;
    const cols = Math.ceil(visW * 1.12 / w / 2), rows = Math.ceil(visH * 1.25 / vs / 2);
    CX = []; CY = [];
    for (let j = -rows; j <= rows; j++) for (let i = -cols; i <= cols; i++) { CX.push(i * w + ((j & 1) ? w / 2 : 0)); CY.push(j * vs); }
    N = CX.length; E = new Float32Array(N); TONE = new Float32Array(N);
    for (let i = 0; i < N; i++) { const r = Math.random(); TONE[i] = r < 0.08 ? 0.75 + Math.random() * 0.25 : Math.random() * 0.45; }

    glow = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    glow.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aGlow', glow);
    mesh = new THREE.InstancedMesh(geo, mat, N);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    theme();
    write(performance.now());
  }

  function theme() {
    const L = isLight();
    scene.background = new THREE.Color(L ? 0xb4bcc5 : 0x040405);
    const tm = L ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    if (renderer.toneMapping !== tm) { renderer.toneMapping = tm; mat.needsUpdate = true; }
    mat.roughness = L ? 0.75 : 0.42; mat.metalness = L ? 0.0 : 0.5;
    amb.intensity = L ? 2.85 : 0.04;
    key.intensity = L ? 0.0 : 0.05;
    glowColor.set(L ? 0xffffff : 0xc9d3df);
    renderer.toneMappingExposure = L ? 1.0 : 0.9;
    const cp = group.localToWorld(new THREE.Vector3(-visW * 0.06, visH * 0.06, R * 46));
    center.position.copy(cp);
    center.intensity = (L ? 0.0 : 1.0) * (R * R) * 2600;
    if (!mesh) return;
    for (let i = 0; i < N; i++) {
      const t = TONE[i];
      if (L) col.setRGB(0.80 + t * 0.04, 0.82 + t * 0.04, 0.85 + t * 0.04);
      else col.setRGB(0.03 + t * 0.045, 0.033 + t * 0.047, 0.038 + t * 0.05);
      mesh.setColorAt(i, col);
    }
    mesh.instanceColor.needsUpdate = true;
  }

  /* pointer to grid coordinates */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), plane = new THREE.Plane();
  let px = -1e4, py = -1e4, free = false, focusK = 0, lastMove = 0;
  const waves = [];
  function toGrid(cxp, cyp) {
    ndc.set(cxp / innerWidth * 2 - 1, -(cyp / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    group.updateMatrixWorld();
    plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1).applyQuaternion(group.quaternion), group.position);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return group.worldToLocal(hit.clone());
  }
  const onBackground = (t) => !(t && t.closest && t.closest(FOCUS));
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; free = onBackground(e.target); lastMove = performance.now(); wake(); }, { passive: true });
  document.addEventListener('pointerleave', () => { px = py = -1e4; free = false; });
  addEventListener('pointerdown', (e) => {
    px = e.clientX; py = e.clientY; free = onBackground(e.target); lastMove = performance.now();
    if (!rm && free) {
      const g = toGrid(e.clientX, e.clientY);
      if (g) { waves.push({ x: g.x, y: g.y, t0: performance.now() }); if (waves.length > 3) waves.shift(); }
    }
    wake();
  }, { passive: true });

  /* simulation + draw */
  let lastT = 0, nextTw = 0, sx = null, sy = null;
  function write(t) {
    const dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    const L = isLight();
    focusK += ((free && px > -9e3 ? 1 : 0) - focusK) * Math.min(1, dt / (free ? 140 : 90));
    let target = px > -9e3 ? toGrid(px, py) : null;
    if (target) {
      if (sx === null || rm) { sx = target.x; sy = target.y; }
      else { const f = Math.min(1, dt / 50); sx += (target.x - sx) * f; sy += (target.y - sy) * f; }
    } else { sx = sy = null; }

    const decay = rm ? 0 : Math.pow(0.02, dt / 1000), reach = R * 3.4;
    for (let q = waves.length - 1; q >= 0; q--) if (t - waves[q].t0 > 1400) waves.splice(q, 1);
    let maxE = 0;
    for (let i = 0; i < N; i++) {
      let e = E[i] * decay;
      const x = CX[i], y = CY[i];
      if (sx !== null && focusK > 0.01) { const dx = x - sx, dy = y - sy, d = Math.sqrt(dx * dx + dy * dy); if (d < reach) { let h = 1 - d / reach; h = h * h * (3 - 2 * h) * focusK; if (h > e) e = h; } }
      for (let q = 0; q < waves.length; q++) {
        const wv = waves[q], age = (t - wv.t0) / 1000, Rr = age * 640 * k, dx = x - wv.x, dy = y - wv.y, dd = Math.abs(Math.sqrt(dx * dx + dy * dy) - Rr);
        if (dd < R * 1.4) { const v = (1 - dd / (R * 1.4)) * 0.4 * (1 - age / 1.4); if (v > e) e = v; }
      }
      E[i] = e; if (e > maxE) maxE = e;
      tmp.position.set(x, y, rm ? 0 : e * R * 0.45); tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
      glow.array[i] = Math.pow(e, 1.8) * (L ? 0.28 : 0.22);
    }
    if (!rm && t > nextTw) {
      nextTw = t + 300 + Math.random() * 500;
      const r = (Math.random() * N) | 0; if (E[r] < 0.25) E[r] = 0.32 + Math.random() * 0.2;
    }
    mesh.instanceMatrix.needsUpdate = true; glow.needsUpdate = true;

    if (sx !== null) {
      cursor.position.copy(group.localToWorld(new THREE.Vector3(sx, sy, R * 4.2)));
      cursor.intensity = focusK * (L ? 0.2 : 0.5) * (R * R) * 26;
    } else cursor.intensity = 0;

    renderer.render(scene, camera);
    return maxE > 0.5 || waves.length > 0 || t - lastMove < 600 || (focusK > 0.02 && focusK < 0.98);
  }

  let awake = false, timer = 0;
  function loop(t) {
    if (document.hidden) { awake = false; return; }
    const hot = write(t);
    if (hot) requestAnimationFrame(loop);
    else if (!rm) timer = setTimeout(() => requestAnimationFrame(loop), 60);
    else awake = false;
  }
  function wake() { if (!awake) { awake = true; clearTimeout(timer); lastT = 0; requestAnimationFrame(loop); } }

  build();
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { build(); wake(); }, 120); });
  document.addEventListener('themechange', () => { theme(); wake(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); awake = false; });
  if (rm) write(performance.now()); else wake();
}
