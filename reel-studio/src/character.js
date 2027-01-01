// A blocky character from one settings file (characters/<name>.json). Front is +z, one unit is about one stud, height about 5.4.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const HEAD = [.76, .68, .70], R = .30;                      // half sizes of the head, and how round its edges are

// ---------------------------------------------------------------- faces
/** Every face is these numbers. The names match references/acting.md */
export const MOODS = {
  relaxed: { eye: [.86, .86], lower: 0, pupil: 1, browIn: 0, browOut: 0, corners: .15, smirk: 0, open: 0, sweat: 0 },
  bored: { eye: [.50, .50], lower: .05, pupil: .95, browIn: -.1, browOut: 0, corners: -.05, smirk: 0, open: 0, sweat: 0 },
  cocky: { eye: [.66, .72], lower: .28, pupil: 1, browIn: -.35, browOut: .25, corners: .35, smirk: .95, open: 0, sweat: 0 },
  laugh: { eye: [.62, .62], lower: .75, pupil: .85, browIn: .30, browOut: .60, corners: 1, smirk: 0, open: .85, sweat: 0 },
  cold: { eye: [.52, .52], lower: .10, pupil: .85, browIn: -.15, browOut: .15, corners: -.35, smirk: 0, open: 0, sweat: 0 },
  rage: { eye: [.92, .92], lower: .35, pupil: .62, browIn: -1, browOut: .55, corners: -.30, smirk: 0, open: .85, sweat: 0 },
  fear: { eye: [1.32, 1.32], lower: 0, pupil: .34, browIn: 1, browOut: -.35, corners: -.75, smirk: 0, open: .34, sweat: 1 },
  shock: { eye: [1.28, 1.28], lower: 0, pupil: .50, browIn: .85, browOut: .75, corners: -.10, smirk: 0, open: .85, sweat: .35 },
  regret: { eye: [1.12, 1.12], lower: 0, pupil: 1.10, browIn: 1, browOut: -.60, corners: -.55, smirk: 0, open: .10, sweat: .50 },
  closed: { eye: [0, 0], lower: 0, pupil: 1, browIn: 0, browOut: 0, corners: .10, smirk: 0, open: 0, sweat: 0 },
};
export const mixFace = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => v + (b[n][i] - v) * k) : a[n] + (b[n] - a[n]) * k]));

const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
function drawFace(g, f, c) {
  g.clearRect(0, 0, 512, 512); g.lineCap = g.lineJoin = 'round';
  const ink = '#1a1216', look = f.look || [0, 0], W = { round: 52, sleepy: 54, sharp: 58, dots: 20 }[c.eyeShape] || 52, H = { round: 68, sleepy: 58, sharp: 56, dots: 30 }[c.eyeShape] || 68, gap = c.eyeGap || 112;
  if (c.blush) for (const s of [-1, 1]) { const q = g.createRadialGradient(256 + s * 158, 334, 2, 256 + s * 158, 334, 46); q.addColorStop(0, c.blush); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = .55; g.fillStyle = q; g.fillRect(256 + s * 158 - 50, 280, 100, 100); g.globalAlpha = 1; }
  if (c.freckles) { g.fillStyle = 'rgba(120,60,40,.45)'; for (const s of [-1, 1]) for (const [x, y] of [[92, 322], [112, 336], [134, 320]]) { g.beginPath(); g.arc(256 + s * x, y, 5, 0, 7); g.fill(); } }
  for (const s of [-1, 1]) {
    const open = f.eye[s < 0 ? 0 : 1], x = 256 + s * gap, y = 258;
    if (open < .08) { g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(x - W, y + 2); g.quadraticCurveTo(x, y + 24, x + W, y + 2); if (c.lashes) { g.moveTo(x + s * W, y + 2); g.lineTo(x + s * (W + 16), y - 8); } g.stroke(); }
    else {
      const top = y - H * Math.min(1, open) * (open > 1 ? open : 1), full = y - H, bot = y + H * (1 - f.lower * .75), lidY = open > 1 ? top : full + (y + H * .55 - full) * (1 - open), h2 = H * Math.max(1, open);
      const tilt = c.eyeShape === 'sharp' ? s * .10 : 0; g.save(); g.translate(x, y); g.rotate(tilt); g.translate(-x, -y);
      const shape = () => { g.beginPath(); g.ellipse(x, y, W, h2, 0, 0, 7); };
      g.save(); g.beginPath(); g.rect(x - 90, lidY, 180, bot - lidY); g.clip(); shape(); g.fillStyle = c.eyeShape === 'dots' ? ink : '#fbfbff'; g.fill();
      if (c.eyeShape !== 'dots') {
        shape(); g.clip(); g.fillStyle = 'rgba(40,40,90,.20)'; g.fillRect(x - 90, lidY, 180, 16);
        const ix = x + look[0] * 20 - s * 3, iy = y + 4 + look[1] * 20, r = W * .80, q = g.createLinearGradient(0, iy - r, 0, iy + r); q.addColorStop(0, shade(c.eyes, .55)); q.addColorStop(.55, c.eyes); q.addColorStop(1, shade(c.eyes, 1.7));
        g.fillStyle = shade(c.eyes, .35); g.beginPath(); g.ellipse(ix, iy, r, r * 1.16, 0, 0, 7); g.fill(); g.fillStyle = q; g.beginPath(); g.ellipse(ix, iy, r - 5, r * 1.16 - 5, 0, 0, 7); g.fill();
        g.fillStyle = '#0d0a12'; g.beginPath(); g.ellipse(ix, iy, r * .50 * f.pupil, r * .62 * f.pupil, 0, 0, 7); g.fill();
      }
      g.fillStyle = '#fff'; const k = W / 46; g.beginPath(); g.ellipse(x + look[0] * 16 + 11 * k, y - 14 * k + look[1] * 14, 9 * k, 11 * k, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + look[0] * 16 - 10 * k, y + 18 * k + look[1] * 14, 5 * k, 0, 7); g.fill(); g.restore();
      // upper lid line, thick and dark; it is what makes the eye read from far away
      if (c.eyeShape !== 'dots') { const u = clamp((lidY - (y - h2)) / (2 * h2)), hw = W * Math.sqrt(Math.max(.05, 1 - (1 - 2 * u) ** 2)) + 7; g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.moveTo(x - hw, lidY + 7 + (u < .2 ? 14 : 0)); g.quadraticCurveTo(x, lidY - 5 - (u < .2 ? 7 : 0), x + hw, lidY + 7 + (u < .2 ? 14 : 0)); if (c.lashes) { g.moveTo(x + s * hw, lidY + 9); g.lineTo(x + s * (hw + 17), lidY - 6); } g.stroke(); }
      if (f.lower > .15 && c.eyeShape !== 'dots') { g.strokeStyle = 'rgba(70,35,35,.6)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - W * .75, bot + 2); g.quadraticCurveTo(x, bot - 8 * f.lower, x + W * .75, bot + 2); g.stroke(); }
      g.restore();
    }
    // brow: inner end near the nose, outer end near the ear
    const bi = [x - s * 46, 158 - f.browIn * 24], bo = [x + s * 54, 158 - f.browOut * 22], t = c.browThick || 13; g.strokeStyle = c.brows; g.lineWidth = t; g.beginPath(); g.moveTo(...bi); g.quadraticCurveTo(x, (bi[1] + bo[1]) / 2 - 9, ...bo); g.stroke();
  }
  const x = 256, y = 366, o = clamp(f.open, 0, 1.15), w = 52 - o * 2, c1 = f.corners * 16, sm = f.smirk * 16;
  if (o > .06) { const h = 8 + o * 44; const p = new Path2D(); p.moveTo(x - w, y - c1 * .7); p.quadraticCurveTo(x, y - h * .5 - c1 * .1, x + w, y - c1 * .7 - sm * .5); p.quadraticCurveTo(x + w * .8, y + h * 1.25, x, y + h * 1.3); p.quadraticCurveTo(x - w * .8, y + h * 1.25, x - w, y - c1 * .7); p.closePath(); g.save(); g.fillStyle = '#4a1418'; g.fill(p); g.clip(p); g.fillStyle = '#fff'; g.fillRect(x - w, y - h * .6 - 10, 2 * w, h * .42 + 8); g.fillStyle = '#d8606c'; g.beginPath(); g.ellipse(x, y + h * 1.25, w * .7, h * .55, 0, 0, 7); g.fill(); g.restore(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke(p); }
  else { g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 42, y - c1); g.bezierCurveTo(x - 16, y + c1 * .9, x + 16, y + c1 * .9, x + 42, y - c1 - sm); g.stroke(); }
  if (c.mark) { g.font = '64px sans-serif'; g.textAlign = 'center'; g.fillText(c.mark, 256 + 150, 350); }
  if (f.sweat > .05) { g.globalAlpha = clamp(f.sweat * 1.4); g.fillStyle = '#8fd0ff'; g.strokeStyle = '#4b97d6'; g.lineWidth = 4; g.beginPath(); g.moveTo(444, 150); g.quadraticCurveTo(470, 196, 446, 206); g.quadraticCurveTo(420, 200, 444, 150); g.fill(); g.stroke(); g.globalAlpha = 1; }
}

// ---------------------------------------------------------------- shapes
const canvas = (w, h, f, repeat) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; };
/** grey patterns: they are multiplied with the colour */
const PATTERN = {
  knit: [[3, 3], (g) => { g.fillStyle = '#777'; g.fillRect(0, 0, 128, 128); for (let y = -1; y < 8; y++) for (let x = 0; x < 6; x++) for (const s of [-1, 1]) { g.save(); g.translate(x * 21.33 + 10.6 + s * 5, y * 18.3 + 9); g.rotate(s * .5); const q = g.createLinearGradient(-5, 0, 5, 0); q.addColorStop(0, '#9a9a9a'); q.addColorStop(.5, '#fff'); q.addColorStop(1, '#8a8a8a'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 5.4, 11.5, 0, 0, 7); g.fill(); g.restore(); } }],
  stripes: [[1, 2.5], (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 128, 58); }],
  check: [[2, 2], (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(0, 0, 128, 58); g.fillRect(0, 0, 58, 128); }],
  denim: [[2, 2], (g) => { g.fillStyle = '#eee'; g.fillRect(0, 0, 128, 128); for (let i = -128; i < 128; i += 4) { g.strokeStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); } }],
};
/** one lock of hair through some points: wide at the root, sharp at the tip */
function lock(out, pts, w, t) {
  const cv = new THREE.CatmullRomCurve3(pts), n = 9, m = 6, base = out.p.length / 3, mid = V(0, .05, -.05);
  for (let i = 0; i <= n; i++) { const u = i / n, c = cv.getPoint(u), T = cv.getTangent(u).normalize(), away = c.clone().sub(mid).normalize(), side = T.clone().cross(away).normalize(), up = side.clone().cross(T).normalize(), k = Math.pow(1 - u, .62) * (.72 + .55 * Math.sin(Math.PI * Math.min(1, u * 1.3 + .1)));
    for (let j = 0; j < m; j++) { const a = j / m * 6.2832, v = c.clone().addScaledVector(side, Math.cos(a) * w * k).addScaledVector(up, Math.sin(a) * t * k); out.p.push(v.x, v.y, v.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * m + j, b = base + i * m + (j + 1) % m; out.i.push(a, a + m, b, b, a + m, b + m); }
}
const close = (out) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); g.setIndex(out.i); g.computeVertexNormals(); return g; };
/** a bat wing: root at 0,0, going out to +x and up */
function wing(w, h, d) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.10, .55, .62, 1); s.quadraticCurveTo(.66, .62, 1, .22); s.quadraticCurveTo(.84, .30, .78, -.02); s.quadraticCurveTo(.62, .20, .50, -.26); s.quadraticCurveTo(.40, .08, .24, -.20); s.quadraticCurveTo(.16, .02, 0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -.5); g.scale(w, h, d); return g; }
const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const DEFAULT = { skin: '#f2cdb8', hair: { style: 'spiky', color: '#2b2f4a' }, face: {}, top: { color: '#3b6fd4' }, bottom: { color: '#2a2f45' }, shoes: { color: '#e9ecf5' }, aura: '#7fb4ff', extras: [] };
export const HAIR = ['none', 'short', 'spiky', 'bowl', 'curtain', 'swept', 'slick', 'long', 'ponytail', 'twintails', 'buns', 'curly'];
export const HATS = ['none', 'cap', 'beanie', 'beret', 'newsboy', 'headband', 'crown', 'headphones', 'horns', 'cat-ears', 'halo'];
export const SHAPES = ['box', 'ball', 'stick', 'cone', 'ring', 'sign', 'wing'];
export const PARTS = ['head', 'body', 'left-hand', 'right-hand', 'left-arm', 'right-arm', 'left-leg', 'right-leg', 'ground'];

/** hair combed back in one piece, with the lines of the comb. r = [width, height, depth] */
function slick(r, n = 9) { const g = new THREE.SphereGeometry(1, 120, 60), p = g.attributes.position, sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, box = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.atan2(x, y + .12), q = 1 + .075 * (Math.abs(Math.sin(f * n)) - .6) * (1 - z ** 6); p.setXYZ(i, box(x, .82) * r[0] * q, (y > 0 ? y : y * (.30 + .75 * sm(.45, -.20, z))) * r[1] * q, box(z, .86) * r[2]); } g.computeVertexNormals(); return g; }
/** a soft band around the front of the head, a little higher in the middle */
function band(rx, rz, hh, fat) { const g = new THREE.PlaneGeometry(1, 1, 60, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) * 4.5, v = p.getY(i) * 2, s = Math.sin(a), c = Math.cos(a), b = fat * Math.sqrt(Math.max(0, 1 - v ** 4)); p.setXYZ(i, Math.sign(s) * Math.abs(s) ** .72 * (rx + b), v * hh + .13 * Math.max(0, c) ** 2 - .05, Math.sign(c) * Math.abs(c) ** .72 * (rz + b)); } g.computeVertexNormals(); return g; }

export class Character {
  constructor(name, spec) {
    const S = this.spec = { ...DEFAULT, ...spec }; for (const k of ['hair', 'face', 'top', 'bottom', 'shoes']) S[k] = { ...DEFAULT[k], ...(spec[k] || {}) };
    S.face = { eyes: '#3f7fe0', brows: shade(S.hair.color, .7), eyeShape: 'round', ...S.face };
    this.name = name; this.id = Character.count = (Character.count || 0) % 250 + 1; this.rim = { value: .25 }; this.rimC = { value: new THREE.Color(S.aura) }; this.glow = { value: 0 }; this.time = { value: 0 };
    const G = () => new THREE.Group(), add = (p, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); p.add(o); return o; };
    this.root = G(); this.size = Math.min(1.4, Math.max(.5, S.size || 1)); this.root.scale.setScalar(this.size); this.hips = add(this.root, G(), 0, 2.02, 0); this.spine = add(this.hips, G()); this.neck = add(this.spine, G(), 0, 2.02, 0); this.head = add(this.neck, G(), 0, HEAD[1] + .02, 0);
    this.arm = {}; this.leg = {};
    const skin = this.paint(S.skin, { roughness: .55 }), top = this.paint(S.top.color, { pattern: S.top.pattern }), sleeve = this.paint(S.top.sleeves || S.top.color, { pattern: S.top.pattern }), cuff = this.paint(S.top.cuffs || shade(S.top.sleeves || S.top.color, .6)), hand = S.hands ? this.paint(S.hands) : skin, pants = this.paint(S.bottom.color, { pattern: S.bottom.pattern }), shoe = this.paint(S.shoes.color), sole = this.paint(S.shoes.sole || shade(S.shoes.color, .5));
    const B = (p, w, h, d, r, m, x = 0, y = 0, z = 0) => add(p, this.mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2, h / 2, d / 2)), m), x, y, z);
    B(this.spine, 1.96, 2.02, 1.06, .16, top, 0, 1.01); B(this.hips, 1.98, .34, 1.08, .12, S.belt ? this.paint(S.belt) : pants, 0, .06);
    if (S.top.hem) B(this.spine, 2.02, .22, 1.12, .1, this.paint(S.top.hem), 0, .2);
    if (S.top.logo) { const t = canvas(256, 256, (g) => { g.font = '900 150px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = S.top.logoColor || '#fff'; g.fillText(S.top.logo, 128, 136); }), o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .7 })); add(this.spine, o, 0, 1.12, .536); }
    if (S.top.jacket) B(this.spine, 1.9, 1.98, .16, .07, this.paint(S.top.jacket), 0, 1.0, -.52);
    if (S.top.jacket) for (const s of [-1, 1]) { B(this.spine, .62, 1.98, 1.20, .14, this.paint(S.top.jacket), s * .72, 1.0); B(this.spine, .16, 1.3, .08, .04, this.paint(shade(S.top.jacket, 1.35)), s * .46, 1.2, .61).rotation.z = s * .14; }
    if (S.bag) { const m = this.paint(S.bag, { roughness: .45 }), st = this.paint(shade(S.bag, .7)); const a = B(this.spine, .17, 2.75, .05, .02, st, .02, 1.12, .545); a.rotation.z = -.72; const b = B(this.spine, .17, 2.75, .05, .02, st, .02, 1.12, -.545); b.rotation.z = -.72; B(this.spine, .86, .74, .36, .1, m, -.80, .12, .62); B(this.spine, .88, .36, .40, .1, st, -.80, .34, .63); B(this.spine, .1, .12, .05, .02, this.paint('#d9c48a', { metalness: .6, roughness: .3 }), -.80, .18, .84); }
    if (S.scarf) { const sc = S.scarf.color ? S.scarf : { color: S.scarf }, m = this.paint(sc.color, { pattern: 'knit' }), o = this.mesh(new THREE.TorusGeometry(.66, .24, 12, 28), m); o.rotation.x = Math.PI / 2; o.scale.set(1.1, .86, 1); add(this.spine, o, 0, 2.02, .02); if (sc.point) { const sh = new THREE.Shape(); sh.moveTo(-.66, 0); sh.quadraticCurveTo(0, -.10, .66, 0); sh.lineTo(.05, -1.0); sh.quadraticCurveTo(0, -1.06, -.05, -1.0); sh.lineTo(-.66, 0); add(this.spine, this.mesh(new THREE.ExtrudeGeometry(sh, { depth: .05, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }), m), 0, 1.96, .55); } if (sc.knot) { const w = this.paint(sc.knot), k = add(this.spine, G(), .62, 1.90, .78); B(k, .2, .2, .18, .09, w); for (const t of [-1, 1]) { B(k, .11, .42, .09, .05, w, t * .10, -.22).rotation.z = t * .42; B(k, .11, .24, .09, .05, w, t * .12, .10).rotation.z = -t * .95; } } if (sc.tail !== false && !sc.point) { this.tail = add(this.spine, G(), .34, 1.95, .62); B(this.tail, .42, 1.1, .14, .06, m, 0, -.5, 0); } }
    if (S.hood) { const m = this.paint(S.hood), o = this.mesh(new THREE.TorusGeometry(.62, .30, 12, 24, Math.PI * 1.25), m); o.rotation.set(Math.PI / 2 - .35, 0, -Math.PI * .125 + Math.PI); o.scale.set(1.15, 1, 1.1); add(this.spine, o, 0, 2.0, -.12); }
    for (const s of [-1, 1]) {
      const up = add(this.spine, G(), s * 1.46, 1.72, 0), low = add(up, G(), 0, -.92, 0); this.arm[s] = { up, low };
      if (S.top.puffy) { B(up, 1.22, 1.36, 1.24, .5, sleeve, s * .06, -.34); if (!S.top.short) B(low, 1.14, 1.02, 1.14, .42, sleeve, s * .03, -.18); } B(up, .92, 1.24, .96, .24, sleeve, 0, -.32); B(low, .88, .98, .92, .2, S.top.short ? skin : sleeve, 0, -.28); if (!S.top.short) B(low, .94, .2, .98, .08, cuff, 0, -.72); else if (S.top.cuffs) B(up, 1.0, .28, 1.04, .1, cuff, 0, -.84); B(low, .84, .52, .88, .2, hand, 0, -.98);
      const th = add(this.hips, G(), s * .50, 0, 0), sh = add(th, G(), 0, -.98, 0); this.leg[s] = { up: th, low: sh };
      B(th, .95, 1.16, 1.0, .18, pants, 0, -.44); B(sh, .93, .86, .98, .16, S.bottom.short ? skin : pants, 0, -.30); if (S.straps) { const m = this.paint(S.straps, { roughness: .5 }); for (const y of [-.34, -.62]) B(th, 1.0, .12, 1.05, .04, m, 0, y); if (s > 0) B(th, .2, .5, .46, .07, m, .54, -.48); } if (S.shoes.boots) B(sh, 1.0, .66, 1.05, .16, shoe, 0, -.52, 0); if (S.shoes.fur) { const f = this.paint(S.shoes.fur, { roughness: 1 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, o = this.mesh(new THREE.IcosahedronGeometry(.19 + .03 * rnd(i), 2), f); add(sh, o, Math.cos(a) * .42, -.16 + .04 * Math.sin(i * 2.6), Math.sin(a) * .44); } } B(sh, 1.0, .44, 1.26, .16, shoe, 0, -.80, .10); B(sh, 1.04, .12, 1.32, .06, sole, 0, -.98, .10);
    }
    B(this.head, HEAD[0] * 2, HEAD[1] * 2, HEAD[2] * 2, R, skin); this.faceC = document.createElement('canvas'); this.faceC.width = this.faceC.height = 1024; this.faceG = this.faceC.getContext('2d'); this.faceT = new THREE.CanvasTexture(this.faceC); this.faceT.colorSpace = THREE.SRGBColorSpace; this.faceT.anisotropy = 8;
    const fg = new THREE.PlaneGeometry(1.44, 1.44, 28, 28), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const dx = Math.max(Math.abs(fp.getX(i)) - (HEAD[0] - R), 0), dy = Math.max(Math.abs(fp.getY(i) - .02) - (HEAD[1] - R), 0), q = Math.sqrt(Math.max(R * R - dx * dx - dy * dy, 0)); fp.setZ(i, HEAD[2] - R + q + .006); } fg.computeVertexNormals();
    this.head.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: this.faceT, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })));
    this.hair(S.hair); this.hat(S.hat); for (const e of S.extras) this.extra(e);
    // the glow: every part again, a bit bigger, drawn only outside the body. A thin bright line first, then the flames
    const layer = (bright, near, flame, op) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(S.aura).lerp(new THREE.Color('#fff'), bright).multiplyScalar(bright ? 1.25 : 1), side: THREE.BackSide, transparent: true, depthWrite: false, blending: bright ? THREE.NormalBlending : THREE.AdditiveBlending, stencilWrite: true, stencilRef: this.id, stencilFunc: THREE.NotEqualStencilFunc }); m.userData.op = op; m.customProgramCacheKey = () => `glow${near},${flame}`;
      m.onBeforeCompile = (q) => { q.uniforms.uG = this.glow; q.uniforms.uT = this.time; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float uG,uT;').replace('#include <begin_vertex>', `vec4 wp=modelMatrix*vec4(position,1.); vec3 wn=normalize(mat3(modelMatrix)*normal); float n=pow(.5+.5*sin(wp.x*9.+wp.z*7.+uT*3.)*sin(wp.x*5.-wp.z*6.-uT*11.),2.); float up=max(0.,wn.y); vec3 transformed=position+normal*uG*(${near.toFixed(3)}+${flame.toFixed(3)}*(.35+up*n*2.6));`); }; return m; };
    this.layers = [layer(.55, .026, 0, 1), layer(0, .05, .12, .8)];
    const ms = []; this.root.traverse((o) => { if (o.userData.body) ms.push(o); }); this.hulls = []; for (const o of ms) { for (const m of [].concat(o.material)) Object.assign(m, { stencilWrite: true, stencilRef: this.id, stencilZPass: THREE.ReplaceStencilOp }); this.layers.forEach((m, i) => { const h = new THREE.Mesh(o.geometry, m); h.visible = false; h.renderOrder = 3 - i; o.add(h); this.hulls.push(h); }); }
    this.setFace(MOODS.relaxed);
  }
  paint(color, { pattern, ...o } = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .68, ...o }); if (pattern && PATTERN[pattern]) m.map = canvas(128, 128, PATTERN[pattern][1], PATTERN[pattern][0]);
    m.onBeforeCompile = (q) => { q.uniforms.uRim = this.rim; q.uniforms.uRimC = this.rimC; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRim; uniform vec3 uRimC;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uRimC*uRim*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);'); }; return m;
  }
  mesh(g, m) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.body = true; return o; }
  hair(h) {
    if (!h || h.style === 'none') return; const H = this.head, m = this.paint(h.color, { roughness: .42 }), m2 = h.tip ? this.paint(h.tip, { roughness: .42 }) : m, st = h.style, vol = h.volume ?? .5, len = h.length ?? .5, under = ['cap', 'beanie', 'beret', 'newsboy'].includes(this.spec.hat?.style), fy = under ? -.16 : 0, out = { p: [], i: [] }, tips = { p: [], i: [] }, [hx, hy, hz] = HEAD;
    const side = { short: .02, spiky: -.05, bowl: -.22, curtain: -.35, swept: -.02, slick: -.16, long: -.5, ponytail: -.05, twintails: -.05, buns: -.12, curly: -.15 }[st] ?? -.1, sh = hy + .14 - side, shell = this.mesh(new RoundedBoxGeometry(hx * 2 + .18, sh, hz * 2 + .06, 5, .3), m); shell.position.set(0, hy + .14 - sh / 2, -.10); H.add(shell); const low = { short: -.2, swept: -.2, slick: -.45, bowl: -.42, curly: -.35, buns: -.3, ponytail: -.3, twintails: -.3 }[st] ?? -.5, bh = hy + .1 - low, back = this.mesh(new RoundedBoxGeometry(hx * 2 + .15, bh, hz + .12, 5, .26), m); back.position.set(0, hy + .1 - bh / 2, -hz / 2 - .16); H.add(back);
    const fr = h.fringe || { short: 'short', spiky: 'spiky', bowl: 'straight', curtain: 'split', swept: 'up', slick: 'none', long: 'split', ponytail: 'side', twintails: 'straight', buns: 'split', curly: 'none' }[st];
    if (fr !== 'none') { const N = fr === 'straight' ? 9 : 8; for (let i = 0; i < N; i++) { const u = i / (N - 1) * 2 - 1, x = u * (hx - .02), j = rnd(i + 3) - .5; let L = .40 + .1 * j, dx = 0, lift = 0;
      if (fr === 'straight') L = .44; if (fr === 'short') L = .22; if (fr === 'spiky') { L = .36 + .30 * (i % 2) + .1 * j; dx = .10 * (j > 0 ? 1 : -1); } if (fr === 'split') { L = .28 + .55 * Math.abs(u); dx = u * .26; } if (fr === 'side') { L = .30 + .26 * (u + 1) / 2; dx = .34; } if (fr === 'up') lift = .34 + .2 * vol;
      const r = V(x * .94, hy + .02, hz - .30); lock(out, lift ? [V(x, hy - .16, hz + .03), V(x * 1.02, hy + .16, hz + .12), V(x + .10, hy + lift, hz - .15), V(x + .2, hy + lift * .8, hz - .65)] : [r.setY(r.y + fy), V(x * 1.02 + dx * .3, hy + .10 + fy * 1.3, hz + (under ? -.06 : .02)), V(x * 1.03 + dx * .7, hy - L * .5 + fy * .5, hz + .12), V(x + dx, hy - L + fy * .5, hz + .07)], fr === 'straight' ? .135 : .155, .085); } }
    if (['spiky', 'short', 'curtain', 'swept', 'long'].includes(st)) { const N = st === 'spiky' ? 34 : 22; for (let i = 0; i < N; i++) { const a = i * 2.39996, z = 1 - (i + .5) / N * 1.15, r = Math.sqrt(1 - z * z), d = V(Math.cos(a) * r, z, Math.sin(a) * r); if ((d.z > .55 && d.y < .5) || (d.z < -.55 && d.y < .45) || (under && d.y > .2) || (Math.abs(d.x) > .6 && d.y < .05)) continue; const k = (st === 'spiky' ? .26 + .42 * vol : .10 + .16 * vol) * (.75 + .5 * rnd(i)), b = V(d.x * hx * 1.02, d.y * (hy + .08), d.z * hz - .06), mid = b.clone().addScaledVector(d, k * .55), e = b.clone().addScaledVector(d, k); e.y += st === 'spiky' ? .10 - .22 * (1 - vol) : -.16; e.z -= .10; lock(i % 3 ? out : tips, [b.clone().multiplyScalar(.80), b, mid, e], st === 'spiky' ? .34 : .24, .17); } }
    if (['spiky', 'curtain', 'swept', 'long', 'ponytail'].includes(st)) for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const u = (i + (r % 2) * .5) / 6.5 * 2 - 1, x = u * (hx + .02), y = hy - .02 - r * .36, z = -hz - .20 + .22 * u * u, k = .58 + .16 * rnd(i + r * 9); lock((i + r) % 4 ? out : tips, [V(x * .8, y + .14, z + .22), V(x * 1.02, y - .02, z - .04), V(x * 1.06, y - k * .6, z - .07), V(x * 1.10 + .1 * (rnd(i + r) - .5), y - k, z + (st === 'spiky' ? -.16 : -.02))], .19, .10); }
    if (st === 'slick') { const o = this.mesh(slick([hx + .24 + .1 * vol, .70 + .3 * vol, hz + .28]), m2); o.position.set(0, hy - .12, -.12); H.add(o); }
    if (st === 'curly') for (let i = 0; i < 120; i++) { const a = i * 2.39996, z = 1 - (i + .5) / 120 * 1.3, r = Math.sqrt(1 - z * z), d = V(Math.cos(a) * r, z, Math.sin(a) * r); if (d.z > .55 && d.y < .5) continue; const ring = i % 3 === 0, q = .13 + .05 * rnd(i) + .05 * vol, o = this.mesh(ring ? new THREE.TorusGeometry(q, q * .42, 8, 18, 4.6) : new THREE.IcosahedronGeometry(q, 2), m), k = ring ? .1 * vol : 0; o.position.set(d.x * (hx + .1 + k), d.y * (hy + .16 + k) + .04, d.z * (hz + .08 + k + (d.z < 0 ? .22 : 0)) - .04); o.rotation.set(rnd(i + 7) * 6, rnd(i + 9) * 6, rnd(i + 5) * 6); H.add(o); }
    const drop = .5 + 1.9 * len; if (st === 'long') for (let i = 0; i < 11; i++) { const u = i / 10 * 2 - 1, x = u * (hx + .03), z = -hz - .02 + .55 * Math.pow(Math.abs(u), 3); lock(i % 3 ? out : tips, [V(x * .9, hy - .2, z + .1), V(x * 1.05, 0, z - .08), V(x * 1.08, -drop * .55, z - .12), V(x * 1.0 + .06 * (rnd(i) - .5), -drop, z + .02)], .20, .12); }
    for (const s of ['long', 'twintails', 'buns', 'curtain'].includes(st) ? [-1, 1] : []) lock(out, [V(s * (hx - .02), hy - .1, hz - .15), V(s * (hx + .10), .1, hz - .04), V(s * (hx + .09), -.35, hz - .02), V(s * (hx - .02), -.75 - .3 * len, hz + .02)], .14, .09);
    this.tails = []; const tail = (x, y, z, dir) => { const g = new THREE.Group(), o = { p: [], i: [] }; g.position.set(x, y, z); H.add(g); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, q = V(Math.cos(a) * .15, 0, Math.sin(a) * .13); lock(o, [V(0, 0, 0), V(dir * .30 + q.x, -.10, -.12 + q.z), V(dir * .44 + q.x * 1.6, -drop * .55, -.16 + q.z * 1.6), V(dir * .34 + q.x * .4, -drop - .15 * rnd(i), -.06)], .20, .15); } g.add(this.mesh(close(o), m2)); const t = this.mesh(new THREE.TorusGeometry(.15, .07, 8, 18), this.paint(h.tie || '#ff5d7d')); t.rotation.y = Math.PI / 2; g.add(t); this.tails.push(g); };
    if (st === 'ponytail') tail(0, .42, -hz - .10, 0); if (st === 'twintails') for (const s of [-1, 1]) tail(s * (hx + .08), .34, -.18, s); if (st === 'buns') for (const s of [-1, 1]) { const o = this.mesh(new THREE.SphereGeometry(.36, 20, 14), m2); o.position.set(s * .52, hy + .26, -.14); H.add(o); }
    if (out.p.length) H.add(this.mesh(close(out), m)); if (tips.p.length) H.add(this.mesh(close(tips), m2));
  }
  hat(h) {
    if (!h || !h.style || h.style === 'none') return; const H = this.head, [hx, hy, hz] = HEAD, m = this.paint(h.color || '#22242c'), m2 = this.paint(h.trim || shade(h.color || '#22242c', .7)), put = (g, mm, x, y, z, rx = 0, ry = 0, rz = 0, s) => { const o = this.mesh(g, mm); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(...s); H.add(o); return o; }, dome = new THREE.SphereGeometry(1, 32, 16, 0, 6.2832, 0, Math.PI / 2);
    if (h.style === 'cap') { put(dome, m, 0, hy - .16, -.04, 0, 0, 0, [hx + .16, .66, hz + .20]); put(new THREE.CylinderGeometry(.74, .78, .09, 28, 1, false, -Math.PI / 2, Math.PI), m2, 0, hy - .10, hz - .02, .10, 0, 0, [1, 1, .95]); put(new THREE.SphereGeometry(.08, 12, 8), m2, 0, hy + .50, -.04); }
    if (h.style === 'beanie') { put(dome, this.paint(h.color || '#22242c', { pattern: 'knit' }), 0, hy - .22, -.04, 0, 0, 0, [hx + .17, .88, hz + .17]); put(new THREE.TorusGeometry(.84, .15, 12, 32), m2, 0, hy - .20, -.04, Math.PI / 2, 0, 0, [1.05, 1, 1.1]); if (h.pompom) put(new THREE.IcosahedronGeometry(.24, 2), this.paint(h.pompom), 0, hy + .76, -.04); }
    if (h.style === 'newsboy') { const k = [hx + .26, .50, hz + .28]; put(new THREE.SphereGeometry(1, 40, 24), m, 0, hy + .14, -.06, .06, 0, 0, k).material.roughness = .9; for (let i = 0; i < 4; i++) put(new THREE.TorusGeometry(1.004, .012, 6, 60), m2, 0, hy + .14, -.06, 0, i * Math.PI / 4, 0, k); put(new THREE.SphereGeometry(.08, 12, 8), m2, 0, hy + .65, -.06); put(new THREE.TorusGeometry(.80, .10, 10, 36), m2, 0, hy - .08, -.05, Math.PI / 2, 0, 0, [1.06, 1.04, 1.4]); put(new THREE.SphereGeometry(1, 28, 8, 0, 6.2832, 0, Math.PI / 2), m, 0, hy - .12, hz - .02, .30, 0, 0, [hx + .02, .13, .52]); }
    if (h.style === 'beret') { const top = put(new THREE.SphereGeometry(1, 40, 24), m, .07, hy + .17, -.10, -.05, 0, -.09, [hx + .33, .47, hz + .33]); top.material.roughness = .8; put(new THREE.TorusGeometry(.80, .11, 10, 36), m2, 0, hy - .06, -.05, Math.PI / 2, 0, 0, [1.08, 1.06, 1.5]); put(new THREE.SphereGeometry(1, 28, 8, 0, 6.2832, 0, Math.PI / 2), m2, 0, hy - .11, hz - .10, .18, 0, 0, [hx - .02, .09, .50]); put(new THREE.SphereGeometry(.07, 12, 8), m2, .10, hy + .65, -.12); }
    if (h.style === 'headband') { const big = this.spec.hair.style === 'slick'; put(band(hx + (big ? .20 : .06), hz + (big ? .14 : .05), .24, .13), m, 0, hy - .16, -.03).material.side = THREE.DoubleSide; }
    if (h.style === 'crown') { const g = this.paint(h.color || '#ffc53d', { metalness: .55, roughness: .3 }); put(new THREE.CylinderGeometry(.66, .60, .30, 28, 1, true), g, 0, hy + .30, 0).material.side = THREE.DoubleSide; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; put(new THREE.ConeGeometry(.16, .42, 4), g, Math.sin(a) * .64, hy + .60, Math.cos(a) * .64, 0, a, 0); } }
    if (h.style === 'headphones') { put(new THREE.TorusGeometry(hx + .16, .08, 10, 32, Math.PI), m, 0, .04, -.05); for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(.32, .32, .24, 24), m, s * (hx + .14), -.02, -.05, 0, 0, Math.PI / 2); put(new THREE.CylinderGeometry(.2, .2, .27, 24), m2, s * (hx + .15), -.02, -.05, 0, 0, Math.PI / 2); } }
    if (h.style === 'horns') { const o = { p: [], i: [] }; for (const s of [-1, 1]) lock(o, [V(s * .42, hy - .05, .12), V(s * .60, hy + .36, .14), V(s * .84, hy + .62, .02), V(s * .78, hy + 1.0, -.02)], .17, .17); H.add(this.mesh(close(o), m)); }
    if (h.style === 'cat-ears') for (const s of [-1, 1]) { put(new THREE.ConeGeometry(.33, .56, 4), m, s * .48, hy + .34, -.02, 0, Math.PI / 4, s * -.20, [1, 1, .6]); put(new THREE.ConeGeometry(.20, .36, 4), m2, s * .48, hy + .30, .10, 0, Math.PI / 4, s * -.20, [1, 1, .5]); }
    if (h.style === 'halo') { const o = put(new THREE.TorusGeometry(.60, .07, 12, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(h.color || '#ffe08a').multiplyScalar(1.8) }), 0, hy + .72, 0, Math.PI / 2 - .12); o.castShadow = false; }
  }
  /** anything the presets do not have: { shape, on, at:[x,y,z], size:[w,h,d], turn:[degrees], color, glow, text } */
  extra(e) {
    const [w, h, d] = e.size || [.4, .4, .4], on = { head: this.head, body: this.spine, 'left-hand': this.arm[1].low, 'right-hand': this.arm[-1].low, 'left-arm': this.arm[1].up, 'right-arm': this.arm[-1].up, 'left-leg': this.leg[1].low, 'right-leg': this.leg[-1].low, ground: this.root }[e.on || 'head'], hand = (e.on || '').endsWith('hand') ? -1.0 : 0;
    const g = { box: () => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * .22), ball: () => new THREE.SphereGeometry(.5, 24, 16).scale(w, h, d), stick: () => new THREE.CapsuleGeometry(w / 2, Math.max(.01, h - w), 6, 14), cone: () => new THREE.ConeGeometry(.5, 1, 24).scale(w, h, d), ring: () => new THREE.TorusGeometry(w / 2, d / 2, 10, 32), sign: () => new THREE.PlaneGeometry(w, h), wing: () => wing(w, h, d) }[e.shape || 'box'](); let m;
    if (e.shape === 'sign') m = new THREE.MeshStandardMaterial({ map: canvas(256, 256, (c) => { c.font = '190px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = e.color || '#fff'; c.fillText(e.text || '★', 128, 140); }), transparent: true, side: THREE.DoubleSide }); else m = e.glow ? new THREE.MeshBasicMaterial({ color: new THREE.Color(e.color || '#fff').multiplyScalar(1 + e.glow) }) : this.paint(e.color || '#fff', { pattern: e.pattern, metalness: e.metal || 0, roughness: e.metal ? .3 : .6 });
    for (const s of e.both ? [1, -1] : [1]) { const o = e.shape === 'sign' || e.glow ? new THREE.Mesh(g, m) : this.mesh(g, m), [x, y, z] = e.at || [0, 0, 0], t = (e.turn || [0, 0, 0]).map((a) => a * Math.PI / 180); o.position.set(x * s, y + hand, z); o.rotation.set(t[0], t[1] * s, t[2] * s); o.scale.x = s; on.add(o); if (e.name) { ((this.props ||= {})[e.name] ||= []).push(o); o.visible = !e.hidden; } }
  }
  setFace(f) { const k = JSON.stringify(f); if (k === this.faceK) return; this.faceK = k; this.faceG.setTransform(2, 0, 0, 2, 0, 0); drawFace(this.faceG, f, this.spec.face); this.faceT.needsUpdate = true; }
  /** aura 0..1.5, t in seconds */
  setAura(a, t) { this.glow.value = a; this.time.value = t; this.rim.value = .22 + .65 * a; for (const m of this.layers) m.opacity = Math.min(1, a) * m.userData.op; for (const h of this.hulls) h.visible = a > .02; }
  /** joints in radians; see moves.js */
  setPose(p, t) {
    const b = Math.sin(t * 2.1 + this.name.length) * .5 + .5; this.hips.position.y = 2.02 + (p.up || 0); this.hips.rotation.set(p.hips[0], p.hips[1], p.hips[2]); this.spine.rotation.set(p.spine[0], p.spine[1], p.spine[2]); this.spine.scale.y = 1 + .010 * b; this.neck.rotation.set(p.neck[0] + .012 * b, p.neck[1], p.neck[2]);
    for (const [s, k] of [[1, 'L'], [-1, 'R']]) { const a = p['arm' + k], l = p['leg' + k]; this.arm[s].up.rotation.set(a[0], a[1] * s, a[2] * s); this.arm[s].low.rotation.set(a[3], 0, (a[4] || 0) * s); this.leg[s].up.rotation.set(l[0], 0, l[1] * s); this.leg[s].low.rotation.x = l[2]; }
    const w = (p.wind || 0) + .06; for (const g of this.tails || []) g.rotation.set(-.2 * w + .05 * Math.sin(t * 3), 0, .06 * Math.sin(t * 2.3) + .25 * w * Math.sin(t * 9)); if (this.tail) this.tail.rotation.set(-.15 + .05 * Math.sin(t * 2.6), 0, .05 * Math.sin(t * 2) + w * .5 * Math.sin(t * 8));
  }
}
