import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Four objects from an AI engineer's desk, modelled in code so there is no
 * file to download: a bowl of ramen, a PBT escape keycap, a chip with
 * gull-wing pins and laser-etched markings, and a glazed mug of matcha
 * latte. They fly in as the receipt rises and then idle around it.
 *
 * What makes them read crisp rather than clay: rendering above 1x on standard
 * screens, a rim light behind everything so each silhouette separates from the
 * black page, clearcoat and etched or printed detail on every surface, and
 * soft shadows where parts overlap (toppings on broth, handle on mug, pins).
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

/** Supersample 1x screens for clean edges, but keep the canvas under ~8 MP. */
function pixelRatio(w: number, h: number) {
  const want = Math.min(2, Math.max(1.5, window.devicePixelRatio));
  const budget = Math.sqrt(8e6 / Math.max(1, w * h));
  return Math.max(1, Math.min(want, budget));
}

const MONO = '"Geist Mono", ui-monospace, monospace';
const DISPLAY = '"Boldonse", "Geist Mono", sans-serif';

export function mountObjects(canvas: HTMLCanvasElement, host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  // Neutral keeps the site's lime and white true; ACES greyed them out.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Performance: the error check reads each shader's log right after linking,
  // which makes the browser wait for the driver to finish compiling. On
  // Windows (ANGLE/D3D11) that was ~2.5 s of frozen scrolling for 21 shaders.
  // Shaders are compiled in the background instead (compileAsync below).
  renderer.debug.checkShaderErrors = false;
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  // The environment lighting is generated in build() below, off the
  // critical path.
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 16);

  // Key from top right, carrying the shadows.
  const key = new THREE.DirectionalLight(0xfff4e6, 2.1);
  key.position.set(5, 8, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  // Rim from behind: a bright edge on every silhouette against the black.
  const rim = new THREE.DirectionalLight(0xffffff, 3.2);
  rim.position.set(-6, 5, -9);
  // Cool fill so the shadow side keeps its shape instead of going flat.
  const fill = new THREE.DirectionalLight(0xdde6ff, 0.55);
  fill.position.set(-7, -3, 6);
  scene.add(key, rim, fill);

  /* ─── Textures drawn on canvases ─── */

  // Canvas text is redrawn once the web fonts load, so labels never stay in
  // a fallback face.
  const redraws: (() => void)[] = [];
  function paint(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, srgb = true) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    const run = () => {
      x.clearRect(0, 0, w, h);
      draw(x);
      tex.needsUpdate = true;
    };
    run();
    redraws.push(run);
    return tex;
  }

  // Soft, low-frequency grain: small noise upscaled with linear filtering.
  // Used as a roughness map so surfaces catch light unevenly, like real plastic.
  const grain = paint(
    64,
    64,
    (x) => {
      const img = x.createImageData(64, 64);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 200 + Math.random() * 55;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    },
    false,
  );
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(3, 3);

  /* ─── Materials ─── */

  const PBT = new THREE.MeshPhysicalMaterial({
    color: 0xf2f1ec,
    roughness: 0.66,
    roughnessMap: grain,
    sheen: 0.35,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xffffff),
  });
  const CERAMIC = new THREE.MeshPhysicalMaterial({
    color: 0xf6f5f1,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
  });
  const EPOXY = new THREE.MeshPhysicalMaterial({
    color: 0x17171a,
    roughness: 0.55,
    roughnessMap: grain,
    clearcoat: 0.2,
    clearcoatRoughness: 0.5,
  });
  const TIN = new THREE.MeshStandardMaterial({ color: 0xdadde2, metalness: 1, roughness: 0.2 });

  /** A printed or etched layer that sits just on top of a surface. */
  const decal = (map: THREE.Texture, roughness: number, clearcoat = 0) =>
    new THREE.MeshPhysicalMaterial({
      map,
      transparent: true,
      roughness,
      clearcoat,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      depthWrite: false,
    });

  /* ─── Objects ─── */

  function ramen() {
    const g = new THREE.Group();
    // Seeded, so the noodles and onions land the same way on every visit.
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    // Bowl profile, inside to outside: a deep curved basin, a rolled rim,
    // the outer wall and a foot ring.
    const pts: [number, number][] = [];
    for (let k = 0; k <= 20; k++) {
      const a = (k / 20) * (Math.PI / 2);
      pts.push([1.12 * Math.sin(a), 0.45 - Math.cos(a)]);
    }
    for (let k = 1; k < 10; k++) {
      const a = Math.PI - (k / 10) * Math.PI;
      pts.push([1.165 + 0.045 * Math.cos(a), 0.45 + 0.045 * Math.sin(a)]);
    }
    const outer = (a: number): [number, number] => [1.21 * Math.sin(a), 0.45 - 1.12 * Math.cos(a)];
    for (let k = 0; k <= 20; k++) pts.push(outer(Math.PI / 2 - (k / 20) * (Math.PI / 2 - 0.47)));
    pts.push([0.56, -0.7], [0.52, -0.74], [0.44, -0.74], [0.42, -0.66], [0, -0.66]);
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 128), CERAMIC));

    // The classic ramen-bowl key pattern, on a band that hugs the outer wall.
    const keyTile = paint(256, 128, (x) => {
      x.strokeStyle = '#ff6a3d';
      x.lineCap = 'square';
      const u = 12;
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(0, 10);
      x.lineTo(256, 10);
      x.moveTo(0, 118);
      x.lineTo(256, 118);
      x.stroke();
      x.lineWidth = 9;
      for (const ox of [0, 128]) {
        x.beginPath();
        const P = (px: number, py: number) => [ox + 14 + px * u, 26 + py * u] as const;
        const path = [[0, 7], [0, 0], [8, 0], [8, 6], [3, 6], [3, 3], [5, 3]];
        path.forEach(([px, py], i) => (i ? x.lineTo(...P(px, py)) : x.moveTo(...P(px, py))));
        x.moveTo(...P(0, 7));
        x.lineTo(...P(9.4, 7));
        x.stroke();
      }
    });
    keyTile.wrapS = THREE.RepeatWrapping;
    keyTile.repeat.set(7, 1);
    const bandPts: THREE.Vector2[] = [];
    for (let k = 0; k <= 16; k++) {
      const a = 1.02 + (k / 16) * 0.38;
      const [r, y] = outer(a);
      bandPts.push(new THREE.Vector2(r + 0.004, y));
    }
    const bandMat = decal(keyTile, 0.2, 1);
    bandMat.side = THREE.DoubleSide;
    g.add(new THREE.Mesh(new THREE.LatheGeometry(bandPts, 128), bandMat));

    // Broth: glossy, with oil beading on top.
    const broth = paint(1024, 1024, (x) => {
      const c = 512;
      const base = x.createRadialGradient(c, c, 60, c, c, 512);
      base.addColorStop(0, '#f2bf6e');
      base.addColorStop(0.75, '#e19b45');
      base.addColorStop(1, '#b8732c');
      x.fillStyle = base;
      x.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 140; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 470;
        const s = 3 + rand() * 13;
        x.fillStyle = 'rgba(255, 226, 150, 0.55)';
        x.beginPath();
        x.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, s, s * 0.85, rand() * 3, 0, Math.PI * 2);
        x.fill();
        x.strokeStyle = 'rgba(140, 80, 20, 0.35)';
        x.lineWidth = 1.5;
        x.stroke();
      }
    });
    const soup = new THREE.Mesh(
      new THREE.CircleGeometry(1.08, 96),
      new THREE.MeshPhysicalMaterial({ map: broth, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }),
    );
    soup.rotation.x = -Math.PI / 2;
    soup.position.y = 0.2;
    g.add(soup);

    // Noodles: wavy strands that dip in and out of the broth, mostly at the
    // front so the toppings keep the back.
    const NOODLE = new THREE.MeshPhysicalMaterial({ color: 0xf2d27c, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const strands: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 16; k++) {
      let px = (rand() - 0.5) * 1.1;
      let pz = 0.05 + rand() * 0.6;
      let dir = rand() * Math.PI * 2;
      const curvePts: THREE.Vector3[] = [];
      for (let i = 0; i < 12; i++) {
        dir += (rand() - 0.5) * 1.6;
        px += Math.cos(dir) * 0.13;
        pz += Math.sin(dir) * 0.13;
        const len = Math.hypot(px, pz);
        if (len > 0.9) {
          px *= 0.9 / len;
          pz *= 0.9 / len;
          dir += Math.PI * 0.6;
        }
        curvePts.push(new THREE.Vector3(px, 0.2 + 0.03 * Math.sin(i * 1.7 + k), pz));
      }
      strands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 90, 0.032, 8));
    }
    g.add(new THREE.Mesh(mergeGeometries(strands), NOODLE));

    // Nori, standing at the back: a sheet curved to the bowl, with the
    // pressed-fibre streaks and dull green sheen of real seaweed.
    const fibre = paint(512, 512, (x) => {
      x.fillStyle = '#18271b';
      x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) {
        const light = rand() > 0.5;
        x.strokeStyle = light ? `rgba(70, 110, 72, ${0.12 + rand() * 0.2})` : `rgba(4, 10, 6, ${0.2 + rand() * 0.3})`;
        x.lineWidth = 1 + rand() * 3;
        const px = rand() * 512;
        const py = rand() * 512;
        const a = (rand() - 0.5) * 0.9;
        const len = 20 + rand() * 70;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
        x.stroke();
      }
    });
    const sheet = new THREE.PlaneGeometry(0.85, 0.95, 24, 1);
    const sp = sheet.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const u = sp.getX(i) / 0.425;
      sp.setZ(i, -0.07 * u * u);
    }
    sheet.computeVertexNormals();
    const nori = new THREE.Mesh(
      sheet,
      new THREE.MeshPhysicalMaterial({
        map: fibre,
        roughness: 0.6,
        sheen: 0.6,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color(0x4f7a52),
        side: THREE.DoubleSide,
      }),
    );
    nori.position.set(-0.05, 0.58, -0.78);
    nori.rotation.set(-0.28, 0.12, 0.04);
    g.add(nori);

    // Chashu: two rolled pork slices with the fat swirl showing.
    const swirl = paint(512, 512, (x) => {
      x.fillStyle = '#c7856a';
      x.fillRect(0, 0, 512, 512);
      x.strokeStyle = '#f3dcc6';
      x.lineWidth = 16;
      x.beginPath();
      for (let t = 0; t < Math.PI * 7; t += 0.05) {
        const r = 14 + t * 10.5;
        const px = 256 + Math.cos(t) * r;
        const py = 256 + Math.sin(t) * r;
        t ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
      x.strokeStyle = '#6a3018';
      x.lineWidth = 34;
      x.beginPath();
      x.arc(256, 256, 238, 0, Math.PI * 2);
      x.stroke();
    });
    const PORK_SIDE = new THREE.MeshPhysicalMaterial({ color: 0x7a3a1e, roughness: 0.5, clearcoat: 0.6 });
    const PORK_TOP = new THREE.MeshPhysicalMaterial({ map: swirl, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    for (const [x, z, ry, tilt] of [
      [0.5, -0.32, 0.4, 0.12],
      [0.62, 0.02, 1.4, 0.2],
    ]) {
      const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 64), [PORK_SIDE, PORK_TOP, PORK_SIDE]);
      slice.position.set(x, 0.26, z);
      slice.rotation.set(tilt, ry, -0.08);
      g.add(slice);
    }

    // A soft-boiled egg, halved, jammy side up.
    const yolk = paint(256, 256, (x) => {
      x.fillStyle = '#fbf6ec';
      x.fillRect(0, 0, 256, 256);
      const y = x.createRadialGradient(128, 128, 10, 128, 128, 74);
      y.addColorStop(0, '#ffb12e');
      y.addColorStop(0.75, '#f58a12');
      y.addColorStop(1, '#f7c46a');
      x.fillStyle = y;
      x.beginPath();
      x.arc(128, 128, 74, 0, Math.PI * 2);
      x.fill();
    });
    const EGG_WHITE = new THREE.MeshPhysicalMaterial({ color: 0xd9a46a, roughness: 0.35, clearcoat: 0.7 });
    const EGG_CUT = new THREE.MeshPhysicalMaterial({ map: yolk, roughness: 0.3, clearcoat: 0.6 });
    for (const [x, z, ry] of [
      [-0.52, -0.3, 0.5],
      [-0.2, -0.5, -0.4],
    ]) {
      const egg = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), EGG_WHITE);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.24, 48), EGG_CUT);
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.001;
      egg.add(shell, face);
      egg.scale.set(1, 1, 1.35);
      egg.position.set(x, 0.27, z);
      egg.rotation.set(0.18, ry, 0.1);
      g.add(egg);
    }

    // Narutomaki: white fish cake with a pink swirl.
    const naruto = paint(256, 256, (x) => {
      x.fillStyle = '#fbf8f3';
      x.fillRect(0, 0, 256, 256);
      x.strokeStyle = '#f0619a';
      x.lineWidth = 12;
      x.beginPath();
      for (let t = 0; t < Math.PI * 5; t += 0.05) {
        const r = 4 + t * 6.5;
        const px = 128 + Math.cos(t) * r;
        const py = 128 + Math.sin(t) * r;
        t ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    });
    const NARUTO_SIDE = new THREE.MeshPhysicalMaterial({ color: 0xf6f1ea, roughness: 0.5 });
    const NARUTO_TOP = new THREE.MeshPhysicalMaterial({ map: naruto, roughness: 0.45, clearcoat: 0.3 });
    const fishcake = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 40), [NARUTO_SIDE, NARUTO_TOP, NARUTO_SIDE]);
    fishcake.position.set(0.28, 0.25, 0.52);
    fishcake.rotation.set(0.15, 0.3, -0.1);
    g.add(fishcake);

    // Menma, a few bamboo-shoot strips.
    const MENMA = new THREE.MeshPhysicalMaterial({ color: 0xc8954a, roughness: 0.5, clearcoat: 0.4 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.04, 0.07, 2, 0.015), MENMA);
      m.position.set(-0.62 + i * 0.06, 0.24 + i * 0.008, 0.2 + i * 0.09);
      m.rotation.set(0, 0.6 + i * 0.25, 0.05);
      g.add(m);
    }

    // Spring onion rings scattered over everything.
    const ONION = new THREE.MeshPhysicalMaterial({ color: 0x8fd14f, roughness: 0.4, clearcoat: 0.6 });
    const ring = new THREE.TorusGeometry(0.04, 0.013, 8, 20);
    const onions = new THREE.InstancedMesh(ring, ONION, 34);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (let i = 0; i < 34; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.8;
      e.set(Math.PI / 2 + (rand() - 0.5) * 0.6, rand() * 3, (rand() - 0.5) * 0.6);
      q.setFromEuler(e);
      m4.compose(new THREE.Vector3(Math.cos(a) * r, 0.31 + rand() * 0.03, Math.sin(a) * r * 0.9 + 0.1), q, new THREE.Vector3(1, 1, 1));
      onions.setMatrixAt(i, m4);
    }
    g.add(onions);

    // Chopsticks resting across the rim: black lacquer with lime tips.
    const LACQUER = new THREE.MeshPhysicalMaterial({ color: 0x141414, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
    const TIP = new THREE.MeshPhysicalMaterial({ color: 0xe6ff80, roughness: 0.3, clearcoat: 1 });
    for (const dz of [-0.06, 0.08]) {
      const stick = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 2.9, 24), LACQUER);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.5, 24), TIP);
      tip.position.y = 1.2;
      stick.add(body, tip);
      stick.rotation.set(0, 0, Math.PI / 2 - 0.08);
      stick.position.set(0.15, 0.55, 0.42 + dz);
      stick.rotation.y = dz * 1.5;
      g.add(stick);
    }
    return g;
  }

  function keycap() {
    const g = new THREE.Group();
    const W = 1.9;
    const H = 0.9;
    const taper = 0.19;

    // A rounded box tapered towards the top, like a real keycap. Normals are
    // carried through the taper analytically (inverse-transpose of the
    // stretch) so the rounded edges stay smooth instead of faceting.
    const geo = new RoundedBoxGeometry(W, H, W, 8, 0.24);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const nor = geo.attributes.normal as THREE.BufferAttribute;
    const ds = -taper / H;
    const n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const x0 = pos.getX(i);
      const y = pos.getY(i);
      const z0 = pos.getZ(i);
      const s = 1 - taper * ((y + H / 2) / H);
      pos.setXYZ(i, x0 * s, y, z0 * s);
      n.fromBufferAttribute(nor, i);
      n.set(n.x / s, n.y - ((x0 * n.x + z0 * n.z) * ds) / s, n.z / s).normalize();
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    g.add(new THREE.Mesh(geo, PBT));

    // Legend, plus a faint shading that reads as the dished top.
    const legend = paint(512, 512, (x) => {
      const dish = x.createRadialGradient(256, 256, 40, 256, 256, 256);
      dish.addColorStop(0, 'rgba(0,0,0,0.07)');
      dish.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = dish;
      x.fillRect(0, 0, 512, 512);
      x.fillStyle = '#222222';
      x.font = `700 150px ${MONO}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('esc', 256, 262);
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 1.14), decal(legend, 0.66));
    top.rotation.x = -Math.PI / 2;
    top.position.y = H / 2 + 0.002;
    g.add(top);
    return g;
  }

  function chip() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.3, 2.2, 6, 0.05), EPOXY));

    const marks = paint(1024, 1024, (x) => {
      // Pin-one dimple.
      x.fillStyle = '#060607';
      x.beginPath();
      x.arc(130, 130, 38, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.14)';
      x.lineWidth = 4;
      x.stroke();
      // A lime maker's mark.
      x.fillStyle = '#e6ff80';
      x.beginPath();
      x.roundRect(422, 230, 180, 180, 22);
      x.fill();
      x.fillStyle = '#111111';
      x.font = `800 104px ${MONO}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('AI', 512, 326);
      // Laser-etched part number.
      x.fillStyle = 'rgba(190,190,190,0.82)';
      x.font = `700 80px ${MONO}`;
      x.fillText('JWP-NPU 01', 512, 560);
      x.font = `500 52px ${MONO}`;
      x.fillText('NEURAL ENGINE', 512, 668);
      x.font = `500 42px ${MONO}`;
      x.fillStyle = 'rgba(190,190,190,0.6)';
      x.fillText('2026 · MADE IN INDIA', 512, 760);
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 2.08), decal(marks, 0.7));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.152;
    g.add(top);

    // Gull-wing leads: a flat ribbon swept along a bent path, ten a side.
    const path = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.04, 0, 0),
        new THREE.Vector3(0.1, 0, 0),
        new THREE.Vector3(0.17, -0.05, 0),
        new THREE.Vector3(0.21, -0.17, 0),
        new THREE.Vector3(0.27, -0.215, 0),
        new THREE.Vector3(0.4, -0.215, 0),
      ],
      false,
      'catmullrom',
      0.2,
    );
    const ribbon = new THREE.Shape();
    ribbon.moveTo(-0.045, -0.017);
    ribbon.lineTo(0.045, -0.017);
    ribbon.lineTo(0.045, 0.017);
    ribbon.lineTo(-0.045, 0.017);
    ribbon.closePath();
    const lead = new THREE.ExtrudeGeometry(ribbon, { steps: 28, bevelEnabled: false, extrudePath: path });
    const leads: THREE.BufferGeometry[] = [];
    const m = new THREE.Matrix4();
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < 10; i++) {
        const piece = lead.clone();
        piece.applyMatrix4(m.makeTranslation(1.08, -0.03, -0.81 + i * 0.18));
        piece.applyMatrix4(m.makeRotationY((side * Math.PI) / 2));
        leads.push(piece);
      }
    }
    g.add(new THREE.Mesh(mergeGeometries(leads), TIN));
    return g;
  }

  function mug() {
    const g = new THREE.Group();

    // Profile, inside to outside: floor, inner wall, a rolled rim, the
    // slightly tapered outer wall, and a foot ring underneath.
    const pts: [number, number][] = [
      [0, -0.8],
      [0.8, -0.8],
      [0.86, -0.76],
      [0.9, -0.6],
      [0.93, 0.9],
    ];
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI - (k / 10) * Math.PI;
      pts.push([0.965 + 0.035 * Math.cos(a), 0.9 + 0.035 * Math.sin(a)]);
    }
    pts.push([0.96, -0.82], [0.95, -0.9], [0.92, -0.96], [0.88, -0.99], [0.8, -1], [0.74, -0.98], [0.7, -0.94], [0, -0.94]);
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(
        pts.map(([r, y]) => new THREE.Vector2(r, y)),
        128,
      ),
      CERAMIC,
    );
    g.add(body);

    // Matcha latte with a heart poured on top.
    const foam = paint(1024, 1024, (x) => {
      const c = 512;
      const base = x.createRadialGradient(c, c, 120, c, c, 512);
      base.addColorStop(0, '#c5e37a');
      base.addColorStop(0.82, '#a9cf58');
      base.addColorStop(1, '#7da23a');
      x.fillStyle = base;
      x.fillRect(0, 0, 1024, 1024);
      x.save();
      x.filter = 'blur(10px)';
      x.fillStyle = '#f5f2e1';
      x.beginPath();
      x.moveTo(c, 760);
      x.bezierCurveTo(300, 600, 250, 420, 360, 340);
      x.bezierCurveTo(440, 285, 505, 330, c, 400);
      x.bezierCurveTo(519, 330, 584, 285, 664, 340);
      x.bezierCurveTo(774, 420, 724, 600, c, 760);
      x.fill();
      x.restore();
      x.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 380 + Math.random() * 100;
        x.beginPath();
        x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 3 + Math.random() * 6, 0, Math.PI * 2);
        x.fill();
      }
    });
    const latte = new THREE.Mesh(
      new THREE.CircleGeometry(0.925, 96),
      new THREE.MeshPhysicalMaterial({ map: foam, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
    );
    latte.rotation.x = -Math.PI / 2;
    latte.position.y = 0.7;
    g.add(latte);

    // The print, on a band that follows the outer wall's taper.
    const print = paint(1024, 512, (x) => {
      x.fillStyle = '#111111';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const lines = ['IT WORKS ON', 'MY MACHINE'];
      let size = 120;
      x.font = `400 ${size}px ${DISPLAY}`;
      const widest = Math.max(...lines.map((l) => x.measureText(l).width));
      size = Math.floor((size * 860) / widest);
      x.font = `400 ${size}px ${DISPLAY}`;
      lines.forEach((l, i) => x.fillText(l, 512, 256 + (i - 0.5) * size * 1.45));
    });
    const wallR = (y: number) => 0.96 + ((y + 0.82) / 1.72) * 0.04 + 0.004;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(wallR(0.45), wallR(-0.35), 0.8, 128, 1, true, -0.85, 1.7),
      decal(print, 0.2, 1),
    );
    band.position.y = 0.05;
    g.add(band);

    const handlePath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 0.62, 0),
      new THREE.Vector3(1.35, 0.66, 0),
      new THREE.Vector3(1.62, 0.35, 0),
      new THREE.Vector3(1.6, -0.15, 0),
      new THREE.Vector3(1.35, -0.45, 0),
      new THREE.Vector3(0.95, -0.5, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(handlePath, 96, 0.1, 24), CERAMIC);
    handle.scale.z = 1.25;
    g.add(handle);
    return g;
  }

  const makers = [ramen, keycap, chip, mug];
  const bases = [
    // Tipped well forward so the toppings face the camera.
    new THREE.Euler(0.72, -0.35, 0.06),
    new THREE.Euler(0.55, 0.3, -0.12),
    new THREE.Euler(0.95, 0.35, 0.25),
    // Tipped towards the camera so the latte art shows.
    new THREE.Euler(0.62, -0.45, 0.1),
  ];

  // Filled one model per task by build() below, so no single task blocks.
  const things: Thing[] = [];
  const addThing = (i: number) => {
    const group = makers[i]();
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.receiveShadow = true;
      // Printed and etched layers are transparent and should not cast.
      o.castShadow = !(o.material as THREE.Material).transparent;
    });
    scene.add(group);
    things.push({ group, base: bases[i], target: new THREE.Vector3(), scale: 1, dir: i % 2 ? -1 : 1 });
  };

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
    renderer.setPixelRatio(pixelRatio(w, h));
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

  /* ─── Drag to spin ───
     Grab an object and drag sideways to spin it; let go and it coasts, then
     eases back to its modelled front. The canvas never takes pointer events
     (the receipt and headline sit over it), so the host listens and a ray
     decides which object, if any, is under the pointer. */

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const spin = makers.map(() => 0);
  const fling = makers.map(() => 0);
  let grab: { i: number; x: number; id: number } | null = null;
  let hoverAt: { x: number; y: number } | null = null;

  const pick = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(things.map((t) => t.group), true)[0];
    if (!hit) return -1;
    return things.findIndex((t) => {
      for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) if (o === t.group) return true;
      return false;
    });
  };
  // The receipt, its button and other controls keep their own behaviour.
  const ignore = (e: PointerEvent) => (e.target as HTMLElement).closest('a, button, .rc__paper');

  // Sideways drags reach the script on touch screens; vertical ones still
  // scroll the page.
  host.style.touchAction = 'pan-y pinch-zoom';

  host.addEventListener('pointerdown', (e) => {
    if (ignore(e)) return;
    const i = pick(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault(); // no text selection while dragging over the headline
    grab = { i, x: e.clientX, id: e.pointerId };
    fling[i] = 0;
    host.setPointerCapture(e.pointerId);
    host.style.cursor = 'grabbing';
  });
  host.addEventListener('pointermove', (e) => {
    if (grab && e.pointerId === grab.id) {
      const v = (e.clientX - grab.x) * 0.012;
      grab.x = e.clientX;
      spin[grab.i] += v;
      fling[grab.i] = v;
    } else if (e.pointerType === 'mouse') {
      hoverAt = ignore(e) ? null : { x: e.clientX, y: e.clientY };
    }
  });
  const release = (e: PointerEvent) => {
    if (!grab || e.pointerId !== grab.id) return;
    grab = null;
    host.style.cursor = '';
  };
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', release);
  host.addEventListener('pointerleave', () => {
    hoverAt = null;
    if (!grab) host.style.cursor = '';
  });

  /* ─── Build without blocking ───
     Nothing is drawn until every shader has compiled in the background:
     drawing earlier blocks the main thread until the driver finishes. */

  let compiled = false;
  let readyAt = 0;
  const nextTask = () => new Promise<void>((r) => window.setTimeout(r, 0));

  async function build() {
    await nextTask(); // the WebGL context was just created; give the page a frame
    // Environment lighting. PMREMGenerator compiles its shaders and draws
    // with them at once, which waited ~0.5 s for the driver on Windows. A dry
    // run swaps drawing for compileAsync, so it only *starts* every compile
    // (its internal blur/GGX shaders included); the real run then reuses the
    // finished programs and takes ~20 ms.
    const room = new RoomEnvironment();
    const dry = new THREE.PMREMGenerator(renderer);
    const pending: Promise<unknown>[] = [];
    const draw = renderer.render;
    renderer.render = (s, c) => void pending.push(renderer.compileAsync(s, c));
    try {
      dry.fromScene(room, 0.02).dispose();
    } finally {
      renderer.render = draw;
    }
    await Promise.all(pending);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(room, 0.02).texture;
    pmrem.dispose();
    dry.dispose(); // only now: its materials kept the compiled programs alive

    for (let i = 0; i < makers.length; i++) {
      await nextTask();
      addThing(i);
    }
    layout(camera.aspect);

    await renderer.compileAsync(scene, camera);

    // One practice draw per object. Compiling is not the whole cost: the
    // driver finishes its work (shadow pass and texture uploads included) at
    // the first real draw, which froze the page as the objects flew in. Off
    // screen only, since these frames are not meant to be seen.
    for (const th of things) {
      if (visible) break;
      things.forEach((o) => (o.group.visible = o === th));
      th.group.position.copy(th.target);
      th.group.scale.setScalar(th.scale);
      renderer.render(scene, camera);
      await new Promise((r) => window.setTimeout(r, 80));
    }
  }

  build()
    .catch(() => undefined) // worst case it draws anyway, as it used to
    .then(() => {
      compiled = true;
      readyAt = performance.now();
      if (!running) frame();
    });

  function frame() {
    if (!compiled) {
      if (running) requestAnimationFrame(frame);
      return;
    }
    const t = (performance.now() - start) / 1000;
    cam.x += (cam.tx - cam.x) * 0.05;
    cam.y += (cam.ty - cam.y) * 0.05;
    camera.position.x = cam.x;
    camera.position.y = cam.y;
    camera.lookAt(0, 0, 0);

    // Ready only after the visitor got here: fly in rather than pop in, which
    // also spreads the objects' first draws over several frames.
    const arrive = clamp01((performance.now() - readyAt) / 900);

    // At most one ray per frame for the hover cursor.
    if (hoverAt && !grab) {
      host.style.cursor = pick(hoverAt.x, hoverAt.y) >= 0 ? 'grab' : '';
      hoverAt = null;
    }

    things.forEach((th, i) => {
      if (grab?.i !== i) {
        spin[i] += fling[i];
        fling[i] *= 0.92;
        // Wrap to the short way round, then settle back to the front.
        spin[i] = Math.atan2(Math.sin(spin[i]), Math.cos(spin[i])) * 0.97;
      }
      const local = ease(clamp01((progress * arrive - i * 0.07) / 0.62));
      from.copy(th.target).multiplyScalar(2.3).add(new THREE.Vector3(0, -5, 2));
      th.group.position.lerpVectors(from, th.target, local);
      th.group.position.y += Math.sin(t * 1.1 + i * 1.7) * 0.09 * local;
      const spinIn = (1 - local) * Math.PI * 1.6 * th.dir;
      th.group.rotation.set(
        th.base.x + spinIn * 0.4,
        // A gentle sway rather than a full spin: each object keeps its
        // modelled front (beak, legend, print, markings) towards the camera.
        th.base.y + spinIn + Math.sin(t * 0.4 + i * 1.3) * 0.45 * th.dir + spin[i],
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

  // Labels were first drawn before the web fonts may have loaded.
  document.fonts.ready.then(() => {
    redraws.forEach((r) => r());
    if (!running) frame();
  });

  return {
    setProgress(p: number) {
      progress = p;
      if (!running) frame();
    },
  };
}
