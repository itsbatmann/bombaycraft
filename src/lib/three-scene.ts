import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/* "Scuba Diver" by turelljc, CC BY 4.0 (credited in the footer). The procedural diver stands in until it loads. */
export const DIVER_MODEL_URL = "/scuba_diver/scene.gltf";

/*
  The studio's optics, built from geometry: glass lens elements, matte
  mounts and one electric-blue ring, drifting in a pale room. The camera
  leans with the pointer, the cluster turns with the scroll. Everything is
  procedural; no model files are loaded.
*/

/* A tiny clock on performance.now(); THREE.Clock is deprecated. */
function makeClock() {
  const start = performance.now();
  let last = start;
  return {
    elapsed: () => (performance.now() - start) / 1000,
    delta: () => {
      const now = performance.now();
      const d = (now - last) / 1000;
      last = now;
      return d;
    },
  };
}

export type Scene3D = {
  setPointer: (x: number, y: number) => void;
  setScroll: (p: number) => void;
  setVisible: (v: boolean) => void;
  dispose: () => void;
};

const PALE = 0xf6f6fc;
const SLATE = 0xa9afd8;
const BLUE = 0x2a3cff;

function lensGeometry(radius: number, thickness: number) {
  // A biconvex lens: two shallow spherical caps joined at the rim.
  const pts: THREE.Vector2[] = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = Math.sin(t * Math.PI) * radius;
    const y = (t - 0.5) * thickness * Math.sin(t * Math.PI) ** 0.25;
    pts.push(new THREE.Vector2(Math.max(r, 0.001), y));
  }
  return new THREE.LatheGeometry(pts, 64);
}

export function createScene(canvas: HTMLCanvasElement, opts: { ground: number; light?: boolean } ): Scene3D {
  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  renderer.setClearColor(opts.ground, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(opts.ground, 10, 22);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0, 11);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 6);
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xc9ccdf, 0.8));

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xdfe6ff,
    roughness: 0.04,
    metalness: 0,
    transmission: mobile ? 0 : 0.9,
    opacity: mobile ? 0.55 : 1,
    transparent: mobile,
    thickness: 2.2,
    ior: 1.52,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.3,
    specularIntensity: 1,
  });
  const matte = new THREE.MeshStandardMaterial({ color: PALE, roughness: 0.55, metalness: 0 });
  const slate = new THREE.MeshStandardMaterial({ color: SLATE, roughness: 0.4, metalness: 0.05 });
  const blue = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.28, metalness: 0 });

  const group = new THREE.Group();
  scene.add(group);

  type Drift = { mesh: THREE.Mesh; base: THREE.Vector3; spin: THREE.Vector3; phase: number; amp: number };
  const drifts: Drift[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const place = (mesh: THREE.Mesh, spread = 1) => {
    const base = new THREE.Vector3((rnd() - 0.5) * 9 * spread, (rnd() - 0.5) * 5 * spread, (rnd() - 0.5) * 5);
    mesh.position.copy(base);
    mesh.rotation.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI);
    drifts.push({ mesh, base, spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.25), phase: rnd() * Math.PI * 2, amp: 0.15 + rnd() * 0.25 });
    group.add(mesh);
  };

  const lensBig = lensGeometry(1.5, 0.55);
  const lensSmall = lensGeometry(0.9, 0.4);
  const count = mobile ? 0.6 : 1;
  for (let i = 0; i < Math.round(4 * count); i++) place(new THREE.Mesh(i % 2 ? lensBig : lensSmall, glass));
  for (let i = 0; i < Math.round(5 * count); i++) place(new THREE.Mesh(new THREE.CapsuleGeometry(0.28 + rnd() * 0.2, 0.9 + rnd() * 1.2, 8, 24), i % 3 ? matte : slate));
  for (let i = 0; i < 3; i++) place(new THREE.Mesh(new THREE.TorusGeometry(0.9 + rnd() * 0.6, 0.16, 32, 96), i === 0 ? blue : matte));
  for (let i = 0; i < Math.round(3 * count); i++) place(new THREE.Mesh(new THREE.SphereGeometry(0.32 + rnd() * 0.25, 48, 32), i === 1 ? blue : matte));
  const hero = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.5, 72), slate);
  place(hero, 0.4);

  const target = new THREE.Vector2(0, 0);
  const pointer = new THREE.Vector2(0, 0);
  let scroll = 0;
  let scrollEased = 0;
  let visible = true;
  let alive = true;
  let raf = 0;

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = makeClock();
  const loop = () => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const t = clock.elapsed();
    pointer.lerp(target, 0.06);
    scrollEased += (scroll - scrollEased) * 0.08;

    for (const d of drifts) {
      d.mesh.rotation.x += d.spin.x * 0.01;
      d.mesh.rotation.y += d.spin.y * 0.01;
      d.mesh.rotation.z += d.spin.z * 0.01;
      d.mesh.position.y = d.base.y + Math.sin(t * 0.6 + d.phase) * d.amp;
      d.mesh.position.x = d.base.x + Math.cos(t * 0.4 + d.phase) * d.amp * 0.5;
    }
    group.rotation.y = pointer.x * 0.22 + scrollEased * 0.9;
    group.rotation.x = -pointer.y * 0.16 + scrollEased * 0.25;
    camera.position.x = pointer.x * 0.6;
    camera.position.y = pointer.y * 0.4 - scrollEased * 1.2;
    camera.lookAt(0, -scrollEased * 0.6, 0);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    setPointer: (x, y) => target.set(x, y),
    setScroll: (p) => {
      scroll = p;
    },
    setVisible: (v) => {
      visible = v;
    },
    dispose: () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      glass.dispose();
      matte.dispose();
      slate.dispose();
      blue.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}

/* One lens element on a pale ground, turned by the scroll: the second and last 3D moment. */
export function createOrbit(canvas: HTMLCanvasElement, ground: number): Scene3D {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(ground, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, 0, 7.5);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9ccdf, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 5, 6);
  scene.add(key);

  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    transmission: mobile ? 0 : 0.96,
    opacity: mobile ? 0.6 : 1,
    transparent: mobile,
    thickness: 1.6,
    ior: 1.5,
    clearcoat: 1,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 32, 128), new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.3 }));
  const lens = new THREE.Mesh(lensGeometry(1.6, 0.6), glass);
  lens.rotation.x = Math.PI / 2;
  const group = new THREE.Group();
  group.add(lens, ring);
  scene.add(group);

  let scroll = 0;
  let eased = 0;
  const target = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  let visible = true;
  let alive = true;
  let raf = 0;

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = makeClock();
  const loop = () => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const t = clock.elapsed();
    eased += (scroll - eased) * 0.08;
    pointer.lerp(target, 0.06);
    group.rotation.y = eased * Math.PI * 1.2 + pointer.x * 0.3 + t * 0.05;
    group.rotation.x = 0.35 + eased * 0.6 - pointer.y * 0.2;
    group.position.y = Math.sin(t * 0.7) * 0.08;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    setPointer: (x, y) => target.set(x, y),
    setScroll: (p) => {
      scroll = p;
    },
    setVisible: (v) => {
      visible = v;
    },
    dispose: () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      lens.geometry.dispose();
      ring.geometry.dispose();
      glass.dispose();
      (ring.material as THREE.Material).dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}

/*
  The dive. A stylised diver, built from the same matte capsules as the
  hero, descends from a bright surface to a dark seabed as the page
  scrolls; bubbles rise, the light fades with depth, and the blue ring
  waits on the sand. Procedural throughout; no model files are loaded.
*/
export function createDive(canvas: HTMLCanvasElement): Scene3D {
  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const surface = new THREE.Color(0xc7d4ff);
  const deep = new THREE.Color(0x111c4f);
  const water = surface.clone();
  const scene = new THREE.Scene();
  scene.background = water;
  scene.fog = new THREE.FogExp2(water.getHex(), 0.055);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(2, 10, 4);
  const fill = new THREE.HemisphereLight(0xdfe6ff, 0x1b2a6b, 0.9);
  scene.add(sun, fill);

  const white = new THREE.MeshStandardMaterial({ color: 0xf6f6fc, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1d2e, roughness: 0.35 });
  const slate = new THREE.MeshStandardMaterial({ color: 0xa9afd8, roughness: 0.4 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x2a3cff, roughness: 0.3 });

  // The diver, head-down, arms forward, built along its own -Y axis.
  const diver = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.9, 8, 24), white);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), white);
  head.position.y = -0.95;
  const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 32), dark);
  mask.rotation.x = Math.PI / 2;
  mask.position.set(0, -1.0, 0.26);
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.8, 8, 20), slate);
  tank.position.set(0, 0.05, -0.42);
  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 12, 32), dark);
  valve.position.set(0, 0.55, -0.42);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.85, 6, 16), white);
  const armR = armL.clone();
  armL.position.set(-0.3, -1.25, 0.05);
  armR.position.set(0.3, -1.25, 0.05);
  armL.rotation.z = 0.12;
  armR.rotation.z = -0.12;
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  for (const [leg, x] of [
    [legL, -0.17],
    [legR, 0.17],
  ] as const) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.95, 6, 16), white);
    thigh.position.y = -0.55;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.04), dark);
    fin.position.set(0, -1.3, 0.05);
    leg.add(thigh, fin);
    leg.position.set(x, 0.55, 0);
    leg.rotation.x = Math.PI;
  }
  const rig = new THREE.Group();
  rig.add(torso, head, mask, tank, valve, armL, armR, legL, legR);
  diver.add(rig);
  diver.rotation.z = 0.08;
  scene.add(diver);

  // A real diver model replaces the capsules when one is present. The
  // model is normalised to the same height, turned head-down, and its
  // first animation clip (a swim, usually) is played.
  let mixer: THREE.AnimationMixer | null = null;
  let hasModel = false;
  let modelHolder: THREE.Group | null = null;
  new GLTFLoader().load(
    DIVER_MODEL_URL,
    (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const centre = box.getCenter(new THREE.Vector3());
      const s = 2.8 / Math.max(size.y, 0.001);
      model.position.sub(centre).multiplyScalar(s);
      model.scale.setScalar(s);
      const holder = new THREE.Group();
      holder.add(model);
      // The model stands upright facing +Z. Turn it head-down, face toward the camera side.
      holder.rotation.set(0, -0.7, Math.PI);
      modelHolder = holder;
      model.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          const m = o.material as THREE.MeshStandardMaterial;
          if ("envMapIntensity" in m) m.envMapIntensity = 0.6;
          o.castShadow = false;
        }
      });
      if (gltf.animations.length) {
        mixer = new THREE.AnimationMixer(model);
        mixer.clipAction(gltf.animations[0]).play();
      }
      rig.visible = false;
      diver.add(holder);
      hasModel = true;
    },
    undefined,
    () => {
      /* no model at the path: the procedural diver stays */
    },
  );

  // The surface, seen from below: a sheet of slow waves that catches the light.
  const surfGeo = new THREE.PlaneGeometry(90, 90, 48, 48);
  const surfMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const surf = new THREE.Mesh(surfGeo, surfMat);
  surf.rotation.x = Math.PI / 2;
  surf.position.y = 4.2;
  scene.add(surf);
  const surfBase = (surfGeo.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;

  // Caustics on the sand: a small canvas of drifting light rings, redrawn a few times a second.
  const cauCanvas = document.createElement("canvas");
  cauCanvas.width = cauCanvas.height = 256;
  const cg = cauCanvas.getContext("2d");
  const cauTex = new THREE.CanvasTexture(cauCanvas);
  cauTex.wrapS = cauTex.wrapT = THREE.RepeatWrapping;
  cauTex.repeat.set(6, 6);
  let cauTick = 0;
  const drawCaustics = (t: number) => {
    if (!cg) return;
    cg.fillStyle = "#6c74a8";
    cg.fillRect(0, 0, 256, 256);
    cg.strokeStyle = "rgba(255,255,255,0.55)";
    cg.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      const x = 128 + Math.sin(t * 0.7 + i * 1.9) * 110;
      const y = 128 + Math.cos(t * 0.5 + i * 2.3) * 110;
      const r = 28 + Math.sin(t + i) * 12;
      cg.beginPath();
      cg.ellipse(x, y, r, r * 0.7, i, 0, Math.PI * 2);
      cg.stroke();
    }
    cauTex.needsUpdate = true;
  };
  drawCaustics(0);

  // Drifting particulate: tiny, slow, everywhere.
  const M = mobile ? 400 : 900;
  const dust = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    dust[i * 3] = (Math.random() - 0.5) * 24;
    dust[i * 3 + 1] = -Math.random() * 46 + 4;
    dust[i * 3 + 2] = (Math.random() - 0.5) * 16;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0xdfe6ff, size: 0.05, transparent: true, opacity: 0.45, depthWrite: false });
  scene.add(new THREE.Points(dustGeo, dustMat));

  // Bubbles: a column of points that rise and wrap.
  const N = mobile ? 180 : 360;
  const pos = new Float32Array(N * 3);
  const vel = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 10;
    pos[i * 3 + 1] = -Math.random() * 44 + 3;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    vel[i] = 0.4 + Math.random() * 0.9;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  // A round sprite for the bubbles, drawn once.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const g = dot.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.6, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const dotTex = new THREE.CanvasTexture(dot);
  const bubbleMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: dotTex, transparent: true, opacity: 0.7, sizeAttenuation: true, depthWrite: false });
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  scene.add(bubbles);

  // Light shafts near the surface, fading with depth.
  const rays = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + Math.random() * 0.8, 26), rayMat);
    ray.position.set((Math.random() - 0.5) * 14, -8, -3 - Math.random() * 4);
    ray.rotation.z = (Math.random() - 0.5) * 0.3;
    rays.add(ray);
  }
  scene.add(rays);

  // The seabed: sand, a few rocks, and the ring resting on it.
  const floorY = -40;
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xb9bde0, roughness: 1, map: cauTex });
  const sandGeo = new THREE.CircleGeometry(60, 64);
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.rotation.x = -Math.PI / 2;
  sand.position.y = floorY;
  scene.add(sand);
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6f76a8, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const s = 0.5 + Math.random() * 1.6;
    rock.scale.set(s, s * 0.55, s * (0.7 + Math.random() * 0.6));
    rock.position.set((Math.random() - 0.5) * 30, floorY + s * 0.25, (Math.random() - 0.5) * 18 - 4);
    rock.rotation.y = Math.random() * Math.PI;
    scene.add(rock);
  }
  // Kelp: thin tapered blades that sway.
  const kelp: THREE.Mesh[] = [];
  const kelpMat = new THREE.MeshStandardMaterial({ color: 0x3f5a7a, roughness: 0.8 });
  const kelpGeo = new THREE.ConeGeometry(0.12, 4, 6, 4, true);
  kelpGeo.translate(0, 2, 0);
  for (let i = 0; i < 22; i++) {
    const blade = new THREE.Mesh(kelpGeo, kelpMat);
    blade.position.set((Math.random() - 0.5) * 26, floorY, (Math.random() - 0.5) * 16 - 5);
    blade.scale.y = 0.6 + Math.random() * 0.9;
    blade.userData.phase = Math.random() * Math.PI * 2;
    kelp.push(blade);
    scene.add(blade);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 24, 96), blue);
  ring.position.set(-1.2, floorY + 1.45, 1.5);
  ring.rotation.y = 0.5;
  scene.add(ring);

  let scroll = 0;
  let eased = 0;
  const target = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  let visible = true;
  let alive = true;
  let raf = 0;

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = makeClock();
  const loop = () => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.delta() || 0.016, 0.05);
    const t = clock.elapsed();
    eased += (scroll - eased) * 0.07;
    pointer.lerp(target, 0.05);

    const depth = eased * 41;
    const y = 2 - depth;
    const settle = THREE.MathUtils.smoothstep(eased, 0.88, 1);
    diver.position.set(Math.sin(t * 0.5) * 0.3, Math.max(y, floorY + 1.9), Math.cos(t * 0.4) * 0.2);
    diver.rotation.x = THREE.MathUtils.lerp(0.15 + Math.sin(t * 0.7) * 0.05, -Math.PI / 2 + 0.2, settle);
    diver.rotation.y = Math.sin(t * 0.3) * 0.15;
    const kick = Math.sin(t * 3.2) * 0.35 * (1 - settle);
    legL.rotation.x = Math.PI + kick;
    legR.rotation.x = Math.PI - kick;
    if (mixer) mixer.update(dt * (hasModel ? 1 - settle * 0.7 : 1));

    const p = bubbleGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      let by = p.getY(i) + vel[i] * dt * 2;
      let bx = p.getX(i) + Math.sin(t * 2 + i) * 0.003;
      if (by > 3) {
        by = diver.position.y - 1 - Math.random() * 20;
        bx = diver.position.x + (Math.random() - 0.5) * 6;
      }
      p.setXY(i, bx, by);
    }
    p.needsUpdate = true;

    water.copy(surface).lerp(deep, Math.min(1, eased * 1.25));
    (scene.fog as THREE.FogExp2).color.copy(water);
    (scene.fog as THREE.FogExp2).density = 0.045 + eased * 0.02;
    rayMat.opacity = 0.12 * (1 - Math.min(1, eased * 1.6));
    sun.intensity = 1.8 - eased * 1.1;
    rays.rotation.z = Math.sin(t * 0.15) * 0.04;

    // Waves on the surface sheet, kelp swaying, caustics drifting.
    const sp = surfGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const x = surfBase[i * 3];
      const yy = surfBase[i * 3 + 1];
      sp.setZ(i, Math.sin(x * 0.35 + t * 0.9) * 0.25 + Math.cos(yy * 0.28 + t * 0.7) * 0.2);
    }
    sp.needsUpdate = true;
    for (const blade of kelp) blade.rotation.z = Math.sin(t * 0.8 + (blade.userData.phase as number)) * 0.18;
    if (++cauTick % 4 === 0) drawCaustics(t);
    if (modelHolder) modelHolder.rotation.x = Math.sin(t * 1.1) * 0.06;

    camera.position.set(pointer.x * 1.6 + 2.4, diver.position.y + 0.8 + pointer.y * 0.8 + settle * 1.2, 10.5 - settle * 2);
    camera.lookAt(diver.position.x - 0.5, diver.position.y - 1.4 - settle * 0.8, 0);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    setPointer: (x, y) => target.set(x, y),
    setScroll: (p) => {
      scroll = p;
    },
    setVisible: (v) => {
      visible = v;
    },
    dispose: () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose();
      });
      [white, dark, slate, blue, rayMat, sandMat, bubbleMat, surfMat, dustMat, rockMat, kelpMat].forEach((m) => m.dispose());
      dotTex.dispose();
      cauTex.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}


/*
  The void. A floor of dots joined into a loose wire mesh runs to the
  horizon, and above it a storm of particles and short wire shards turns
  in a funnel that opens upward. Scrolling drives the camera forward and
  into the storm; the floor streams past underneath.
*/
export function createVoid(canvas: HTMLCanvasElement): Scene3D {
  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  const NIGHT = 0x05030d;
  renderer.setClearColor(NIGHT, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(NIGHT, 0.035);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);

  // A soft round sprite for every point.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const g = dot.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const dotTex = new THREE.CanvasTexture(dot);

  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  // The floor: a jittered lattice of points, each joined to some of its neighbours.
  const COLS = mobile ? 34 : 52;
  const ROWS = mobile ? 44 : 64;
  const CELL = 1.6;
  const floorPts = new Float32Array(COLS * ROWS * 3);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = (r * COLS + c) * 3;
      floorPts[i] = (c - COLS / 2) * CELL + (rnd() - 0.5) * CELL * 0.7;
      floorPts[i + 1] = (rnd() - 0.5) * 0.35;
      floorPts[i + 2] = -r * CELL + (rnd() - 0.5) * CELL * 0.7;
    }
  }
  const seg: number[] = [];
  const at = (r: number, c: number) => (r * COLS + c) * 3;
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = at(r, c);
      for (const b of [at(r, c + 1), at(r + 1, c), at(r + 1, c + 1)]) {
        if (rnd() < 0.42) seg.push(floorPts[a], floorPts[a + 1], floorPts[a + 2], floorPts[b], floorPts[b + 1], floorPts[b + 2]);
      }
    }
  }
  const floorGeo = new THREE.BufferGeometry();
  floorGeo.setAttribute("position", new THREE.BufferAttribute(floorPts, 3));
  const floorMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: dotTex, transparent: true, depthWrite: false, sizeAttenuation: true });
  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seg), 3));
  const meshMat = new THREE.LineBasicMaterial({ color: 0x6d4cff, transparent: true, opacity: 0.55 });
  const floorLen = ROWS * CELL;
  // Two copies end to end, so the floor can stream forever.
  const floors = [0, 1].map((k) => {
    const grp = new THREE.Group();
    grp.add(new THREE.Points(floorGeo, floorMat), new THREE.LineSegments(meshGeo, meshMat));
    grp.position.set(0, -3.2, -k * floorLen);
    scene.add(grp);
    return grp;
  });

  // The storm: points on a funnel that opens upward, turning faster near its throat.
  const N = mobile ? 2600 : 5200;
  const pos = new Float32Array(N * 3);
  const meta = new Float32Array(N * 3); // angle, height, radius jitter
  for (let i = 0; i < N; i++) {
    meta[i * 3] = rnd() * Math.PI * 2;
    meta[i * 3 + 1] = Math.pow(rnd(), 0.8) * 22 - 3;
    meta[i * 3 + 2] = 0.55 + rnd() * 0.9;
  }
  const stormGeo = new THREE.BufferGeometry();
  stormGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const stormMat = new THREE.PointsMaterial({ color: 0x9a86ff, size: 0.13, map: dotTex, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending });
  const storm = new THREE.Points(stormGeo, stormMat);
  storm.position.z = -16;
  scene.add(storm);

  // Wire shards: small open triangles caught in the same turn.
  const S = mobile ? 160 : 340;
  const shardPos = new Float32Array(S * 6 * 3);
  const shards = new THREE.Group();
  for (let i = 0; i < S; i++) {
    const a = rnd() * Math.PI * 2;
    const h = rnd() * 20 - 2;
    const rad = (2.2 + (h + 3) * 0.62) * (0.6 + rnd() * 0.8);
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const p = [0, 1, 2].map(() => [cx + (rnd() - 0.5) * 0.9, h + (rnd() - 0.5) * 0.9, cz + (rnd() - 0.5) * 0.9]);
    const e = [p[0], p[1], p[1], p[2], p[2], p[0]];
    e.forEach((v, k) => shardPos.set(v, (i * 6 + k) * 3));
  }
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute("position", new THREE.BufferAttribute(shardPos, 3));
  const shardMat = new THREE.LineBasicMaterial({ color: 0x8a6bff, transparent: true, opacity: 0.7 });
  shards.add(new THREE.LineSegments(shardGeo, shardMat));
  shards.position.z = -16;
  scene.add(shards);

  let scroll = 0;
  let eased = 0;
  const target = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  let visible = true;
  let alive = true;
  let raf = 0;

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = makeClock();
  const loop = () => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const t = clock.elapsed();
    eased += (scroll - eased) * 0.08;
    pointer.lerp(target, 0.05);

    // Storm: every point keeps its height and radius and turns at its own rate.
    const spin = t * 0.18 + eased * 5;
    for (let i = 0; i < N; i++) {
      const h = meta[i * 3 + 1];
      const rad = (2.2 + (h + 3) * 0.62) * meta[i * 3 + 2];
      const a = meta[i * 3] + spin * (6 / (rad + 2));
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = h + Math.sin(t * 0.6 + i) * 0.12;
      pos[i * 3 + 2] = Math.sin(a) * rad;
    }
    (stormGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    shards.rotation.y = spin * 0.55;

    // Floor: streams toward the camera, wrapping one tile at a time.
    const travel = (t * 0.6 + eased * 60) % floorLen;
    floors.forEach((f, k) => (f.position.z = -k * floorLen + travel));

    camera.position.set(pointer.x * 1.4, 0.4 + eased * 5 + pointer.y * 0.6, 12 - eased * 22);
    camera.lookAt(pointer.x * 0.6, 2.5 + eased * 6, -16);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    setPointer: (x, y) => target.set(x, y),
    setScroll: (p) => {
      scroll = p;
    },
    setVisible: (v) => {
      visible = v;
    },
    dispose: () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      [floorGeo, meshGeo, stormGeo, shardGeo].forEach((x) => x.dispose());
      [floorMat, meshMat, stormMat, shardMat].forEach((x) => x.dispose());
      dotTex.dispose();
      renderer.dispose();
    },
  };
}


/*
  The tunnel. A round passage through the void whose wall is a loose wire
  mesh of dots; the archive is set into that wall as curved panels that
  wind round it in a spiral. The camera starts outside in the dark, enters
  the mouth, travels the length of it with a slow roll, and comes out the
  far end into open space. Everything is drawn here: pictures as textures,
  clips as video textures, and the interface panels painted to canvases.
*/
export type TunnelItem =
  | { kind: "site"; name: string; url: string; img: string }
  | { kind: "img"; name: string; img: string }
  | { kind: "vid"; name: string; clip: string }
  | { kind: "crm"; name: string }
  | { kind: "cms"; name: string };

export type Tunnel = Scene3D & { onFront: (fn: (index: number, done: boolean) => void) => void };

// The panels painted on canvas use the page's own sans, read from the CSS variable next/font sets.
let FONT = "system-ui, sans-serif";

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function chrome(g: CanvasRenderingContext2D, W: number, label: string) {
  g.fillStyle = "#e2e3ea";
  g.fillRect(0, 0, W, 70);
  g.fillStyle = "#b9bbc8";
  [36, 66, 96].forEach((x) => {
    g.beginPath();
    g.arc(x, 35, 9, 0, Math.PI * 2);
    g.fill();
  });
  g.font = `600 26px ${FONT}`;
  const w = g.measureText(label).width + 44;
  g.fillStyle = "#ffffff";
  roundRect(g, 130, 15, w, 40, 20);
  g.fillStyle = "#14151c";
  g.fillText(label, 152, 44);
}
function cover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function paintSite(g: CanvasRenderingContext2D, W: number, H: number, it: { name: string; url: string }, img?: HTMLImageElement) {
  g.fillStyle = "#1a1c26";
  g.fillRect(0, 0, W, H);
  if (img) cover(g, img, 0, 70, W, H - 70);
  chrome(g, W, it.url);
  g.fillStyle = "#ffffff";
  g.font = `700 120px ${FONT}`;
  g.fillText(it.name, 56, H - 150);
  g.fillStyle = "#d9c49a";
  roundRect(g, 56, H - 112, 270, 60, 30);
  g.fillStyle = "#14151c";
  g.font = `700 28px ${FONT}`;
  g.fillText("Watch the film", 86, H - 72);
}
function paintCrm(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#f4f4f7";
  g.fillRect(0, 0, W, H);
  chrome(g, W, "Pipeline");
  const cols = [
    { t: "New", rows: ["Arbor Hotels", "Juniper", "Ferry Co"], c: "#ffffff" },
    { t: "In talks", rows: ["Marrow", "Osier", "Birch"], c: "#ffffff" },
    { t: "Shooting", rows: ["Tallow", "Ridge"], c: "#c5cdbf" },
    { t: "Delivered", rows: ["Cove", "Lumen", "Parade"], c: "#d9c49a" },
  ];
  const cw = (W - 100) / 4;
  cols.forEach((col, i) => {
    const x = 40 + i * (cw + 8);
    g.fillStyle = "#14151c";
    g.font = `700 30px ${FONT}`;
    g.fillText(col.t, x, 130);
    col.rows.forEach((r, k) => {
      g.fillStyle = col.c;
      roundRect(g, x, 160 + k * 130, cw - 14, 108, 16);
      g.fillStyle = "#14151c";
      g.font = `600 28px ${FONT}`;
      g.fillText(r, x + 20, 224 + k * 130);
    });
  });
}
function paintCms(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#f4f4f7";
  g.fillRect(0, 0, W, H);
  chrome(g, W, "Pages");
  g.fillStyle = "#eaebf1";
  g.fillRect(0, 70, 320, H - 70);
  ["Home", "Films", "Stills", "Journal", "Contact"].forEach((t, i) => {
    if (i === 1) {
      g.fillStyle = "#17352d";
      roundRect(g, 24, 100 + i * 70, 272, 56, 12);
    }
    g.fillStyle = i === 1 ? "#ffffff" : "#14151c";
    g.font = `600 28px ${FONT}`;
    g.fillText(t, 46, 138 + i * 70);
  });
  g.fillStyle = "#14151c";
  g.font = `700 62px ${FONT}`;
  g.fillText("The long way round", 370, 180);
  g.fillStyle = "#ffffff";
  roundRect(g, 370, 220, 420, 60, 12);
  g.fillStyle = "#14151c";
  g.font = `500 26px ${FONT}`;
  g.fillText("northline-master.mp4", 392, 260);
  g.fillText("Three days on the coast road with one", 370, 340);
  g.fillText("camera and a crew of four.", 370, 378);
  g.fillStyle = "#14151c";
  roundRect(g, 370, H - 130, 190, 64, 32);
  g.fillStyle = "#ffffff";
  g.font = `700 28px ${FONT}`;
  g.fillText("Publish", 414, H - 88);
}

export function createTunnel(canvas: HTMLCanvasElement, items: TunnelItem[]): Tunnel {
  const face = getComputedStyle(document.documentElement).getPropertyValue("--font-instrument").trim();
  if (face) FONT = `${face}, system-ui, sans-serif`;
  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  const NIGHT = 0x05030d;
  const FOG = 0.036;
  renderer.setClearColor(NIGHT, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(NIGHT, FOG);
  const FOV = mobile ? 82 : 70;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 160);
  scene.add(camera);
  // Three layers that never stop turning, each at its own pace: the shell of
  // grains one way, the gallery set into it the other way, the dust between.
  const tube = new THREE.Group();
  const gallery = new THREE.Group();
  const drift = new THREE.Group();
  scene.add(tube, gallery, drift);

  // The tunnel is not straight. Everything is bent sideways by the same curve
  // as a function of depth, in the shaders, and the camera rides that curve.
  const BEND = `
    vec2 bend(float z) {
      return vec2(sin(z * 0.045) * 8.0 + sin(z * 0.021 + 1.3) * 5.0, cos(z * 0.038) * 6.0 + sin(z * 0.017) * 4.0);
    }`;
  const bendX = (z: number) => Math.sin(z * 0.045) * 8 + Math.sin(z * 0.021 + 1.3) * 5;
  const bendY = (z: number) => Math.cos(z * 0.038) * 6 + Math.sin(z * 0.017) * 4;
  const bent = <T extends THREE.Material>(m: T) => {
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\n" + BEND)
        .replace(
          "#include <project_vertex>",
          "vec4 mvPosition = modelMatrix * vec4(transformed, 1.0);\nmvPosition.xy += bend(mvPosition.z);\nmvPosition = viewMatrix * mvPosition;\ngl_Position = projectionMatrix * mvPosition;",
        );
    };
    return m;
  };

  const R = 6; // tunnel radius
  const STEP = 3.5; // distance between panels along the tunnel
  const BACK = 8; // wall that continues behind the starting point
  const n = items.length;
  const LENGTH = n * STEP + 10;

  let seed = 23;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  // One shader for every particle. Each grain has its own size (mostly dust,
  // a few big ones), its own colour and its own twinkle; it wanders a little,
  // goes soft and wide when it passes close to the lens, fades with distance,
  // and is pushed aside and lit where the pointer touches the wall.
  const uniforms = {
    uTime: { value: 0 },
    uScale: { value: 600 },
    uHit: { value: new THREE.Vector3(0, 0, 999) },
    uTouch: { value: 0 },
    uFog: { value: FOG },
    uZMin: { value: -52 },
    uShift: { value: 0 },
  };
  const WINDOW = 60; // the grains live in a stretch this long that travels with the camera
  const particles = (size: number, opacity: number, flow: number, even = 0) =>
    new THREE.ShaderMaterial({
      uniforms: {
        ...uniforms,
        uSize: { value: size },
        uOpacity: { value: opacity },
        uFlow: { value: flow },
        uRange: { value: WINDOW },
        uEven: { value: even },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime, uScale, uSize, uTouch, uFog, uFlow, uZMin, uRange, uEven, uShift;
        uniform vec3 uHit;
        attribute float aSeed;
        varying float vFade;
        varying float vHot;
        varying float vBlur;
        varying vec3 vCol;
        ${BEND}
        vec3 hsv(float h, float s, float v) {
          vec3 k = abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
          return v * mix(vec3(1.0), clamp(k - 1.0, 0.0, 1.0), s);
        }
        void main() {
          float s2 = fract(aSeed * 91.73);
          float s3 = fract(aSeed * 37.21);
          vec3 p = position;
          p.z = uZMin + mod(p.z - uZMin + uTime * uFlow * (0.6 + s3 * 0.8), uRange);
          // a slow wander, different for every grain
          p.x += sin(uTime * (0.25 + s2 * 0.4) + p.z * 0.55 + aSeed * 40.0) * 0.16;
          p.y += cos(uTime * (0.22 + s3 * 0.4) + p.z * 0.48 + aSeed * 63.0) * 0.16;
          vec3 d = p - uHit;
          float dist = length(d);
          float f = smoothstep(3.2, 0.0, dist) * uTouch;
          float ring = sin(dist * 3.5 - uTime * 6.0) * 0.5 + 0.5;
          p.xy += normalize(p.xy + 0.0001) * f * (0.7 + ring * 0.5);
          p += normalize(d + 0.0001) * f * 0.45;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          wp.xy += bend(wp.z);
          vec4 mv = viewMatrix * wp;
          gl_Position = projectionMatrix * mv;
          float depth = max(0.1, -mv.z);
          float grain = mix(0.1 + pow(s2, 6.0) * 1.1, 0.6 + s2 * 0.6, uEven);
          vBlur = smoothstep(4.5, 0.6, depth) * (1.0 - uEven);
          gl_PointSize = max(1.0, uSize * grain * (1.0 + f * 1.1) * (1.0 + vBlur * 2.5) * uScale / depth);
          float fog = uFog * depth;
          float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + s3 * 3.5) + aSeed * 120.0);
          vFade = exp(-fog * fog) * smoothstep(0.15, 1.0, depth) * mix(twinkle, 1.0, uEven) * (1.0 - vBlur * 0.72);
          vHot = f;
          // violet at the mouth, drifting through blue toward cyan and rose as you travel
          float hue = 0.72 - uShift * 0.22 + (s3 - 0.5) * 0.2 + step(0.9, s2) * 0.18;
          float sat = mix(0.85, 0.3, pow(s2, 3.0));
          vCol = hsv(hue, sat, 1.0);
        }`,
      fragmentShader: `
        uniform float uOpacity;
        varying float vFade;
        varying float vHot;
        varying float vBlur;
        varying vec3 vCol;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          float core = smoothstep(0.5, mix(0.02, 0.38, vBlur), r);
          float a = core * core;
          vec3 c = mix(vCol, vec3(1.0), clamp(vHot * 0.9 + core * 0.12 * (1.0 - vBlur), 0.0, 1.0));
          gl_FragColor = vec4(c, a * vFade * uOpacity * (1.0 + vHot * 1.4));
        }`,
    });

  const cloud = (count: number, place: (i: number, out: Float32Array) => void, mat: THREE.ShaderMaterial, parent: THREE.Object3D) => {
    const pos = new Float32Array(count * 3);
    const sd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      place(i, pos);
      sd[i] = rnd();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1));
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    parent.add(pts);
    return geo;
  };

  // The wall: tens of thousands of grains packed against the tube in streaks
  // and clumps, thinning as they drift outward, streaming slowly past.
  const wallMat = particles(0.2, 1, 0.5);
  const wallGeo = cloud(mobile ? 34000 : 90000, (i, out) => {
    let a = 0;
    let z = 0;
    for (let tries = 0; tries < 6; tries++) {
      a = rnd() * Math.PI * 2;
      z = rnd() * WINDOW;
      const dens = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(a * 3 + z * 0.52) * Math.sin(z * 0.21 + a));
      if (rnd() < dens) break;
    }
    const k = rnd();
    const rad = R + 0.15 + k * k * k * 4;
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = Math.sin(a) * rad;
    out[i * 3 + 2] = z;
  }, wallMat, tube);

  // Three arms wound round the tube: with the turn they read as a vortex.
  const starMat = particles(0.3, 1, 1.1);
  const starGeo = cloud(mobile ? 2600 : 7000, (i, out) => {
    const z = rnd() * WINDOW;
    const arm = Math.floor(rnd() * 3);
    const a = (z / WINDOW) * Math.PI * 4 + (arm * Math.PI * 2) / 3 + (rnd() - 0.5) * (rnd() < 0.3 ? 2.2 : 0.35);
    const rad = R + 0.05 + rnd() * 0.9;
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = Math.sin(a) * rad;
    out[i * 3 + 2] = z;
  }, starMat, tube);

  // Dust on the wind: it streams toward you down the middle of the tunnel.
  const dustMat = particles(0.2, 0.9, 2.4);
  const dustGeo = cloud(mobile ? 700 : 1500, (i, out) => {
    const a = rnd() * Math.PI * 2;
    const rad = 0.4 + Math.sqrt(rnd()) * (R - 0.8);
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = Math.sin(a) * rad;
    out[i * 3 + 2] = rnd() * WINDOW;
  }, dustMat, drift);
  dustMat.uniforms.uTouch = { value: 0 }; // the dust is not wall; it does not feel the pointer

  // Gas: a few hundred huge, barely-there puffs behind the grains, so the
  // wall has colour and depth and not just points.
  const gasMat = particles(4.6, 0.1, 0.3, 1);
  gasMat.uniforms.uTouch = { value: 0 };
  const gasGeo = cloud(mobile ? 160 : 380, (i, out) => {
    const a = rnd() * Math.PI * 2;
    const rad = R + 1 + rnd() * 3.5;
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = Math.sin(a) * rad;
    out[i * 3 + 2] = rnd() * WINDOW;
  }, gasMat, drift);

  // A faint thread of lines joining some grains, the constellation in the wall.
  const AROUND = mobile ? 16 : 22;
  const ALONG = Math.round((LENGTH + BACK + 24) / 1.7);
  const node = new Float32Array(AROUND * ALONG * 3);
  for (let r = 0; r < ALONG; r++) {
    for (let c = 0; c < AROUND; c++) {
      const i = (r * AROUND + c) * 3;
      const a = ((c + (rnd() - 0.5) * 0.8) / AROUND) * Math.PI * 2;
      const rad = R + 0.3 + rnd() * 0.7;
      node[i] = Math.cos(a) * rad;
      node[i + 1] = Math.sin(a) * rad;
      node[i + 2] = BACK - (r + (rnd() - 0.5) * 0.8) * 1.7;
    }
  }
  const seg: number[] = [];
  const idx = (r: number, c: number) => (r * AROUND + (c % AROUND)) * 3;
  for (let r = 0; r < ALONG - 1; r++) {
    for (let c = 0; c < AROUND; c++) {
      const a = idx(r, c);
      for (const b of [idx(r, c + 1), idx(r + 1, c), idx(r + 1, c + 1)]) {
        if (rnd() < 0.3) seg.push(node[a], node[a + 1], node[a + 2], node[b], node[b + 1], node[b + 2]);
      }
    }
  }
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seg), 3));
  const wireMat = bent(new THREE.LineBasicMaterial({ color: 0x6d4cff, transparent: true, opacity: 0.22 }));
  const wire = new THREE.LineSegments(wireGeo, wireMat);
  wire.frustumCulled = false;
  tube.add(wire);

  // The archive, set into the wall on every side. Each panel is a patch of the
  // tube itself, its top pointing down the tunnel, so the ring of them reads
  // like a kaleidoscope and each one comes upright as the wall turns it under you.
  const ASPECT = 1200 / 768;
  const fit = (tex: THREE.Texture, w: number, h: number) => {
    if (!w || !h) return;
    const ia = w / h;
    if (ia < ASPECT) {
      tex.repeat.set(1, ia / ASPECT);
      tex.offset.set(0, (1 - ia / ASPECT) / 2);
    } else {
      tex.repeat.set(ASPECT / ia, 1);
      tex.offset.set((1 - ASPECT / ia) / 2, 0);
    }
  };
  const disposables: { dispose: () => void }[] = [];
  const videos: { v: HTMLVideoElement; z: number }[] = [];
  const loader = new THREE.TextureLoader();
  const panels: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; z: number; a: number; w: number; h: number; lift: number }[] = [];
  const rad = R - 0.1;

  items.forEach((it, i) => {
    const z0 = -(6 + i * STEP + (rnd() - 0.5) * 1.2);
    // The golden angle never repeats, so neighbours land far apart and the
    // scatter covers every side; the jitter stops it reading as a pattern.
    const a0 = i * 2.39996 + (rnd() - 0.5) * 0.9 + 0.6;
    const W = (mobile ? 3.8 : 5) * (0.85 + rnd() * 0.4);
    const H = W / ASPECT;
    const at = (t: number, sv: number, grow = 0, r = rad) => {
      const a = a0 + ((t - 0.5) * (W + grow)) / rad;
      const z = z0 - (sv - 0.5) * (H + grow);
      return [Math.cos(a) * r, Math.sin(a) * r, z];
    };
    const NU = 16;
    const NV = 10;
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= NV; j++) {
      for (let k = 0; k <= NU; k++) {
        pos.push(...at(k / NU, j / NV));
        uv.push(k / NU, j / NV);
      }
    }
    for (let j = 0; j < NV; j++) {
      for (let k = 0; k < NU; k++) {
        const p = j * (NU + 1) + k;
        index.push(p, p + 1, p + NU + 1, p + 1, p + NU + 2, p + NU + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);

    let tex: THREE.Texture;
    if (it.kind === "vid") {
      const v = document.createElement("video");
      v.src = `/intro/${it.clip}.mp4`;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "metadata";
      videos.push({ v, z: z0 });
      const vt = new THREE.VideoTexture(v);
      v.addEventListener("loadedmetadata", () => fit(vt, v.videoWidth, v.videoHeight));
      tex = vt;
    } else if (it.kind === "img") {
      tex = loader.load(`/showcase/${it.img}`, (t) => fit(t, t.image.width, t.image.height));
    } else {
      const cv = document.createElement("canvas");
      cv.width = 1200;
      cv.height = 768;
      const g = cv.getContext("2d");
      const ct = new THREE.CanvasTexture(cv);
      const draw = (img?: HTMLImageElement) => {
        if (!g) return;
        if (it.kind === "site") paintSite(g, 1200, 768, it, img);
        else if (it.kind === "crm") paintCrm(g, 1200, 768);
        else paintCms(g, 1200, 768);
        ct.needsUpdate = true;
      };
      draw();
      document.fonts.ready.then(() => draw());
      if (it.kind === "site") {
        const img = new Image();
        img.onload = () => document.fonts.ready.then(() => draw(img));
        img.src = `/showcase/${it.img}`;
      }
      tex = ct;
    }
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = bent(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: true, color: 0xd2d2dc }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.userData.index = i;

    // A violet wire edge, so the panel reads as a lit opening in the wall.
    const e: number[] = [];
    const E = 12;
    for (let k = 0; k < E; k++) {
      const p = k / E;
      const q = (k + 1) / E;
      e.push(...at(p, 0, 0.14, rad - 0.02), ...at(q, 0, 0.14, rad - 0.02), ...at(p, 1, 0.14, rad - 0.02), ...at(q, 1, 0.14, rad - 0.02));
      e.push(...at(0, p, 0.14, rad - 0.02), ...at(0, q, 0.14, rad - 0.02), ...at(1, p, 0.14, rad - 0.02), ...at(1, q, 0.14, rad - 0.02));
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute("position", new THREE.Float32BufferAttribute(e, 3));
    const em = bent(new THREE.LineBasicMaterial({ color: 0xb8a8ff }));
    const edge = new THREE.LineSegments(eg, em);
    edge.frustumCulled = false;
    mesh.add(edge);
    gallery.add(mesh);
    panels.push({ mesh, mat, z: z0, a: a0, w: W, h: H, lift: 0 });
    disposables.push(geo, mat, tex, eg, em);
  });

  // The reading card: whatever panel the pointer is on also comes up flat and
  // upright in front of you, so the work can actually be read.
  const cardH = mobile ? 1.5 : 2.5;
  const cardGeo = new THREE.PlaneGeometry(cardH * ASPECT, cardH);
  const cardMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, fog: false, depthTest: false, depthWrite: false, color: 0xe4e4ea });
  const card = new THREE.Mesh(cardGeo, cardMat);
  card.position.set(0, 0.15, -4.4);
  card.renderOrder = 10;
  card.visible = false;
  const frameGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(cardH * ASPECT + 0.12, cardH + 0.12));
  const frameMat = new THREE.LineBasicMaterial({ color: 0xcbbcff, transparent: true, opacity: 0, depthTest: false });
  const frame = new THREE.LineSegments(frameGeo, frameMat);
  frame.renderOrder = 11;
  card.add(frame);
  camera.add(card);
  let shown = -1;
  let cardK = 0;

  let scroll = 0;
  let eased = 0;
  const target = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  let touched = false;
  let touch = 0;
  let visible = true;
  let alive = true;
  let raf = 0;
  let cb: ((index: number, done: boolean) => void) | null = null;
  let lastFront = -1;
  let lastDone = false;
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3(0, 0, 999);
  const dim = new THREE.Color(0xd2d2dc);
  let spin = 0;
  let turn = 0;
  let lastT = 0;
  const lit = new THREE.Color(0xffffff);

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uScale.value = (renderer.domElement.height * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = makeClock();
  const START = -0.5; // already inside when the section arrives
  const END = -(LENGTH + 12);
  const loop = () => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const t = clock.elapsed();
    const dt = Math.min(0.05, t - lastT);
    lastT = t;
    const vel = scroll - eased;
    eased += vel * 0.08;
    pointer.lerp(target, 0.07);
    uniforms.uTime.value = t;

    // The wall never stops turning, and turns harder the faster you fly;
    // the dust goes the other way. Speed also pulls the lens wider.
    const rush = Math.min(1, Math.abs(vel) * 28);
    spin += dt * (0.075 + rush * 0.5);
    turn -= dt * (0.11 + rush * 0.35);
    tube.rotation.z = spin;
    gallery.rotation.z = turn;
    drift.rotation.z = turn * 1.6;
    uniforms.uShift.value = eased;
    const fov = FOV + rush * 16;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * 0.12;
      camera.updateProjectionMatrix();
      uniforms.uScale.value = (renderer.domElement.height * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
    }
    // Speed also lights the grains up.
    wallMat.uniforms.uOpacity.value = 1 + rush * 0.8;

    const z = START + (END - START) * eased;
    uniforms.uZMin.value = z - (WINDOW - 8);
    // Ride the curve: sit on the tunnel's centre line, look at where it goes
    // next, bank into the bend, and let the pointer turn the head a little.
    const AHEAD = 7;
    camera.position.set(bendX(z) + pointer.x * 0.5, bendY(z) + pointer.y * 0.4, z);
    camera.up.set(0, 1, 0);
    camera.lookAt(bendX(z - AHEAD), bendY(z - AHEAD), z - AHEAD);
    camera.rotateY(-pointer.x * 0.36);
    camera.rotateX(pointer.y * 0.26);
    camera.rotateZ((bendX(z - AHEAD) - bendX(z)) * -0.09 + Math.sin(t * 0.17) * 0.035);
    camera.updateMatrixWorld();

    // Where the pointer meets the wall: the grains part there, and a panel
    // under it lifts off the wall toward you.
    let hover = -1;
    if (touched) {
      // Walk the pointer's ray out until it leaves the bent tube; that is the
      // spot on the wall. Then undo the bend and each layer's turn to find the
      // grains to part and the panel, if any, underneath.
      ray.setFromCamera(target, camera);
      const o = ray.ray.origin;
      const d = ray.ray.direction;
      let found = false;
      let ux = 0;
      let uy = 0;
      let uz = 0;
      for (let k = 0.5; k < 26; k += 0.35) {
        uz = o.z + d.z * k;
        ux = o.x + d.x * k - bendX(uz);
        uy = o.y + d.y * k - bendY(uz);
        if (ux * ux + uy * uy >= (R - 0.1) * (R - 0.1)) {
          found = true;
          break;
        }
      }
      if (found) {
        const cz = Math.cos(spin);
        const sz = Math.sin(spin);
        hit.set(ux * cz + uy * sz, -ux * sz + uy * cz, uz);
        touch += (1 - touch) * 0.1;
        const ang = Math.atan2(uy, ux) - turn;
        for (let i = 0; i < panels.length; i++) {
          const p = panels[i];
          if (Math.abs(uz - p.z) > p.h / 2) continue;
          let da = (ang - p.a) % (Math.PI * 2);
          if (da > Math.PI) da -= Math.PI * 2;
          if (da < -Math.PI) da += Math.PI * 2;
          if (Math.abs(da) < p.w / 2 / rad) {
            hover = i;
            break;
          }
        }
      } else touch += (0 - touch) * 0.08;
    }
    (uniforms.uHit.value as THREE.Vector3).lerp(hit, 0.25);
    uniforms.uTouch.value = touch;

    panels.forEach((p, i) => {
      p.lift += ((i === hover ? 1 : 0) - p.lift) * 0.12;
      const sc = 1 - p.lift * 0.13;
      p.mesh.scale.set(sc, sc, 1);
      p.mat.color.copy(dim).lerp(lit, p.lift);
    });

    if (hover >= 0 && hover !== shown) {
      shown = hover;
      cardMat.map = panels[hover].mat.map;
      cardMat.needsUpdate = true;
    }
    cardK += ((hover >= 0 ? 1 : 0) - cardK) * 0.14;
    card.visible = cardK > 0.01;
    cardMat.opacity = cardK;
    frameMat.opacity = cardK;
    card.scale.setScalar(0.82 + cardK * 0.18);
    card.position.y = 0.15 - (1 - cardK) * 0.35;

    videos.forEach(({ v, z: vz }) => {
      const near = vz < z + 3 && vz > z - 26;
      if (near && v.paused) v.play().catch(() => {});
      else if (!near && !v.paused) v.pause();
    });

    // Name the panel under the pointer, or else the nearest one ahead.
    let front = hover;
    if (front < 0) {
      let best = Infinity;
      panels.forEach((p, i) => {
        const d = Math.abs(p.z - (z - 6));
        if (d < best) {
          best = d;
          front = i;
        }
      });
    }
    const done = z < -(LENGTH + 2);
    if (cb && (front !== lastFront || done !== lastDone)) {
      lastFront = front;
      lastDone = done;
      cb(front, done);
    }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    setPointer: (x, y) => {
      touched = true;
      target.set(x, y);
    },
    setScroll: (p) => {
      scroll = p;
    },
    setVisible: (v) => {
      visible = v;
      if (!v) videos.forEach(({ v: vid }) => vid.pause());
    },
    onFront: (fn) => {
      cb = fn;
    },
    dispose: () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      videos.forEach(({ v }) => {
        v.pause();
        v.removeAttribute("src");
      });
      [wallGeo, starGeo, dustGeo, wireGeo, gasGeo, cardGeo, frameGeo, wallMat, starMat, dustMat, wireMat, gasMat, cardMat, frameMat, ...disposables].forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
