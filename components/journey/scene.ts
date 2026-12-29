import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Book, Point } from "@/lib/types";
/** 365 two-sided discs, one per day of 2027. YES is one face and NO is the other. Every section is these same discs, moved. */
export const N = 365;
const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
interface Pose { p: THREE.Vector3; q: THREE.Quaternion; s: number; no: number }          // no: 0 shows YES, 1 shows NO
interface Layout { poses: Pose[]; w: number; h: number; c: THREE.Vector3; dir: [number, number]; swing: number; pad?: number }
export interface Data { days: number[]; p: number; history: Point[]; book: Book; eaten: number }
export const dates = Array.from({ length: N }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)));
export const key = (i: number) => dates[i].toISOString().slice(0, 10);
const facing = (yaw = 0) => new THREE.Quaternion().setFromAxisAngle(UP, yaw), flat = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

function numerals(tall: boolean): Layout {
  const lines = tall ? ["20", "27"] : ["2027"], cv = document.createElement("canvas"), g = cv.getContext("2d", { willReadFrequently: true })!;
  cv.width = 1200; cv.height = tall ? 1040 : 520; g.font = `800 ${tall ? 640 : 560}px "Archivo Variable", sans-serif`; (g as unknown as { fontStretch: string }).fontStretch = "expanded"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  const fit = Math.min(1, 1160 / Math.max(...lines.map((l) => g.measureText(l).width))); g.setTransform(tall ? fit : fit, 0, 0, 1, 600, 0); lines.forEach((l, i) => g.fillText(l, 0, tall ? 480 + i * 510 : 460));
  const px = g.getImageData(0, 0, cv.width, cv.height).data, inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cv.width && y < cv.height && px[((y | 0) * cv.width + (x | 0)) * 4 + 3] > 120;
  // Tightest square grid that still leaves at least one disc for every day.
  let best: [number, number][] = [], step = 0;
  for (let st = 48; st > 14; st -= 0.25) { const pts: [number, number][] = []; for (let y = st / 2; y < cv.height; y += st) for (let x = st / 2; x < cv.width; x += st) if (inside(x, y)) pts.push([x, y]); if (pts.length >= N) { best = pts; step = st; break; } }
  const drop = best.length - N; if (drop > 0) { const gap = best.length / drop; const out = new Set(Array.from({ length: drop }, (_, i) => Math.floor((i + 0.5) * gap))); best = best.filter((_, i) => !out.has(i)); }
  best.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const k = 1 / step, xs = best.map((b) => b[0]), ys = best.map((b) => b[1]), x0 = (Math.min(...xs) + Math.max(...xs)) / 2, y1 = Math.max(...ys);
  const poses = best.map(([x, y], i) => ({ p: new THREE.Vector3((x - x0) * k, (y1 - y) * k + 0.5, 0), q: facing(), s: 0.485, no: 0 + (rnd(i) > 0.9 ? 1 : 0) }));
  const w = (Math.max(...xs) - Math.min(...xs)) * k + 1, h = (y1 - Math.min(...ys)) * k + 1;
  return { poses, w, h, c: new THREE.Vector3(0, h / 2, 0), dir: [-0.42, 0.13], swing: 0.5 };
}
function calendar(days: number[], cols: number): Layout {
  const max = Math.log(1 + Math.max(1, ...days)), cw = 8.4, rh = 7.6, rows = 12 / cols;
  const poses = dates.map((d, i) => { const m = d.getUTCMonth(), first = new Date(Date.UTC(2027, m, 1)).getUTCDay(), n = first + d.getUTCDate() - 1; const lift = days[i] ? (Math.log(1 + days[i]) / max) * 3.2 : 0;
    return { p: new THREE.Vector3((m % cols) * cw + (n % 7) - (cols * cw - 1.4) / 2 + 0.5, 0.08 + lift, Math.floor(m / cols) * rh + Math.floor(n / 7) - (rows * rh - 1.6) / 2 + 0.5), q: flat.clone(), s: 0.45, no: days[i] ? 0 : 1 }; });
  return { poses, w: cols * cw, h: rows * rh * 0.92, c: new THREE.Vector3(0, 0.6, 0), dir: [0.24, 0.92], swing: -0.3 };
}
function hundred(p: number): Layout {
  const yes = Math.round(p * 100), poses = Array.from({ length: N }, (_, i) => { const cell = i % 100, layer = Math.floor(i / 100), col = cell % 10, row = Math.floor(cell / 10); return { p: new THREE.Vector3(col - 4.5, row + 0.5, -layer * 0.34), q: facing(), s: 0.47, no: row * 10 + col < yes ? 0 : 1 }; });
  return { poses, w: 11, h: 10.6, c: new THREE.Vector3(0, 5, -0.4), dir: [-0.62, 0.16], swing: 0.7 };
}
function path(h: Point[]): Layout {
  const W = 22, H = 9, lo = Math.max(0, Math.min(...h.map((x) => x.p)) - 0.05), hi = Math.min(1, Math.max(...h.map((x) => x.p)) + 0.05), t0 = h[0].t, t1 = h[h.length - 1].t; let j = 0;
  const poses = Array.from({ length: N }, (_, i) => { const t = t0 + ((t1 - t0) * i) / (N - 1); while (j < h.length - 2 && h[j + 1].t < t) j++; const a = h[j], b = h[j + 1], f = b.t === a.t ? 1 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), v = a.p + (b.p - a.p) * f; return { p: new THREE.Vector3((i / (N - 1) - 0.5) * W, ((v - lo) / (hi - lo)) * H + 1, Math.sin(i * 0.02) * 0.4), q: facing(0.25), s: i === N - 1 ? 0.95 : 0.5, no: 0 }; });
  return { poses, w: W + 1.5, h: H + 2, c: new THREE.Vector3(0, H / 2 + 0.8, 0), dir: [-0.5, 0.14], swing: 0.55 };
}
/** Stacks are sized by the real shares waiting at each price. Buyers show NO, sellers show YES. */
function depth(b: Book, eaten: number): Layout {
  const L = 7, bids = b.bids.slice(0, L), asks = b.asks.slice(0, L), all = [...bids, ...asks], total = all.reduce((s, l) => s + l.size, 0) || 1;
  const counts = all.map((l) => Math.max(1, Math.round((l.size / total) * N))); let diff = N - counts.reduce((a, c) => a + c, 0); for (let i = 0; diff !== 0 && i < 4000; i++) { const k = counts.indexOf(Math.max(...counts)); if (diff > 0) { counts[k]++; diff--; } else if (counts[k] > 1) { counts[k]--; diff++; } }
  const poses: Pose[] = [], TH = 0.21, PER = 36; let top = 0, eat = eaten;
  counts.forEach((n, ci) => { const ask = ci >= bids.length, k = ask ? ci - bids.length : ci, x = ask ? 1.5 + k * 1.75 : -1.5 - k * 1.75, per = Math.ceil(n / Math.ceil(n / PER)), share = all[ci].size / n;
    for (let i = 0; i < n; i++) { const taken = ask && eat > 0; if (ask) eat -= share; const z = -Math.floor(i / per) * 1.6, y = (i % per) * TH + 0.08; top = Math.max(top, y); poses.push({ p: new THREE.Vector3(x, y + (taken ? 2.4 + (i % per) * 0.1 : 0), z), q: flat.clone(), s: 0.72, no: ask ? 0 : 1 }); } });
  return { poses, w: 2 * (1.5 + (L - 1) * 1.75) + 2, h: Math.max(8, top + 3.2), c: new THREE.Vector3(0, Math.max(2.2, top * 0.5), 0), dir: [0.5, 0.34], swing: -0.72 };
}
function bloom(): Layout {
  const poses = Array.from({ length: N }, (_, i) => { const r = 0.53 * Math.sqrt(i + 0.5), a = i * 2.399963; return { p: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r + 11, 0), q: facing(), s: 0.45, no: 1 }; });
  return { poses, w: 21.5, h: 21.5, c: new THREE.Vector3(0, 11, 0), dir: [0.35, -0.02], swing: -0.3 };
}
function geometry() {
  const pts = [[0, .09], [.84, .09], [.84, .09], [.89, .115], [.96, .115], [1, .085], [1, 0], [1, 0], [1, -.085], [.96, -.115], [.89, -.115], [.84, -.09], [.84, -.09], [0, -.09]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
  const g = new THREE.LatheGeometry(pts, 56).toNonIndexed(); g.rotateX(Math.PI / 2); g.computeVertexNormals();
  const p = g.attributes.position as THREE.BufferAttribute, n = p.count, col = new Float32Array(n * 3), uv = new Float32Array(n * 2), Y = new THREE.Color("#FF5A1F"), D = new THREE.Color("#0C3B42"), nor = g.attributes.normal as THREE.BufferAttribute;
  for (let t = 0; t < n; t += 3) { let mz = 0, mr = 0; for (let k = 0; k < 3; k++) { mz += p.getZ(t + k) / 3; mr = Math.max(mr, Math.hypot(p.getX(t + k), p.getY(t + k))); } const c = mz > 0 ? Y : D, face = mr < .845;
    for (let k = 0; k < 3; k++) { const i = t + k; c.toArray(col, i * 3); uv[i * 2] = face ? (mz > 0 ? p.getX(i) : -p.getX(i)) * .5 + .5 : -1; uv[i * 2 + 1] = face ? p.getY(i) * .5 + .5 : -1; if (face) nor.setXYZ(i, 0, 0, Math.sign(mz)); else if (mr > .97 && Math.abs(mz) < .08) { const r = Math.hypot(p.getX(i), p.getY(i)); nor.setXYZ(i, p.getX(i) / r, p.getY(i) / r, 0); } } }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g;
}
function printed() {
  const c = document.createElement("canvas"); c.width = c.height = 2048; const g = c.getContext("2d")!, s = 2048 / 20; g.fillStyle = "#000"; g.fillRect(0, 0, 2048, 2048); g.fillStyle = "#fff"; g.textAlign = "center";
  dates.forEach((d, i) => { const x = (i % 20 + .5) * s, y = (Math.floor(i / 20) + .5) * s; g.font = `600 17px "Archivo Variable",sans-serif`; g.fillText(d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), x, y - 18); g.font = `700 42px "Archivo Variable",sans-serif`; g.fillText(String(d.getUTCDate()), x, y + 22); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; return t;
}
export interface Label { x: number; y: number; show: boolean }
export class Scene {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 1, .1, 400); private mesh: THREE.InstancedMesh; private L: Layout[] = []; private f = 0; target = 0; private local = 0; localTarget = 0;
  private raf = 0; private kick = new Float32Array(N); private vel = new Float32Array(N); private prev: Float32Array; private ptr = new THREE.Vector2(9, 9); private ray = new THREE.Raycaster(); private moved = false; private d!: Data; private t = new THREE.Clock(); private sun: THREE.DirectionalLight; private w = 1; private h = 1; private tall = false; private dead = false; private last = new THREE.Vector3(); private intro = 0;
  onFrame: (f: number) => void = () => {}; onHover: (i: number | null, x: number, y: number) => void = () => {};
  constructor(private canvas: HTMLCanvasElement, data: Data, private still: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); this.r.toneMapping = THREE.NeutralToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .5; pm.dispose();
    const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, metalness: 0, clearcoat: .22, clearcoatRoughness: .3 }), tex = printed();
    mat.onBeforeCompile = (s) => { s.uniforms.uPrint = { value: tex }; s.vertexShader = `attribute float aDay; varying vec2 vP; varying float vF;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n vF = uv.x < 0. ? 0. : 1.; vP = (vec2(mod(aDay,20.), 19. - floor(aDay/20.)) + uv) / 20.;"); s.fragmentShader = `uniform sampler2D uPrint; varying vec2 vP; varying float vF;\n${s.fragmentShader}`.replace("#include <color_fragment>", "#include <color_fragment>\n if (vF > .99) { float ink = texture2D(uPrint, vP).r; vec3 k = vColor.r > vColor.b ? vec3(.12,.02,.0) : vec3(.72,.86,.86); diffuseColor.rgb = mix(diffuseColor.rgb, k, ink * .82); }"); };
    const g = geometry(); g.setAttribute("aDay", new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1)); g.setAttribute("uv", g.attributes.uv);
    this.mesh = new THREE.InstancedMesh(g, mat, N); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.prev = new Float32Array(N * 3);
    this.sun = new THREE.DirectionalLight("#fff6ee", 2.3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 5; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03; this.scene.add(this.sun, this.sun.target);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: .2, color: "#062329" })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    this.d = data; this.resize(); addEventListener("resize", this.resize); addEventListener("pointermove", this.move, { passive: true }); addEventListener("touchmove", this.touch, { passive: true }); document.addEventListener("visibilitychange", this.vis); this.loop();
  }
  private vis = () => { cancelAnimationFrame(this.raf); if (!document.hidden && !this.dead) this.loop(); };
  private at(x: number, y: number) { this.ptr.set((x / innerWidth) * 2 - 1, -(y / this.h) * 2 + 1); this.moved = true; }
  private move = (e: PointerEvent) => this.at(e.clientX, e.clientY);
  private touch = (e: TouchEvent) => this.at(e.touches[0].clientX, e.touches[0].clientY);
  private resize = () => { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const tall = w / h < .9, same = this.L.length && tall === this.tall; this.w = w; this.h = h; this.tall = tall; this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(w, h, false); if (!same) this.layout(); };
  private layout() { this.L = [numerals(this.tall), calendar(this.d.days, this.tall ? 3 : 4), hundred(this.d.p), path(this.d.history), depth(this.d.book, this.d.eaten), bloom()]; }
  /** New data glides in: discs keep their place and the difference is worked off as motion. */
  setData(d: Data) { this.d = d; const old = this.L; this.layout(); this.L[0] = old[0]; const k = Math.round(this.f); if (old[k]) this.from = { l: old[k], t: 0, k }; }
  private from: { l: Layout; t: number; k: number } | null = null;
  private pose(k: number, i: number): Pose { const b = this.L[k].poses[i]; if (!this.from || this.from.k !== k) return b; const a = this.from.l.poses[i], e = ss(0, 1, this.from.t * 1.6 - rnd(i) * .6); return { p: a.p.clone().lerp(b.p, e), q: b.q, s: a.s + (b.s - a.s) * e, no: a.no + (b.no - a.no) * e }; }
  /** Where the object may sit: left column is text on wide screens, the top half is text on phones. */
  private region(k: number) { const mid = k === 0 || k === 5; return this.tall ? (k === 0 ? { x: 0, y: .16, w: .92, h: .46 } : k === 5 ? { x: 0, y: .235, w: .84, h: .42 } : { x: 0, y: -.23, w: k === 1 ? .78 : .92, h: .48 }) : k === 0 ? { x: 0, y: .14, w: .84, h: .5 } : mid ? { x: .23, y: -.02, w: .52, h: .84 } : { x: .3, y: -.03, w: k === 1 ? .6 : .6, h: .8 }; }
  private view(k: number) { const l = this.L[k], g = this.region(k), t = Math.tan((this.cam.fov * Math.PI) / 360), dist = Math.max(l.h / (2 * t * g.h), l.w / (2 * t * (this.w / this.h) * g.w)) * 1.04; return { dist, g, l }; }
  private loop = () => { if (this.dead) return; this.raf = requestAnimationFrame(this.loop); this.step(Math.min(.05, this.t.getDelta())); };
  step(dt: number) {
    const now = this.t.elapsedTime, ease = this.still ? 1 : 1 - Math.exp(-dt * 7); this.f += (this.target - this.f) * ease; this.local += (this.localTarget - this.local) * ease; if (Math.abs(this.target - this.f) < .0004) this.f = this.target;
    this.intro = this.still ? 1 : Math.min(1, this.intro + dt / 1.9); if (this.from && (this.from.t += dt / (this.still ? .001 : 1.1)) >= 1) this.from = null;
    const a = Math.min(4, Math.floor(this.f)), mix = this.f - a, A = this.view(a), B = this.view(a + 1), m = ss(0, 1, mix), lerp = (x: number, y: number) => x + (y - x) * m;
    const sw = this.local - .5, yaw = lerp(A.l.dir[0] + A.l.swing * (a === Math.round(this.f) ? sw + .5 : 1) * .9, B.l.dir[0]), pitch = lerp(A.l.dir[1], B.l.dir[1]), dist = lerp(A.dist, B.dist) * (1 + Math.sin(mix * Math.PI) * .16);
    const c = A.l.c.clone().lerp(B.l.c, m), px = this.still || matchMedia("(hover:none)").matches ? 0 : this.ptr.x > 1 ? 0 : this.ptr.x * .05, py = this.ptr.y > 1 ? 0 : this.ptr.y * .025, Y = yaw + px, P = Math.max(-.05, pitch - (px ? py : 0));
    this.cam.position.set(c.x + Math.sin(Y) * Math.cos(P) * dist, Math.max(.4, c.y + Math.sin(P) * dist), c.z + Math.cos(Y) * Math.cos(P) * dist); this.cam.lookAt(c);
    this.cam.aspect = this.w / this.h; const ox = lerp(A.g.x, B.g.x), oy = lerp(A.g.y, B.g.y); this.cam.setViewOffset(this.w, this.h, -ox * this.w * .5 * 1.2, oy * this.h, this.w, this.h); this.cam.updateMatrixWorld();
    const R = Math.max(lerp(A.l.w, B.l.w), lerp(A.l.h, B.l.h)) * .75 + 3, sh = this.sun.shadow.camera; this.sun.target.position.copy(c); this.sun.position.set(c.x - 9, c.y + 26, c.z + 17); sh.left = sh.bottom = -R; sh.right = sh.top = R; sh.near = 1; sh.far = 80; sh.updateProjectionMatrix();
    // Pointer: brush a disc and it turns over.
    const near = Math.round(this.f), rest = Math.abs(this.f - near) < .12; let hit: number | null = null;
    if (this.moved && rest) { this.ray.setFromCamera(this.ptr, this.cam); const o = this.ray.ray, q = new THREE.Vector3(), v = new THREE.Vector3(); let bd = near === 1 ? .55 : 1.5; for (let i = 0; i < N; i++) { v.fromArray(this.prev, i * 3); o.closestPointToPoint(v, q); const ds = q.distanceTo(v); if ((near === 0 || near === 5) && ds < 1.1 && this.ptr.distanceTo(new THREE.Vector2(this.last.x, this.last.y)) > .0015 && Math.abs(this.vel[i]) < .4) this.vel[i] = 7.5; if (ds < bd) { bd = ds; hit = i; } } this.last.set(this.ptr.x, this.ptr.y, 0); if (near === 1) { if (hit === null) this.onHover(null, 0, 0); else { v.fromArray(this.prev, hit * 3).project(this.cam); this.onHover(hit, (v.x * .5 + .5) * this.w, (-v.y * .5 + .5) * this.h); } } this.moved = false; } else if (!rest) this.onHover(null, 0, 0);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const pa = this.pose(a, i), pb = this.pose(a + 1, i), lag = (a === 0 || a === 2) ? i / N : rnd(i), e = ss(0, 1, mix * 1.5 - lag * .5), arc = Math.sin(e * Math.PI);
      pos.copy(pa.p).lerp(pb.p, e); if (arc > .001) { pos.x += (rnd(i + 9) - .5) * arc * 7; pos.y += arc * (1.5 + rnd(i + 3) * 5); pos.z += arc * (1 + rnd(i + 5) * 6); }
      q.copy(pa.q).slerp(pb.q, e); const no = pa.no + (pb.no - pa.no) * e;
      let ang = no * Math.PI + (e > 0 && e < 1 ? ss(0, 1, e) * Math.PI * 2 * (rnd(i) > .5 ? 1 : -1) : 0);
      if (a === 0 && mix < .5 && !this.still) { const wave = Math.sin(now * .55 - pos.x * .22 - pos.y * .1); ang += ss(.9, 1, wave) * Math.PI * (1 - mix * 2); const it = ss(0, 1, this.intro * 2.1 - lag * 1.1); ang += (1 - it) * Math.PI * 1.5; pos.y += (1 - it) * 3.5; pos.z += (1 - it) * 7; }
      if (this.vel[i] || this.kick[i]) { this.kick[i] += this.vel[i] * dt; const goal = Math.round(this.kick[i] / Math.PI + (this.vel[i] > 3 ? .35 : 0)) * Math.PI; this.vel[i] += ((goal - this.kick[i]) * 38 - this.vel[i] * 7) * dt; if (Math.abs(this.vel[i]) < .02 && Math.abs(goal - this.kick[i]) < .01) { this.kick[i] = goal % (2 * Math.PI); this.vel[i] = 0; } if (near !== 0 && near !== 5) { this.kick[i] *= .9; if (Math.abs(this.kick[i]) < .01) this.kick[i] = this.vel[i] = 0; } ang += this.kick[i]; }
      turn.setFromAxisAngle(UP, ang); q.multiply(turn); const s = pa.s + (pb.s - pa.s) * e; scl.setScalar(s); pos.toArray(this.prev, i * 3); M.compose(pos, q, scl); this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.r.render(this.scene, this.cam); this.onFrame(this.f);
  }
  /** Screen position of a disc, for labels. */
  where(i: number): [number, number] { const v = new THREE.Vector3().fromArray(this.prev, i * 3).project(this.cam); return [(v.x * .5 + .5) * this.w, (-v.y * .5 + .5) * this.h]; }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); removeEventListener("resize", this.resize); removeEventListener("pointermove", this.move); removeEventListener("touchmove", this.touch); document.removeEventListener("visibilitychange", this.vis); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.r.dispose(); }
}
