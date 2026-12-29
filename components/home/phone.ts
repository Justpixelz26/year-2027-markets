import * as THREE from "three";
import { CSS3DObject, CSS3DRenderer } from "three/examples/jsm/renderers/CSS3DRenderer.js";
/** A phone built to real proportions, in millimetres. Its screen is a live page, placed in 3D by the same camera. */
const W = 71.6, H = 149.6, D = 8, R = 12.6, V = 1000;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function rr(w: number, h: number, r: number) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2, k = r * .44; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + r); s.lineTo(x + w, y + h - r); s.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - r); s.lineTo(x, y + r); s.bezierCurveTo(x, y + k, x + k, y, x + r, y); return s; }
const slab = (w: number, h: number, r: number, d: number, b: number, seg = 5) => { const g = new THREE.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, r - b), { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 28 }); g.translate(0, 0, -d / 2 + b); return g; };
/** Softboxes on a dark set, which is what makes metal and glass read as real. */
function studio(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color("#3b3d42"); const box = (x: number, y: number, z: number, w: number, h: number, i: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * 1.01), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(-9, 3, 5, 3, 13, 9); box(10, 2, 2, 2, 15, 7); box(0, 11, 2, 14, 5, 5); box(3, 1, -11, 8, 12, 2.2); box(-7, -2, -8, 2, 12, 5); box(0, -10, 3, 14, 5, .9); box(5, 5, 10, 3.5, 4, 1.6);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .012).texture; p.dispose(); return t;
}
function backPrint(name: string) { const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.font = '700 132px "Geist Variable",sans-serif'; (g as unknown as { letterSpacing: string }).letterSpacing = "-7px"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 256, 128, 480); return new THREE.CanvasTexture(c); }
export class Phone {
  private r: THREE.WebGLRenderer; private c = new CSS3DRenderer(); private s = new THREE.Scene(); private cs = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(24, 1, 10, 6000); private g = new THREE.Group(); private o: CSS3DObject; private shadow: THREE.Mesh; private raf = 0; private p = 0; target = 0; private w = 1; private h = 1; private mx = 0; private my = 0; private sx = 0; private sy = 0; private clock = new THREE.Timer(); private dirty = 2; private dead = false; private seen = true; private io: IntersectionObserver; private t0 = 0;
  onFrame: (p: number, w: number, h: number) => void = () => {};
  constructor(private box: HTMLElement, canvas: HTMLCanvasElement, private screen: HTMLElement, name: string, private still: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = .92; this.s.environment = studio(this.r);
    this.c.domElement.className = "css3d"; canvas.after(this.c.domElement);
    const metal = new THREE.MeshPhysicalMaterial({ color: "#4a4b4e", metalness: 1, roughness: .3 }), band = new THREE.MeshStandardMaterial({ color: "#2f3032", metalness: .4, roughness: .55 }), glass = new THREE.MeshPhysicalMaterial({ color: "#020203", metalness: 0, roughness: .06, clearcoat: 1, clearcoatRoughness: .02 }), back = new THREE.MeshPhysicalMaterial({ color: "#1d1e21", metalness: .25, roughness: .48, clearcoat: .25, clearcoatRoughness: .5 }), add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); this.g.add(k); return k; };
    add(slab(W, H, R, D, 1.7, 8), metal); add(slab(W - 1.5, H - 1.5, R - .75, 1.2, .45, 4), glass, 0, 0, D / 2 - .42); add(slab(W - 1.5, H - 1.5, R - .75, 1.2, .5, 4), back, 0, 0, -D / 2 + .38);
    for (const y of [H / 2 - 20, -H / 2 + 20]) add(new THREE.BoxGeometry(W + .04, .75, D - 3.4), band, 0, y); for (const x of [-W / 2 + 20, W / 2 - 20]) add(new THREE.BoxGeometry(.75, H + .04, D - 3.4), band, x, 0);
    const key = (len: number) => { const g = slab(len, 3, 1.45, 1.5, .4, 3); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); return g; }; add(key(18), metal, W / 2 + .25, 21); add(key(7), metal, -W / 2 - .25, 46); add(key(12), metal, -W / 2 - .25, 32); add(key(12), metal, -W / 2 - .25, 17);
    // Camera island and its three lenses.
    const cx = W / 2 - 21.5, cy = H / 2 - 21.5; add(slab(37, 37, 10.5, 2.6, .9, 5), back, cx, cy, -D / 2 - .7);
    const ring = new THREE.MeshPhysicalMaterial({ color: "#8a8b8f", metalness: 1, roughness: .2 }), dark = new THREE.MeshPhysicalMaterial({ color: "#050507", roughness: .04, clearcoat: 1 }), iris = new THREE.MeshPhysicalMaterial({ color: "#141a33", metalness: .7, roughness: .18, clearcoat: 1 });
    for (const [x, y] of [[8.4, 8.4], [8.4, -8.4], [-8.4, 0]]) { const cyl = (r1: number, h: number, m: THREE.Material, z: number) => { const k = add(new THREE.CylinderGeometry(r1, r1 * 1.02, h, 56), m, cx + x, cy + y, z); k.rotation.x = Math.PI / 2; }; cyl(7.4, 2.4, ring, -D / 2 - 2.6); cyl(6.7, 2.5, dark, -D / 2 - 2.65); cyl(3.6, .1, iris, -D / 2 - 3.95); cyl(1.7, .1, dark, -D / 2 - 4.02); }
    const fl = add(new THREE.CylinderGeometry(2.5, 2.5, .5, 40), new THREE.MeshPhysicalMaterial({ color: "#f3ead6", roughness: .35, clearcoat: 1 }), cx - 8.4, cy + 12, -D / 2 - 2.1); fl.rotation.x = Math.PI / 2;
    const pr = add(new THREE.PlaneGeometry(30, 15), new THREE.MeshPhysicalMaterial({ map: backPrint(name), transparent: true, color: "#c9cacd", metalness: 1, roughness: .22 }), 0, -6, -D / 2 - .24); pr.rotation.y = Math.PI;
    const sc = document.createElement("canvas"); sc.width = sc.height = 256; const g = sc.getContext("2d")!; g.filter = "blur(22px)"; g.fillStyle = "#000"; g.beginPath(); g.roundRect(70, 40, 116, 176, 26); g.fill(); this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.25, H * 1.52), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: .34, depthWrite: false })); this.s.add(this.shadow, this.g);
    this.o = new CSS3DObject(screen); this.o.scale.setScalar((W - 4.9) / 390); this.o.position.z = D / 2 + .3; const cg = new THREE.Group(); cg.add(this.o); this.cs.add(cg); this.cam.position.z = V;
    const sun = new THREE.DirectionalLight("#fff", 1.1); sun.position.set(-300, 420, 600); this.s.add(sun);
    this.size(); addEventListener("resize", this.size); addEventListener("pointermove", this.move, { passive: true }); this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }); this.io.observe(box); this.loop();
  }
  private move = (e: PointerEvent) => { if (e.pointerType === "mouse") { this.mx = e.clientX / innerWidth - .5; this.my = e.clientY / innerHeight - .5; } };
  private size = () => { this.w = this.box.clientWidth; this.h = this.box.clientHeight; if (!this.w || !this.h) return; this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(this.w, this.h, false); this.c.setSize(this.w, this.h); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); this.dirty = 2; };
  private loop = () => { if (this.dead) return; this.raf = requestAnimationFrame(this.loop); this.clock.update(); const dt = Math.min(.05, this.clock.getDelta()); if (!this.seen || document.hidden) return; const moving = Math.abs(this.target - this.p) > .00005 || this.t0 < 1 || Math.abs(this.mx - this.sx) + Math.abs(this.my - this.sy) > .001; if (moving) this.dirty = 2; if (this.dirty > 0 || (this.p < .02 && this.w >= 720 && !this.still)) { this.dirty--; this.draw(dt); } };
  private draw(dt: number) {
    this.p += (this.target - this.p) * (this.still ? 1 : 1 - Math.exp(-dt * 8)); const p = this.p, now = this.clock.getElapsed(), T = Math.PI * 2, phone = this.w < 720; this.t0 = Math.min(1, this.t0 + dt / 1.4); const intro = this.still ? 1 : 1 - (1 - this.t0) ** 4;
    this.sx += (this.mx - this.sx) * .06; this.sy += (this.my - this.sy) * .06;
    // One full turn shows the back, then small turns mark each step, then it faces you and you go in.
    const spin = ss(.02, .145, p), zoom = ss(.8, .955, p), calm = (1 - zoom), side = phone ? .55 : 1;
    let yaw = mix(-.52, T - .34, spin); yaw += (ss(.29, .35, p) * .62 - ss(.45, .51, p) * .62 + ss(.61, .67, p) * .56); yaw = mix(yaw, T, zoom); const pitch = (mix(.13, .05, spin) + this.sy * .1) * calm, roll = mix(.075, 0, spin) * calm;
    const wpp = (2 * V * Math.tan((this.cam.fov * Math.PI) / 360)) / this.h, base = phone ? mix(.8, .76, spin) : .8, px = base * this.h, sw = ((W - 4.9) / H) * px, sh = ((844 / 390) * (W - 4.9) / H) * px, full = Math.max(this.w / sw, this.h / (sh - 60 * (sw / 390))) * 1.06, k = ((px * mix(1, full, zoom ** 2.2)) * wpp) / H;
    const x = (phone ? 0 : mix(.2, .19, spin) * Math.min(this.w, 1500)) * calm, y = (phone ? mix(.43, .27, spin) * this.h : 0) * calm;
    const bob = this.still ? 0 : phone ? 0 : Math.sin(now * .9) * 3 * calm * (1 - ss(.0, .02, p)), pos = new THREE.Vector3(x * wpp, -(y + (1 - intro) * 120) * wpp + bob, 0), e = new THREE.Euler(pitch, yaw * 1 + (this.sx * .22 * calm) * side - (1 - intro) * 1.2, -roll);
    this.g.position.copy(pos); this.g.rotation.copy(e); this.g.scale.setScalar(k); const cg = this.cs.children[0]; cg.position.copy(pos); cg.rotation.copy(e); cg.scale.setScalar(k);
    this.shadow.position.set(pos.x + 16 * k, pos.y - 13 * k, -60 * k); this.shadow.scale.set(k * (.4 + .6 * Math.abs(Math.cos(yaw))), k, 1); (this.shadow.material as THREE.MeshBasicMaterial).opacity = .34 * intro * calm;
    const facing = Math.cos(e.y) > .02; this.screen.style.visibility = facing ? "visible" : "hidden"; this.screen.style.setProperty("--g", `${(Math.sin(e.y) * 120).toFixed(1)}%`); this.r.domElement.style.opacity = String(intro);
    this.r.render(this.s, this.cam); this.c.render(this.cs, this.cam); this.onFrame(p, this.w, this.h);
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.io.disconnect(); removeEventListener("resize", this.size); removeEventListener("pointermove", this.move); this.c.domElement.remove(); this.s.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose(); }); this.r.dispose(); }
}
