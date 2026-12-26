// The centre's logo as a cut-paper scene: every ray, page and cover is traced from the real logo (logo.json).
// Nothing here is a picture; it is lit and drawn live, so it stays sharp and can answer the visitor.
import * as THREE from 'three';
import LOGO from './logo.json';

type Pt = [number, number];
interface Piece { kind: string; box: number[]; outer: Pt[]; holes: Pt[][] }
export interface World { set(v: Partial<State>): void; night(on: boolean): void; draw(seconds: number): void; resize(words?: number, view?: number): void; stop(): void }
interface State { open: number; rise: number; dive: number; end: number; x: number; y: number }

const UNIT = 1 / 60, MID = 337, TABLE = 372;
const X = (x: number) => (x - MID) * UNIT;
const Y = (y: number) => (TABLE - y) * UNIT;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const step = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const spring = (v: number) => { const k = clamp(v) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k ** 2; };

/** The fibre of the paper, as a bump map: drawn once, shared by every sheet. */
function fibre() {
  const n = 256, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!, d = g.createImageData(n, n);
  let seed = 9301;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n * n; i++) { const v = 118 + rnd() * 26; d.data.set([v, v, v, 255], i * 4); }
  g.putImageData(d, 0, 0);
  g.globalAlpha = 0.16;
  for (let i = 0; i < 520; i++) {
    g.strokeStyle = rnd() > 0.5 ? '#fff' : '#333'; g.lineWidth = 0.5 + rnd(); g.beginPath();
    const x = rnd() * n, y = rnd() * n, a = rnd() * 6.28, l = 6 + rnd() * 20;
    g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function startWorld(canvas: HTMLCanvasElement): World {
  const phone = Math.min(innerWidth, innerHeight) < 600;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const bump = fibre();
  const paper = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, bumpMap: bump, bumpScale: 1.1 });
  const GREEN = paper(0x00a87b), SUN = paper(0xffab1f), WHITE = paper(0xfffdf6);
  const air = new THREE.HemisphereLight(0xffffff, 0xa9c4b8, 1.85);
  scene.add(air);
  const light = new THREE.DirectionalLight(0xfff0d6, 2.7);
  light.position.set(-4.5, 8, 7); light.castShadow = true;
  light.shadow.mapSize.setScalar(phone ? 1024 : 2048); light.shadow.radius = 6; light.shadow.bias = -0.0006; light.shadow.normalBias = 0.02;
  Object.assign(light.shadow.camera, { left: -9, right: 9, top: 8, bottom: -5, near: 1, far: 26 });
  scene.add(light);

  const cut = (shape: THREE.Shape, m: THREE.Material, depth = 0.07, edge = 0.012) => {
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelSegments: 2 }), m);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  const shape = (p: Pt[], ox = 0, oy = 0) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(X(x) - ox, Y(y) - oy)));
  const pieces = LOGO as unknown as Piece[];

  // the sun: its arc, its disc, and fifteen rays that each move along their own direction
  const home = new THREE.Vector2(X(340), Y(236)), sun = new THREE.Group();
  scene.add(sun);
  const rays: { g: THREE.Group; a: number }[] = [];
  for (const o of pieces.filter((p) => p.kind === 'sun')) {
    const [x, y, w, h] = o.box;
    const m = cut(shape(o.outer, home.x, home.y), SUN, w > 150 ? 0.09 : 0.06);
    if (w > 150) { sun.add(m); continue; }
    const g = new THREE.Group(); g.add(m); sun.add(g);
    rays.push({ g, a: Math.atan2(Y(y + h / 2) - home.y, X(x + w / 2) - home.x) });
  }
  rays.sort((p, q) => Math.abs(p.a - Math.PI / 2) - Math.abs(q.a - Math.PI / 2));

  // the book: each line of the logo is the upper edge of a real sheet that hangs from the spine
  const pages: { hinge: THREE.Group; sheet: THREE.Group; left: boolean }[] = [], covers: THREE.Group[] = [], spine = Y(366);
  pieces.filter((p) => p.kind === 'book' && p.box[2] > 40).sort((a, b) => a.box[1] - b.box[1]).forEach((o, i) => {
    const [x, , w] = o.box, cover = w > 400, left = x + w / 2 < MID;
    const g = new THREE.Group(), s = shape(o.outer);
    for (const h of o.holes) s.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(X(a), Y(b)))));
    g.add(cut(s, GREEN, cover ? 0.16 : 0.05));
    if (!cover && w > 120) {
      const top: Pt[] = [], low: Pt[] = [];
      for (let k = 0; k <= 48; k++) {
        const px = x + (w * k) / 48;
        let y = Infinity;
        o.outer.forEach((a, j) => { const b = o.outer[(j + 1) % o.outer.length]; if ((a[0] - px) * (b[0] - px) <= 0 && a[0] !== b[0]) y = Math.min(y, a[1] + ((b[1] - a[1]) * (px - a[0])) / (b[0] - a[0])); });
        if (y === Infinity) continue;
        const out = Math.abs(px - MID) / Math.max(MID - x, x + w - MID); // 0 at the spine, 1 at the tip
        top.push([px, y + 1]);
        low.push([px, y + 2 + (368 - y) * (1 - step(0.25, 1, out) * 0.93)]);
      }
      const sheet = cut(shape([...top, ...low.reverse()]), WHITE, 0.035, 0.006);
      sheet.position.z = -0.04; g.add(sheet);
    }
    g.position.z = cover ? 0.62 : 0.08 * i;
    const hinge = new THREE.Group(); hinge.add(g); scene.add(hinge);
    if (cover) { covers.push(hinge); return; }
    // hinged at the foot of the spine: closed, the book stands upright, and its pages fall open to either side
    const sheet = new THREE.Group(); hinge.add(sheet); sheet.add(g);
    g.position.y = -spine; hinge.position.y = spine;
    pages.push({ hinge, sheet, left });
  });
  // the two boards that hold the closed book; open, they rest inside the cover of the logo
  const boards = [true, false].map((left) => {
    const s = new THREE.Shape(), l = 5.1, h = 0.13;
    s.moveTo(0, -h); s.lineTo(l - 0.1, -h); s.quadraticCurveTo(l, -h, l, -h + 0.1); s.lineTo(l, 0); s.lineTo(0, 0);
    const m = cut(s, GREEN, 0.7), hinge = new THREE.Group();
    if (left) { m.scale.x = -1; m.material = GREEN.clone(); (m.material as THREE.Material).side = THREE.DoubleSide; }
    m.position.z = -0.12; hinge.add(m); hinge.position.y = spine - 0.02; scene.add(hinge);
    return { hinge, left };
  });

  // the land it stands in
  const hill = (z: number, h: number, amp: number, f: number, ph: number, color: number) => {
    const p: THREE.Vector2[] = [];
    for (let k = 0; k <= 80; k++) { const x = -18 + (36 * k) / 80; p.push(new THREE.Vector2(x, h + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.3 + ph * 2) * amp * 0.28)); }
    p.push(new THREE.Vector2(18, -9), new THREE.Vector2(-18, -9));
    const m = cut(new THREE.Shape(p), paper(color), 0.1, 0.02);
    m.position.z = z; scene.add(m); return m;
  };
  const hills = [hill(-3.4, 1.15, 0.5, 0.42, 0.4, 0x6cc3a4), hill(-2.5, 0.55, 0.42, 0.5, 2.2, 0x2f9d7e), hill(-1.6, 0.02, 0.3, 0.46, 4.1, 0x10785f), hill(1.35, -0.42, 0.16, 0.4, 1, 0x0b4a3e)];
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: 0.12 }));
  sky.position.z = -3.9; sky.receiveShadow = true; scene.add(sky);

  const st: State = { open: 0, rise: 0, dive: 0, end: 0, x: 0, y: 0 };
  let seen = canvas.clientHeight, px = 0, py = 0, dist = 13, lift = 1.9, low = 1.2;
  let words = 0.5;
  const resize = (end = words, view = seen) => {
    words = end; // where the words stop, as a part of the window's height: the sun's rays begin under them
    seen = view;
    const w = canvas.clientWidth, h = canvas.clientHeight, r = w / seen;
    R.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2)); R.setSize(w, h, false);
    const wide = r > 1.1;
    cam.aspect = r;
    dist = (wide ? Math.max(15, 24 / r) : 13.4 / r) * Math.min(1.45, Math.max(1, 1 + (words - 0.52) * 2.4)); 
    const tall = 0.4987 * dist, tip = 5.2;
    lift = Math.min(tall * 0.46, tip - (wide ? 1.3 : 0.4) + (words + 0.03 - 0.5) * tall);
    low = Math.min(2.5, Math.max(wide ? 1.3 : 0.4, tip - lift + (words + 0.03 - 0.5) * tall));
    cam.setViewOffset(w, seen, 0, 0, w, h); // framed for the window, drawn down to the canvas's end
    cam.updateProjectionMatrix();
  };
  resize();
  return {
    set: (v) => Object.assign(st, v),
    resize,
    // before sunrise: moonlight on the land, and the sun lit from within like a lamp
    night: (on) => {
      air.color.set(on ? 0x9ccbd6 : 0xffffff); air.groundColor.set(on ? 0x2a3d33 : 0xa9c4b8); air.intensity = on ? 0.95 : 1.85;
      light.color.set(on ? 0xbfdcea : 0xfff0d6); light.intensity = on ? 1.05 : 2.7;
      SUN.emissive.set(on ? 0xff9d14 : 0x000000); SUN.emissiveIntensity = on ? 0.62 : 0;
    },
    stop: () => { R.dispose(); scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); },
    draw(t) {
      const { open, rise, dive, end } = st;
      sun.position.set(home.x, home.y - 4.8 * (1 - rise) - (1 - Math.min(1, dive * 3.2)) * low + Math.sin(t * 0.6) * 0.02 + dive * 0.7, -2.05); // behind the near hill, so it rises out of the land
      rays.forEach(({ g, a }, i) => {
        const k = spring((rise - 0.42 - i * 0.022) / 0.3), d = k - 1 + Math.sin(t * 1.3 + i * 1.7) * 0.022 * k + end * 0.12;
        g.position.set(Math.cos(a) * d, Math.sin(a) * d, 0); g.scale.setScalar(Math.max(0.001, k * (0.78 + 0.22 * Math.min(1, dive * 3.2))));
      });
      const size = (shut: number) => 1 - 0.4 * shut; // closed, it stands clear of the words above it
      pages.forEach(({ hinge, sheet, left }, i) => {
        const late = ((pages.length - 1 - i) / pages.length) * 0.34, shut = 1 - step(late, 0.66 + late, open), side = left ? 1 : -1; // the outer pages go first
        hinge.rotation.z = -side * shut * (1.535 - i * 0.012);
        hinge.scale.setScalar(size(shut)); sheet.scale.y = 1 - 0.86 * shut; // pressed flat between the boards
        hinge.rotation.y = side * Math.sin(t * 0.7 + i) * 0.014 * (1 - shut);
      });
      const shut = 1 - step(0, 0.62, open);
      boards.forEach(({ hinge, left }) => { hinge.rotation.z = -(left ? 1 : -1) * shut * 1.5; hinge.scale.setScalar(size(shut)); hinge.visible = open < 0.995; });
      covers.forEach((c) => { c.scale.x = 0.06 + 0.94 * step(0.2, 0.72, open); });
      hills.forEach((h, i) => { h.position.x = px * (0.1 - i * 0.05); });
      px += (st.x - px) * 0.05; py += (st.y - py) * 0.05;
      cam.position.set(px * 0.8, 2.6 - py * 0.4 + dive * 0.7, dist * (1 - dive * 0.3));
      cam.lookAt(0, lift - dive * 1.0, 0);
      R.render(scene, cam);
    },
  };
}
