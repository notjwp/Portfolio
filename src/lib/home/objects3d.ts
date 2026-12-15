import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Four clay-render objects from an AI engineer's desk — a rubber debugging
 * duck, an escape keycap, a chip and a coffee mug — built from primitives so
 * there is no model file to download. They fly in as the receipt rises and
 * then idle around it.
 */

interface Thing {
  group: THREE.Group;
  base: THREE.Euler;
  target: THREE.Vector3;
  scale: number;
  dir: number;
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function mountObjects(canvas: HTMLCanvasElement, host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 16);

  const key = new THREE.DirectionalLight(0xffffff, 1.3);
  key.position.set(5, 8, 10);
  scene.add(key);

  const clay = (color: number, roughness = 0.62) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
  const WHITE = clay(0xf1f1ec);
  const LIME = clay(0xe6ff80, 0.5);
  const DARK = clay(0x1c1c1c, 0.42);
  const ORANGE = clay(0xff6a3d, 0.5);
  const METAL = new THREE.MeshStandardMaterial({ color: 0xd9d9d9, roughness: 0.28, metalness: 0.85 });

  /* ─── Objects ─── */

  function duck() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), LIME);
    body.scale.set(1.3, 0.92, 1.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), LIME);
    head.position.set(0.74, 0.95, 0);
    const beak = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16), ORANGE);
    beak.scale.set(1.25, 0.42, 1);
    beak.position.set(1.3, 0.86, 0);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.75, 24), LIME);
    tail.position.set(-1.24, 0.42, 0);
    tail.rotation.z = Math.PI / 2 + 0.7;
    g.add(body, head, beak, tail);
    const eye = new THREE.SphereGeometry(0.09, 16, 12);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(eye, DARK);
      e.position.set(1.04, 1.12, 0.33 * s);
      g.add(e);
    }
    return g;
  }

  function keycap() {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.95, 1.9, 6, 0.3), WHITE);
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.2, 1.46, 4, 0.09), WHITE);
    top.position.y = 0.5;

    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    x.fillStyle = '#141414';
    x.font = '700 92px "Geist Mono", ui-monospace, monospace';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('esc', 128, 136);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.2),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7 }),
    );
    label.rotation.x = -Math.PI / 2;
    label.position.y = 0.605;
    g.add(cap, top, label);
    return g;
  }

  function chip() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.32, 2.2, 4, 0.07), DARK));
    const die = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.1, 1.1, 3, 0.03), LIME);
    die.position.y = 0.2;
    g.add(die);
    const pin = new THREE.BoxGeometry(0.12, 0.07, 0.34);
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(pin, METAL);
        const along = -0.8 + i * 0.32;
        m.position.set(along, -0.06, 1.24);
        const holder = new THREE.Group();
        holder.add(m);
        holder.rotation.y = (side * Math.PI) / 2;
        g.add(holder);
      }
    }
    return g;
  }

  function mug() {
    const g = new THREE.Group();
    const profile = [
      [0, -1],
      [0.92, -1],
      [0.98, -0.9],
      [1.02, 1],
      [0.9, 1],
      [0.86, -0.8],
      [0, -0.8],
    ].map(([a, b]) => new THREE.Vector2(a, b));
    const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 56), WHITE);
    (body.material as THREE.Material).side = THREE.DoubleSide;
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.06, 48), LIME);
    coffee.position.y = 0.72;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.13, 16, 32, Math.PI), WHITE);
    handle.position.x = 1.0;
    handle.rotation.z = -Math.PI / 2;
    g.add(body, coffee, handle);
    return g;
  }

  const makers = [duck, keycap, chip, mug];
  const bases = [
    new THREE.Euler(0.15, -0.7, 0.12),
    new THREE.Euler(0.55, 0.6, -0.18),
    new THREE.Euler(0.95, 0.35, 0.25),
    new THREE.Euler(0.25, -0.45, 0.18),
  ];

  const things: Thing[] = makers.map((make, i) => {
    const group = make();
    scene.add(group);
    return { group, base: bases[i], target: new THREE.Vector3(), scale: 1, dir: i % 2 ? -1 : 1 };
  });

  /* ─── Layout per aspect ─── */

  function layout(aspect: number) {
    const wide: [number, number, number, number][] = [
      [-4.3, 1.7, 0, 1.1],
      [4.1, 2.1, -1, 1.0],
      [4.5, -2.0, 0.5, 0.95],
      [-3.9, -2.2, 0.5, 1.0],
    ];
    const tall: [number, number, number, number][] = [
      [-1.25, 3.7, 0, 0.62],
      [1.45, 3.95, -1, 0.58],
      [1.5, -3.85, 0.5, 0.58],
      [-1.3, -3.7, 0.5, 0.6],
    ];
    const spec = aspect >= 1 ? wide : tall;
    const squeeze = aspect >= 1 ? Math.min(1, aspect / 1.6) : 1;
    things.forEach((t, i) => {
      const [x, y, z, s] = spec[i];
      t.target.set(x * squeeze, y, z);
      t.scale = s;
    });
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    layout(camera.aspect);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  /* ─── Motion ─── */

  let progress = 0;
  let running = false;
  let visible = false;
  const cam = { x: 0, y: 0, tx: 0, ty: 0 };
  const start = performance.now();
  const from = new THREE.Vector3();

  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    cam.tx = ((e.clientX - r.left) / r.width - 0.5) * 1.2;
    cam.ty = -((e.clientY - r.top) / r.height - 0.5) * 0.8;
  });

  function frame() {
    const t = (performance.now() - start) / 1000;
    cam.x += (cam.tx - cam.x) * 0.05;
    cam.y += (cam.ty - cam.y) * 0.05;
    camera.position.x = cam.x;
    camera.position.y = cam.y;
    camera.lookAt(0, 0, 0);

    things.forEach((th, i) => {
      const local = ease(clamp01((progress - i * 0.07) / 0.62));
      from.copy(th.target).multiplyScalar(2.3).add(new THREE.Vector3(0, -5, 2));
      th.group.position.lerpVectors(from, th.target, local);
      th.group.position.y += Math.sin(t * 1.1 + i * 1.7) * 0.09 * local;
      const spin = (1 - local) * Math.PI * 1.6 * th.dir;
      th.group.rotation.set(
        th.base.x + spin * 0.4,
        th.base.y + spin + t * 0.22 * th.dir,
        th.base.z + Math.sin(t * 0.8 + i) * 0.06,
      );
      th.group.scale.setScalar(th.scale * (0.6 + 0.4 * local));
      th.group.visible = local > 0.001;
    });

    renderer.render(scene, camera);
    if (running) requestAnimationFrame(frame);
  }

  const run = () => {
    if (running || !visible || document.hidden) return;
    running = true;
    requestAnimationFrame(frame);
  };

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) run();
    else running = false;
  }).observe(host);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else run();
  });

  // The keycap label was drawn before the mono face may have loaded.
  document.fonts.ready.then(() => {
    const label = things[1].group.children[2] as THREE.Mesh;
    const mat = label.material as THREE.MeshStandardMaterial;
    const c = mat.map!.image as HTMLCanvasElement;
    const x = c.getContext('2d')!;
    x.clearRect(0, 0, c.width, c.height);
    x.fillStyle = '#141414';
    x.font = '700 92px "Geist Mono", ui-monospace, monospace';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('esc', 128, 136);
    mat.map!.needsUpdate = true;
  });

  return {
    setProgress(p: number) {
      progress = p;
      if (!running) frame();
    },
  };
}
