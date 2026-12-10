import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ---- Prism geometry ---------------------------------------------------------
// The prism stands upright: its triangular cross-section lies in the x/z plane,
// and height runs along y from 0 (floor) to PRISM_HEIGHT (top).
export const PRISM_RADIUS = 2;   // distance from the center axis to each corner
export const PRISM_HEIGHT = 3;

const COLORS = { soup: 0xe0703a, salad: 0x4f9a4a, sandwich: 0xc9952b };

// Corner positions on the floor (y = 0). These match the vertices three.js
// generates for a 3-sided CylinderGeometry, so the wireframe lines up.
const cornerAt = (angle) =>
  new THREE.Vector3(Math.sin(angle) * PRISM_RADIUS, 0, Math.cos(angle) * PRISM_RADIUS);

export const CORNERS = {
  soup: cornerAt(0),
  salad: cornerAt((2 * Math.PI) / 3),
  sandwich: cornerAt((4 * Math.PI) / 3),
};

/**
 * Map a classification to a point inside the prism.
 * @param {{soup:number, salad:number, sandwich:number, confidence:number}} r
 *   soup + salad + sandwich === 1, confidence is 0..1
 * @returns {THREE.Vector3}
 */
export function weightsToPosition(r) {
  // Weighted average of the three corners (barycentric coordinates):
  // 100% soup lands on the Soup corner, 50/50 soup-salad halfway along that edge.
  const pos = new THREE.Vector3()
    .addScaledVector(CORNERS.soup, r.soup)
    .addScaledVector(CORNERS.salad, r.salad)
    .addScaledVector(CORNERS.sandwich, r.sandwich);

  // Pull in slightly so dots never sit inside the corner pillars or the walls.
  pos.multiplyScalar(0.9);

  // Height = how much of a real dish it is; keep a margin off the floor and ceiling.
  const margin = 0.15;
  pos.y = margin + r.confidence * (PRISM_HEIGHT - 2 * margin);
  return pos;
}

// ---- Scene ------------------------------------------------------------------

function makeLabel(text, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.font = "bold 52px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
  ctx.fillText(text, 128, 48);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false })
  );
  sprite.scale.set(1.4, 0.525, 1);
  return sprite;
}

export function createPrism(canvas, tooltip) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(6, 4.5, 7);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, PRISM_HEIGHT / 2, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 5;
  controls.maxDistance = 18;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.8;

  let resumeTimer;
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
    clearTimeout(resumeTimer);
  });
  controls.addEventListener("end", () => {
    resumeTimer = setTimeout(() => (controls.autoRotate = true), 4000);
  });

  scene.add(new THREE.AmbientLight(0xffffff, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(4, 8, 5);
  scene.add(sun);

  // Translucent prism body + crisp edges
  const prismGeo = new THREE.CylinderGeometry(PRISM_RADIUS, PRISM_RADIUS, PRISM_HEIGHT, 3);
  prismGeo.translate(0, PRISM_HEIGHT / 2, 0);
  scene.add(
    new THREE.Mesh(
      prismGeo,
      new THREE.MeshPhongMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  scene.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(prismGeo),
      new THREE.LineBasicMaterial({ color: 0x8a7b6e })
    )
  );

  // Colored corner pillars and labels
  for (const [name, corner] of Object.entries(CORNERS)) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, PRISM_HEIGHT, 8),
      new THREE.MeshPhongMaterial({ color: COLORS[name] })
    );
    pillar.position.set(corner.x, PRISM_HEIGHT / 2, corner.z);
    scene.add(pillar);

    const label = makeLabel(name[0].toUpperCase() + name.slice(1), COLORS[name]);
    const out = corner.clone().multiplyScalar(1.3);
    label.position.set(out.x, PRISM_HEIGHT + 0.35, out.z);
    scene.add(label);
  }

  // Floor shadow of the triangle
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(PRISM_RADIUS, 3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xe9dcc7, transparent: true, opacity: 0.6 })
  );
  floor.position.y = -0.001;
  scene.add(floor);

  // ---- Food points -----------------------------------------------------------
  const points = new Map(); // lowercased food -> { mesh, data, target }
  const pointGeo = new THREE.SphereGeometry(0.09, 24, 16);

  // The highlighted "current" marker that glides between foods
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 32, 24),
    new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x333333, shininess: 80 })
  );
  marker.visible = false;
  scene.add(marker);
  const markerTarget = new THREE.Vector3();

  // Dashed drop line from the marker to the floor, to make height readable
  const dropGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const dropLine = new THREE.Line(
    dropGeo,
    new THREE.LineDashedMaterial({ color: 0x7a6e66, dashSize: 0.08, gapSize: 0.06 })
  );
  dropLine.visible = false;
  scene.add(dropLine);

  function addPoint(data) {
    const key = data.food.toLowerCase();
    if (points.has(key)) return;
    const mesh = new THREE.Mesh(
      pointGeo,
      new THREE.MeshPhongMaterial({ color: COLORS[data.verdict], transparent: true, opacity: 0.75 })
    );
    mesh.position.copy(weightsToPosition(data));
    mesh.userData.food = data.food;
    scene.add(mesh);
    points.set(key, { mesh, data });
  }

  function select(data) {
    markerTarget.copy(weightsToPosition(data));
    marker.material.color.setHex(COLORS[data.verdict]);
    marker.material.emissive.setHex(COLORS[data.verdict]).multiplyScalar(0.35);
    if (!marker.visible) marker.position.copy(markerTarget);
    marker.visible = true;
    marker.userData.food = data.food;
    dropLine.visible = true;
  }

  // ---- Hover tooltip ---------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const targets = [marker, ...[...points.values()].map((p) => p.mesh)].filter((m) => m.visible);
    const hit = raycaster.intersectObjects(targets)[0];
    if (hit) {
      tooltip.hidden = false;
      tooltip.textContent = hit.object.userData.food;
      tooltip.style.left = `${e.clientX - rect.left}px`;
      tooltip.style.top = `${e.clientY - rect.top}px`;
    } else {
      tooltip.hidden = true;
    }
  });
  canvas.addEventListener("pointerleave", () => (tooltip.hidden = true));

  // ---- Render loop -------------------------------------------------------------
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    if (marker.visible) {
      marker.position.lerp(markerTarget, 0.12);
      const pulse = 1 + Math.sin(t * 3) * 0.08;
      marker.scale.setScalar(pulse);
      const pos = dropGeo.attributes.position;
      pos.setXYZ(0, marker.position.x, marker.position.y, marker.position.z);
      pos.setXYZ(1, marker.position.x, 0, marker.position.z);
      pos.needsUpdate = true;
      dropLine.computeLineDistances();
    }
    controls.update();
    renderer.render(scene, camera);
  });

  return { addPoint, select };
}
