// Navalha 3D modelada em código: lâmina côncava, cabo de tartaruga e pinos de latão.
import * as THREE from 'three';
const { PI, sin, cos, sqrt, abs, min, max, pow } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Superfície fechada: percorre x e, em cada corte, contorna a seção frente e verso.
function casca(nx, nt, perfil) {
  const pos = [], uv = [], idx = [], R = nt * 2;
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, p = perfil(u);
    for (let k = 0; k <= R; k++) {
      const frente = k <= nt, t0 = frente ? k / nt : (R - k) / nt;
      const t = .5 - .5 * cos(PI * t0);
      pos.push(p.x, lerp(p.topo, p.base, t), (frente ? 1 : -1) * p.esp(t));
      uv.push(u, frente ? 1 - t * .5 : .5 - t * .5);
    }
  }
  const L = R + 1;
  for (let i = 0; i < nx; i++) for (let k = 0; k < R; k++) {
    const a = i * L + k, b = a + L;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function lamina() {
  const A = -.95, B = 3.85;
  const g = casca(260, 26, u => {
    const x = lerp(A, B, u), ombro = ss(.95, 1.25, x);
    const rabo = ss(-.1, -.95, x);
    let topo = lerp(.13, .2, ombro) + rabo * .42, base = lerp(-.13, -.56, ombro) + rabo * .5;
    const ini = min(1, (x - A) / .12), fim = min(1, (B - x) / .34);
    const meio = (topo + base) / 2;
    if (ini < 1) { const k = sqrt(1 - pow(1 - ini, 2)); topo = lerp(meio, topo, k); base = lerp(meio, base, k); }
    if (fim < 1) { const k = sqrt(max(0, 1 - pow(1 - fim, 2))); topo = lerp(base + .12, topo, k); base = lerp(base + .12, base, min(1, k * 1.3)); }
    const T = .085;
    return { x, topo, base, esp: t => {
      const haste = T * pow(max(0, 1 - pow(abs(2 * t - 1), 3)), .5);
      const c = t < .1 ? sqrt(1 - pow(1 - t / .1, 2)) : .05 + .95 * pow(1 - (t - .1) / .9, 2.1);
      return lerp(haste, T * c * (t > .985 ? 0 : 1), ombro) * min(1, max(.02, sqrt(max(0, min(ini, fim * 1.6)))));
    } };
  });
  const arte = tela(2048, 512, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .035})`; c.fillRect(Math.random() * w, 0, 1, h); }
    c.fillStyle = '#3a3d3b'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '92px Anton, Impact, sans-serif'; c.fillText('SEU NONATO', w * .7, h * .235);
    c.fillRect(w * .575, h * .345, w * .25, 3);
  });
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xdfe5e2, map: arte, metalness: 1, roughness: .17, clearcoat: .4, clearcoatRoughness: .1, side: THREE.DoubleSide }));
}
function cabo() {
  const G = new THREE.Group(), L = 4.15;
  const tart = tela(1024, 512, (c, w, h) => {
    c.fillStyle = '#9a4a12'; c.fillRect(0, 0, w, h);
    const cores = ['#c9701f', '#2a0f05', '#4a1c08', '#e08a2c', '#180804'];
    for (let i = 0; i < 190; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 14 + Math.random() * 70, g = c.createRadialGradient(x, y, 0, x, y, r);
      const cor = cores[i % 5]; g.addColorStop(0, cor); g.addColorStop(.55, cor + 'b0'); g.addColorStop(1, cor + '00');
      c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1.9, .8); c.translate(-x, -y); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
    }
  });
  const mat = new THREE.MeshPhysicalMaterial({ map: tart, roughness: .28, clearcoat: 1, clearcoatRoughness: .04, side: THREE.DoubleSide });
  const eixo = x => -.34 * sin(PI * min(1, max(0, x / L))) - .1 * max(0, x) / L;
  for (const z of [-1, 1]) {
    const g = casca(120, 16, u => {
      const x = lerp(-.24, L, u), y = eixo(x), a = min(1, u / .05), b = min(1, (1 - u) / .06);
      const k = sqrt(max(0, 1 - pow(1 - min(a, b), 2))), alt = (.2 + .075 * sin(PI * u)) * k;
      return { x, topo: y + alt, base: y - alt, esp: t => .055 * k * pow(max(0, 1 - pow(abs(2 * t - 1), 2.6)), .5) };
    });
    const m = new THREE.Mesh(g, mat); m.position.z = z * .15; G.add(m);
  }
  const latao = new THREE.MeshStandardMaterial({ color: 0xe0a85a, metalness: 1, roughness: .2 });
  for (const x of [0, 2.2, L - .25]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .5, 24), latao); p.rotation.x = PI / 2; p.position.set(x, eixo(x), 0); G.add(p);
    for (const z of [-1, 1]) { const d = new THREE.Mesh(new THREE.SphereGeometry(.082, 32, 16), latao); d.scale.z = .4; d.position.set(x, eixo(x), z * .208); G.add(d); }
  }
  return G;
}
function estudio(r) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x050a08);
  const luz = (cor, f, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  luz('#fff4e2', 13, 9, 1.3, 0, 7, 3); luz('#ff9a4a', 9, 1.6, 9, -8, 1, 2); luz('#bfe8d8', 5, 2, 8, 8, 0, 3);
  luz('#ffffff', 5, 7, .5, 2, 1.5, 9); luz('#ff8a3a', 5, 8, 1, 0, -7, 2); luz('#dff5ec', 2, 4, 4, -3, 4, 8);
  luz('#dbe8e1', 1.5, 9, 9, -8, -4, 5); luz('#e6efe9', .75, 16, 7, 0, 3, 11); luz('#c9d6cf', .4, 16, 6, 0, -4, 11); luz('#ffffff', 2.6, 1.2, 9, 5, 1, 9);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .015).texture; p.dispose(); return t;
}

export function criarNavalha(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 60); cam.position.z = 12;
  cena.environment = estudio(r);
  const sol = new THREE.DirectionalLight(0xffe2bd, 2.2); sol.position.set(-3, 5, 6); cena.add(sol);
  const G = new THREE.Group(), C = cabo(); G.add(lamina(), C);
  const base = new THREE.Group(); base.add(G); cena.add(base);
  let W = 1, H = 1, larg = 1, esc = 1;
  const alt = 2 * 12 * Math.tan(14 * PI / 180);
  const medir = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    r.setPixelRatio(min(devicePixelRatio, W < 700 ? 1.6 : 1.75)); r.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix(); larg = alt * cam.aspect; esc = min(1.05, max(.46, larg / 10.2));
  };
  medir();
  const rato = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { rato.x = e.clientX / innerWidth - .5; rato.y = e.clientY / innerHeight - .5; }, { passive: true });
  return { medir, desenhar(p, t, entrada = 1) {
    rato.sx += (rato.x - rato.sx) * .06; rato.sy += (rato.y - rato.sy) * .06;
    const pe = larg < alt, corte = Math.atan2(.24 * alt, larg);
    const abre = ss(0, .34, p), alinha = ss(.2, .42, p), voa = pow(ss(.4, .66, p), 1.5), solto = 1 - alinha;
    // Abertura do cabo: meio aberta no início, reta na hora do corte.
    C.rotation.z = -lerp(lerp(.15, 1.75, entrada), PI * .985, abre);
    const x0 = pe ? -.15 : larg * .07, y0 = pe ? -.1 : .55;
    base.position.set(
      lerp(x0, -larg * .1, alinha) + voa * (larg + 9 * esc),
      lerp(y0, 0, alinha) + (lerp(0, -larg * .1, alinha) + voa * (larg + 9 * esc)) * Math.tan(corte) * alinha + sin(t * .8) * .06 * solto,
      lerp(0, 1.2, sin(PI * abre) * .8));
    base.scale.setScalar(esc * lerp(1, 1.15, alinha));
    base.rotation.set(
      (.28 + rato.sy * .5 + sin(t * .5) * .06) * solto + .12 * alinha,
      (-.5 + rato.sx * .8 + sin(t * .37) * .12) * solto + sin(PI * abre) * 1.1,
      lerp(pe ? .95 : .5, corte, alinha) - (1 - entrada) * 1.2);
    r.render(cena, cam);
  } };
}
