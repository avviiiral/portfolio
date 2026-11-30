/**
 * WebGL rendering of the engineering system model (see system-model.js).
 *
 * The drawing is a matte "white card" model seen in a fixed axonometric projection, with
 * hairline edges, a copper signal trace and drafting leaders to the HTML legend.
 *
 * Rendering is on demand: a frame is drawn only when the scroll state, selection, pointer,
 * theme or size changes, and the loop stops as soon as every eased value has settled. All
 * colours come from CSS custom properties on the plate element, so the stylesheet stays the
 * single source of the palette in both themes.
 */
import {
  COMPONENTS,
  FACE_SHADE,
  LAYERS,
  LEVEL_COUNT,
  LIGHT_DIRECTION,
  PLATE,
  ROUTE,
  VIEW,
  clamp01,
  levelTop,
  routeWindows
} from "./system-model.js";
import { createLeaderLines } from "./leader-lines.js";

const PALETTE_TOKENS = ["sheet", "plate", "part", "ink", "ghost", "accent", "wash", "signal", "shadow"];
const RATE = { explode: 8, reveal: 7, pointer: 5, emphasis: 9 };
const EPSILON = 0.0005;
const CAMERA_DISTANCE = 20;
const SURFACE_LIFT = 0.006;
const SIGNAL_RADIUS = 0.012;
const PARALLAX = { azimuth: 1.6, elevation: 1.1 };
const ELEVATION_RISE = 2;
const ANCHOR_INSET = 0.16;
const FRAME_MARGIN = 1.06;
const MAX_PIXEL_RATIO = 2;
const QUALITY_WINDOW = 24;
const SLOW_FRAME_SECONDS = 1 / 38;

/* ---------- Edge baking: every hairline of a layer is merged into one LineSegments. ---------- */

function pushSegment(out, ax, ay, az, bx, by, bz) {
  out.push(ax, ay, az, bx, by, bz);
}

function pushBoxEdges(out, [cx, cy, cz], [w, h, d]) {
  const xs = [cx - w / 2, cx + w / 2];
  const ys = [cy - h / 2, cy + h / 2];
  const zs = [cz - d / 2, cz + d / 2];
  ys.forEach((y) => zs.forEach((z) => pushSegment(out, xs[0], y, z, xs[1], y, z)));
  xs.forEach((x) => zs.forEach((z) => pushSegment(out, x, ys[0], z, x, ys[1], z)));
  xs.forEach((x) => ys.forEach((y) => pushSegment(out, x, y, zs[0], x, y, zs[1])));
}

function pushCircle(out, [cx, cy, cz], radius, axis, segments = 48) {
  for (let index = 0; index < segments; index += 1) {
    const a = (index / segments) * Math.PI * 2;
    const b = ((index + 1) / segments) * Math.PI * 2;
    if (axis === "y") {
      pushSegment(out, cx + Math.cos(a) * radius, cy, cz + Math.sin(a) * radius, cx + Math.cos(b) * radius, cy, cz + Math.sin(b) * radius);
    } else {
      pushSegment(out, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, cz, cx + Math.cos(b) * radius, cy + Math.sin(b) * radius, cz);
    }
  }
}

function pushCylinderEdges(out, part) {
  const [cx, cy, cz] = part.center;
  const half = part.height / 2;
  if (part.axis === "z") {
    pushCircle(out, [cx, cy, cz - half], part.radius, "z");
    pushCircle(out, [cx, cy, cz + half], part.radius, "z");
    return;
  }
  pushCircle(out, [cx, cy - half, cz], part.radius, "y");
  pushCircle(out, [cx, cy + half, cz], part.radius, "y");
  // Silhouette lines for the base view; the scroll-led turn is small enough to keep them valid.
  const azimuth = (VIEW.azimuth * Math.PI) / 180;
  const sx = Math.cos(azimuth) * part.radius;
  const sz = -Math.sin(azimuth) * part.radius;
  pushSegment(out, cx + sx, cy - half, cz + sz, cx + sx, cy + half, cz + sz);
  pushSegment(out, cx - sx, cy - half, cz - sz, cx - sx, cy + half, cz - sz);
}

function pushRect(out, plane, [cx, cy, cz], [a, b]) {
  if (plane === "xz") {
    const x0 = cx - a / 2;
    const x1 = cx + a / 2;
    const z0 = cz - b / 2;
    const z1 = cz + b / 2;
    pushSegment(out, x0, cy, z0, x1, cy, z0);
    pushSegment(out, x1, cy, z0, x1, cy, z1);
    pushSegment(out, x1, cy, z1, x0, cy, z1);
    pushSegment(out, x0, cy, z1, x0, cy, z0);
    return;
  }
  const x0 = cx - a / 2;
  const x1 = cx + a / 2;
  const y0 = cy - b / 2;
  const y1 = cy + b / 2;
  pushSegment(out, x0, y0, cz, x1, y0, cz);
  pushSegment(out, x1, y0, cz, x1, y1, cz);
  pushSegment(out, x1, y1, cz, x0, y1, cz);
  pushSegment(out, x0, y1, cz, x0, y0, cz);
}

function shadowCanvas() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,.55)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return canvas;
}

const ease = (current, target, rate, dt) => {
  const next = current + (target - current) * (1 - Math.exp(-rate * dt));
  return Math.abs(target - next) < EPSILON ? target : next;
};

/**
 * @param {object} THREE Three.js module namespace (injected so only one copy is ever loaded).
 * @param {object} options
 * @param {HTMLElement} options.plate Figure element that holds the drawing, legend and readout.
 * @param {HTMLElement} options.viewport Drawing cell the canvas is mounted into.
 * @param {Map<string, HTMLElement>} options.rows Legend button for every layer id.
 * @param {(id: string|null) => void} options.onHover Pointer is over a layer in the drawing.
 * @param {(id: string|null) => void} options.onSelect A layer (or empty space) was clicked.
 * @param {() => void} options.onFirstFrame The first frame has been drawn.
 * @param {() => void} options.onContextLost The browser discarded the WebGL context.
 */
export function createSystemRenderer(THREE, { plate, viewport, rows, onHover, onSelect, onFirstFrame, onContextLost }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power", stencil: false });
  const canvas = renderer.domElement;
  canvas.className = "scene-canvas";
  canvas.setAttribute("aria-hidden", "true");
  renderer.setClearColor(0x000000, 0);
  let pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  renderer.setPixelRatio(pixelRatio);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, CAMERA_DISTANCE * 3);

  // Solve the hemisphere and key light so lit faces reproduce FACE_SHADE exactly
  // (Lambert: outgoing = albedo × irradiance / π, hence the π factors).
  const [lightX, lightY, lightZ] = LIGHT_DIRECTION;
  const direct = (FACE_SHADE.front - FACE_SHADE.side) / lightZ;
  const ambient = FACE_SHADE.top - direct * lightY;
  const ground = (2 * FACE_SHADE.side) / ambient - 1;
  const hemisphereLight = new THREE.HemisphereLight(0xffffff, new THREE.Color().setRGB(ground, ground, ground), ambient * Math.PI);
  const keyLight = new THREE.DirectionalLight(0xffffff, direct * Math.PI);
  keyLight.position.set(lightX, lightY, lightZ).multiplyScalar(10);
  scene.add(hemisphereLight, keyLight);

  const geometries = [];
  const materials = [];
  const trackGeometry = (geometry) => {
    geometries.push(geometry);
    return geometry;
  };
  const trackMaterial = (material) => {
    materials.push(material);
    return material;
  };
  const surfaceMaterial = () => trackMaterial(new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const lineMaterial = () => trackMaterial(new THREE.LineBasicMaterial());
  const lineGeometry = (segments) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(segments, 3));
    return trackGeometry(geometry);
  };

  const unitBox = trackGeometry(new THREE.BoxGeometry(1, 1, 1));
  const unitCylinder = trackGeometry(new THREE.CylinderGeometry(1, 1, 1, 40, 1));
  const signalRod = trackGeometry(new THREE.CylinderGeometry(SIGNAL_RADIUS, SIGNAL_RADIUS, 1, 8, 1));
  const viaRing = trackGeometry(new THREE.RingGeometry(0.03, 0.058, 28).rotateX(-Math.PI / 2));
  const headDot = trackGeometry(new THREE.SphereGeometry(0.032, 16, 12));
  const floorQuad = trackGeometry(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

  const signalMaterial = trackMaterial(new THREE.MeshBasicMaterial());
  const viaIdleMaterial = trackMaterial(new THREE.MeshBasicMaterial());
  const routeMaterial = trackMaterial(new THREE.LineDashedMaterial({ dashSize: 0.05, gapSize: 0.045 }));
  const hitMaterial = trackMaterial(new THREE.MeshBasicMaterial({ visible: false }));
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas());
  const shadowMaterial = trackMaterial(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));

  const palette = Object.fromEntries(PALETTE_TOKENS.map((token) => [token, new THREE.Color()]));
  const scratchColor = new THREE.Color();
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const zAxisTurn = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  const identityTurn = new THREE.Quaternion();
  const projected = new THREE.Vector3();

  /* ---------- Plates, one group per level so the stack can explode. ---------- */
  const headroom = new Array(LEVEL_COUNT).fill(0);
  const levels = [];
  for (let level = 0; level < LEVEL_COUNT; level += 1) {
    const group = new THREE.Group();
    scene.add(group);
    const plateMaterial = surfaceMaterial();
    const plateEdge = lineMaterial();
    const slab = new THREE.Mesh(unitBox, plateMaterial);
    slab.scale.set(PLATE.width, PLATE.thickness, PLATE.depth);
    slab.position.y = -PLATE.thickness / 2;
    group.add(slab);
    const segments = [];
    pushBoxEdges(segments, [0, -PLATE.thickness / 2, 0], [PLATE.width, PLATE.thickness, PLATE.depth]);
    group.add(new THREE.LineSegments(lineGeometry(segments), plateEdge));
    levels.push({ group, plateMaterial, plateEdge, layers: [] });
  }

  /* ---------- Layers: pad, instanced parts, merged edges and an invisible hit volume. ---------- */
  const layers = new Map();
  const hitTargets = [];
  const instancedMeshes = [];
  LAYERS.forEach((layer) => {
    const level = levels[layer.level];
    const [x0, x1, z0, z1] = layer.region;
    const centerX = (x0 + x1) / 2;
    const centerZ = (z0 + z1) / 2;
    const width = x1 - x0;
    const depth = z1 - z0;
    const entry = {
      id: layer.id,
      level: layer.level,
      pad: surfaceMaterial(),
      part: surfaceMaterial(),
      edge: lineMaterial(),
      focus: 1,
      focusTarget: 1,
      accent: 0,
      accentTarget: 0,
      corners: [
        [x0 + ANCHOR_INSET, z0 + ANCHOR_INSET],
        [x1 - ANCHOR_INSET, z0 + ANCHOR_INSET],
        [x1 - ANCHOR_INSET, z1 - ANCHOR_INSET],
        [x0 + ANCHOR_INSET, z1 - ANCHOR_INSET]
      ],
      anchor: { x: 0, y: 0 }
    };
    level.layers.push(entry);
    layers.set(layer.id, entry);

    const pad = new THREE.Mesh(unitBox, entry.pad);
    pad.scale.set(width, 0.004, depth);
    pad.position.set(centerX, 0.002, centerZ);
    level.group.add(pad);

    const segments = [];
    pushRect(segments, "xz", [centerX, 0.0045, centerZ], [width, depth]);
    const parts = COMPONENTS.filter((part) => part.layer === layer.id);
    const solids = { box: [], cylinder: [] };
    parts.forEach((part) => {
      if (part.kind === "box") {
        solids.box.push(part);
        pushBoxEdges(segments, part.center, part.size);
        headroom[layer.level] = Math.max(headroom[layer.level], part.center[1] + part.size[1] / 2);
      } else if (part.kind === "cylinder") {
        solids.cylinder.push(part);
        pushCylinderEdges(segments, part);
        headroom[layer.level] = Math.max(headroom[layer.level], part.center[1] + (part.axis === "y" ? part.height / 2 : part.radius));
      } else {
        pushRect(segments, part.plane, part.center, part.size);
      }
    });
    [["box", unitBox], ["cylinder", unitCylinder]].forEach(([kind, geometry]) => {
      const list = solids[kind];
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(geometry, entry.part, list.length);
      list.forEach((part, index) => {
        position.fromArray(part.center);
        if (kind === "box") scale.fromArray(part.size);
        else scale.set(part.radius, part.height, part.radius);
        rotation.copy(kind === "cylinder" && part.axis === "z" ? zAxisTurn : identityTurn);
        mesh.setMatrixAt(index, matrix.compose(position, rotation, scale));
      });
      mesh.instanceMatrix.needsUpdate = true;
      level.group.add(mesh);
      instancedMeshes.push(mesh);
    });
    level.group.add(new THREE.LineSegments(lineGeometry(segments), entry.edge));

    const hit = new THREE.Mesh(unitBox, hitMaterial);
    hit.scale.set(width, 0.62, depth);
    hit.position.set(centerX, 0.31 - PLATE.thickness, centerZ);
    hit.userData.layerId = layer.id;
    level.group.add(hit);
    hitTargets.push(hit);
  });
  const layerList = [...layers.values()];

  /* ---------- Contact shadow under the bottom plate. ---------- */
  const shadow = new THREE.Mesh(floorQuad, shadowMaterial);
  shadow.scale.set(PLATE.width * 1.16, 1, PLATE.depth * 1.34);
  shadow.position.set(0.06, -PLATE.thickness - 0.004, 0.04);
  shadow.renderOrder = -1;
  levels[0].group.add(shadow);

  /* ---------- Signal route: copper rods revealed along the path, dashed where still ahead. ---------- */
  const windows = routeWindows();
  const strokes = ROUTE.map((stroke, index) => {
    const [start, end] = windows[index];
    if (stroke.riser) {
      const rod = new THREE.Mesh(signalRod, signalMaterial);
      scene.add(rod);
      const via = new THREE.Mesh(viaRing, viaIdleMaterial);
      via.position.set(stroke.riser[0], SURFACE_LIFT, stroke.riser[1]);
      levels[stroke.level + 1].group.add(via);
      return { stroke, start, end, rod, via, segments: null, total: 0 };
    }
    const segments = [];
    let total = 0;
    for (let point = 1; point < stroke.path.length; point += 1) {
      const [ax, az] = stroke.path[point - 1];
      const [bx, bz] = stroke.path[point];
      const length = Math.hypot(bx - ax, bz - az);
      const rod = new THREE.Mesh(signalRod, signalMaterial);
      if (Math.abs(bx - ax) > Math.abs(bz - az)) rod.rotation.z = Math.PI / 2;
      else rod.rotation.x = Math.PI / 2;
      levels[stroke.level].group.add(rod);
      segments.push({ rod, ax, az, dx: (bx - ax) / length, dz: (bz - az) / length, length, offset: total });
      total += length;
    }
    return { stroke, start, end, rod: null, via: null, segments, total };
  });
  const heads = [0, 1].map(() => {
    const head = new THREE.Mesh(headDot, signalMaterial);
    head.visible = false;
    scene.add(head);
    return head;
  });

  const routeSegmentCount = ROUTE.reduce((count, stroke) => count + (stroke.riser ? 1 : stroke.path.length - 1), 0);
  const routePositions = new Float32Array(routeSegmentCount * 6);
  const routeDistances = new Float32Array(routeSegmentCount * 2);
  const routeGeometry = trackGeometry(new THREE.BufferGeometry());
  routeGeometry.setAttribute("position", new THREE.BufferAttribute(routePositions, 3));
  routeGeometry.setAttribute("lineDistance", new THREE.BufferAttribute(routeDistances, 1));
  const routeLine = new THREE.LineSegments(routeGeometry, routeMaterial);
  routeLine.frustumCulled = false;
  scene.add(routeLine);

  /* ---------- Overlay, sizing and interaction state. ---------- */
  const leaders = createLeaderLines(plate, rows);
  const leaderStates = new Map(LAYERS.map((layer) => [layer.id, "focus"]));
  const anchors = new Map(LAYERS.map((layer) => [layer.id, layers.get(layer.id).anchor]));
  const viewportOffset = { x: 0, y: 0 };
  const size = { width: 0, height: 0 };
  const current = { explode: 0, reveal: 0, pointerX: 0, pointerY: 0 };
  const target = { explode: 0, reveal: 0, pointerX: 0, pointerY: 0 };
  const applied = { explode: NaN, reveal: NaN };
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hits = [];
  const frameTimes = new Float32Array(QUALITY_WINDOW);
  let frameCount = 0;
  let frameId = 0;
  let lastTime = 0;
  let running = false;
  let disposed = false;
  let firstFrameDrawn = false;
  let colorsDirty = true;
  let pickPending = false;
  let hoveredId = null;

  viewport.append(canvas);

  function readPalette() {
    const styles = getComputedStyle(plate);
    PALETTE_TOKENS.forEach((token) => {
      const value = styles.getPropertyValue(`--scene-${token}`).trim();
      if (value) palette[token].set(value);
      else console.warn(`Engineering scene: CSS token --scene-${token} is missing; keeping the previous colour.`);
    });
    const strength = Number.parseFloat(styles.getPropertyValue("--scene-shadow-strength"));
    shadowMaterial.color.copy(palette.shadow);
    shadowMaterial.opacity = Number.isFinite(strength) ? strength : 0.12;
    signalMaterial.color.copy(palette.signal);
    viaIdleMaterial.color.copy(palette.ghost);
    routeMaterial.color.copy(palette.ghost);
    colorsDirty = true;
  }

  function applyColors() {
    for (let index = 0; index < levels.length; index += 1) {
      const level = levels[index];
      let focus = 0;
      for (let layer = 0; layer < level.layers.length; layer += 1) focus = Math.max(focus, level.layers[layer].focus);
      level.plateMaterial.color.copy(palette.sheet).lerp(palette.plate, 0.4 + 0.6 * focus);
      level.plateEdge.color.copy(palette.ghost).lerp(palette.ink, 0.25 + 0.6 * focus);
      for (let layer = 0; layer < level.layers.length; layer += 1) {
        const entry = level.layers[layer];
        entry.pad.color.copy(level.plateMaterial.color).lerp(palette.wash, entry.accent);
        entry.part.color.copy(palette.sheet).lerp(palette.part, 0.35 + 0.65 * entry.focus);
        scratchColor.copy(palette.ghost).lerp(palette.ink, entry.focus);
        entry.edge.color.copy(scratchColor).lerp(palette.accent, entry.accent);
      }
    }
    colorsDirty = false;
  }

  function frameCamera() {
    const aspect = size.width / size.height;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    // Fit the exploded stack across the whole scroll-led turn so the framing never pumps.
    [VIEW.azimuth - VIEW.turn / 2 - PARALLAX.azimuth, VIEW.azimuth + VIEW.turn / 2 + PARALLAX.azimuth].forEach((azimuthDeg) => {
      const azimuth = (azimuthDeg * Math.PI) / 180;
      const elevation = ((VIEW.elevation + ELEVATION_RISE / 2) * Math.PI) / 180;
      const rightX = Math.cos(azimuth);
      const rightZ = -Math.sin(azimuth);
      const upX = -Math.sin(azimuth) * Math.sin(elevation);
      const upY = Math.cos(elevation);
      const upZ = -Math.cos(azimuth) * Math.sin(elevation);
      for (let level = 0; level < LEVEL_COUNT; level += 1) {
        const top = levelTop(level, 1);
        [top - PLATE.thickness, top + headroom[level]].forEach((y) => {
          [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
            const x = (sx * PLATE.width) / 2;
            const z = (sz * PLATE.depth) / 2;
            const px = x * rightX + z * rightZ;
            const py = x * upX + y * upY + z * upZ;
            minX = Math.min(minX, px);
            maxX = Math.max(maxX, px);
            minY = Math.min(minY, py);
            maxY = Math.max(maxY, py);
          }));
        });
      }
    });
    let halfWidth = ((maxX - minX) / 2) * FRAME_MARGIN;
    let halfHeight = ((maxY - minY) / 2) * FRAME_MARGIN;
    if (halfWidth / halfHeight > aspect) halfHeight = halfWidth / aspect;
    else halfWidth = halfHeight * aspect;
    const centerX = (maxX + minX) / 2;
    const centerY = (maxY + minY) / 2;
    camera.left = centerX - halfWidth;
    camera.right = centerX + halfWidth;
    camera.top = centerY + halfHeight;
    camera.bottom = centerY - halfHeight;
    camera.updateProjectionMatrix();
  }

  function writeRouteSegment(cursor, ax, ay, az, bx, by, bz) {
    const offset = cursor * 6;
    routePositions[offset] = ax;
    routePositions[offset + 1] = ay;
    routePositions[offset + 2] = az;
    routePositions[offset + 3] = bx;
    routePositions[offset + 4] = by;
    routePositions[offset + 5] = bz;
    routeDistances[cursor * 2] = 0;
    routeDistances[cursor * 2 + 1] = Math.hypot(bx - ax, by - ay, bz - az);
  }

  function layoutStack(explode) {
    for (let index = 0; index < levels.length; index += 1) levels[index].group.position.y = levelTop(index, explode);
    let cursor = 0;
    for (let index = 0; index < ROUTE.length; index += 1) {
      const stroke = ROUTE[index];
      if (stroke.riser) {
        const bottom = levelTop(stroke.level, explode) + stroke.lift;
        const top = Math.max(bottom, levelTop(stroke.level + 1, explode) - PLATE.thickness);
        writeRouteSegment(cursor, stroke.riser[0], bottom, stroke.riser[1], stroke.riser[0], top, stroke.riser[1]);
        cursor += 1;
        continue;
      }
      const y = levelTop(stroke.level, explode) + SURFACE_LIFT;
      for (let point = 1; point < stroke.path.length; point += 1) {
        const from = stroke.path[point - 1];
        const to = stroke.path[point];
        writeRouteSegment(cursor, from[0], y, from[1], to[0], y, to[1]);
        cursor += 1;
      }
    }
    routeGeometry.attributes.position.needsUpdate = true;
    routeGeometry.attributes.lineDistance.needsUpdate = true;
  }

  function revealSignal(reveal, explode) {
    let headIndex = 0;
    for (let index = 0; index < strokes.length; index += 1) {
      const entry = strokes[index];
      const amount = clamp01((reveal - entry.start) / Math.max(1e-6, entry.end - entry.start));
      const inProgress = amount > 0 && amount < 1;
      if (entry.rod) {
        const x = entry.stroke.riser[0];
        const z = entry.stroke.riser[1];
        const bottom = levelTop(entry.stroke.level, explode) + entry.stroke.lift;
        const top = levelTop(entry.stroke.level + 1, explode) - PLATE.thickness;
        const shown = Math.max(0, top - bottom) * amount;
        entry.rod.visible = shown > 1e-4;
        entry.rod.scale.y = Math.max(shown, 1e-4);
        entry.rod.position.set(x, bottom + shown / 2, z);
        entry.via.material = amount >= 1 ? signalMaterial : viaIdleMaterial;
        if (inProgress && headIndex < heads.length) {
          heads[headIndex].position.set(x, bottom + shown, z);
          heads[headIndex].visible = true;
          headIndex += 1;
        }
        continue;
      }
      const shownLength = entry.total * amount;
      const levelY = levelTop(entry.stroke.level, explode);
      for (let part = 0; part < entry.segments.length; part += 1) {
        const segment = entry.segments[part];
        const shown = Math.min(segment.length, Math.max(0, shownLength - segment.offset));
        segment.rod.visible = shown > 1e-4;
        segment.rod.scale.y = Math.max(shown, 1e-4);
        segment.rod.position.set(segment.ax + (segment.dx * shown) / 2, SURFACE_LIFT + SIGNAL_RADIUS, segment.az + (segment.dz * shown) / 2);
        if (inProgress && shown > 0 && shown < segment.length && headIndex < heads.length) {
          heads[headIndex].position.set(segment.ax + segment.dx * shown, levelY + SURFACE_LIFT + SIGNAL_RADIUS, segment.az + segment.dz * shown);
          heads[headIndex].visible = true;
          headIndex += 1;
        }
      }
    }
    for (let index = headIndex; index < heads.length; index += 1) heads[index].visible = false;
  }

  function placeCamera() {
    const azimuth = ((VIEW.azimuth + VIEW.turn * (current.reveal - 0.5) + PARALLAX.azimuth * current.pointerX) * Math.PI) / 180;
    const elevation = ((VIEW.elevation + ELEVATION_RISE * current.reveal + PARALLAX.elevation * current.pointerY) * Math.PI) / 180;
    camera.position.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation)).multiplyScalar(CAMERA_DISTANCE);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }

  function updateAnchors() {
    for (let index = 0; index < layerList.length; index += 1) {
      const entry = layerList[index];
      const y = levels[entry.level].group.position.y + SURFACE_LIFT;
      let bestX = -Infinity;
      for (let corner = 0; corner < entry.corners.length; corner += 1) {
        projected.set(entry.corners[corner][0], y, entry.corners[corner][1]).project(camera);
        const screenX = ((projected.x + 1) / 2) * size.width;
        if (screenX > bestX) {
          bestX = screenX;
          entry.anchor.x = viewportOffset.x + screenX;
          entry.anchor.y = viewportOffset.y + ((1 - projected.y) / 2) * size.height;
        }
      }
    }
    leaders.update(anchors, leaderStates);
  }

  function advance(dt) {
    current.explode = ease(current.explode, target.explode, RATE.explode, dt);
    current.reveal = ease(current.reveal, target.reveal, RATE.reveal, dt);
    current.pointerX = ease(current.pointerX, target.pointerX, RATE.pointer, dt);
    current.pointerY = ease(current.pointerY, target.pointerY, RATE.pointer, dt);
    let moving = current.explode !== target.explode || current.reveal !== target.reveal
      || current.pointerX !== target.pointerX || current.pointerY !== target.pointerY;
    for (let index = 0; index < layerList.length; index += 1) {
      const entry = layerList[index];
      if (entry.focus === entry.focusTarget && entry.accent === entry.accentTarget) continue;
      entry.focus = ease(entry.focus, entry.focusTarget, RATE.emphasis, dt);
      entry.accent = ease(entry.accent, entry.accentTarget, RATE.emphasis, dt);
      colorsDirty = true;
      if (entry.focus !== entry.focusTarget || entry.accent !== entry.accentTarget) moving = true;
    }
    return moving;
  }

  function trackQuality(dt) {
    frameTimes[frameCount % QUALITY_WINDOW] = dt;
    frameCount += 1;
    if (frameCount < QUALITY_WINDOW || pixelRatio <= 1) return;
    let total = 0;
    for (let index = 0; index < QUALITY_WINDOW; index += 1) total += frameTimes[index];
    if (total / QUALITY_WINDOW > SLOW_FRAME_SECONDS) {
      // Sustained slow frames: trade resolution for responsiveness.
      pixelRatio = Math.max(1, pixelRatio - 0.5);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(size.width, size.height, false);
      frameCount = 0;
    }
  }

  function draw() {
    if (applied.explode !== current.explode) layoutStack(current.explode);
    if (applied.explode !== current.explode || applied.reveal !== current.reveal) revealSignal(current.reveal, current.explode);
    applied.explode = current.explode;
    applied.reveal = current.reveal;
    if (colorsDirty) applyColors();
    placeCamera();
    renderer.render(scene, camera);
    updateAnchors();
    if (pickPending) pick();
    if (!firstFrameDrawn) {
      firstFrameDrawn = true;
      onFirstFrame();
    }
  }

  function tick(now) {
    frameId = 0;
    if (!running || disposed) return;
    const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;
    const moving = advance(dt);
    draw();
    if (moving || pickPending) {
      if (moving) trackQuality(dt);
      frameId = window.requestAnimationFrame(tick);
    } else {
      lastTime = 0;
    }
  }

  function requestRender() {
    if (running && !disposed && !frameId) frameId = window.requestAnimationFrame(tick);
  }

  function pick() {
    pickPending = false;
    raycaster.setFromCamera(pointer, camera);
    hits.length = 0;
    raycaster.intersectObjects(hitTargets, false, hits);
    const id = hits.length ? hits[0].object.userData.layerId : null;
    if (id === hoveredId) return;
    hoveredId = id;
    canvas.style.cursor = id ? "pointer" : "";
    onHover(id);
  }

  function handleCanvasMove(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -(((event.clientY - bounds.top) / bounds.height) * 2 - 1));
    pickPending = true;
    requestRender();
  }

  function handleCanvasLeave() {
    pickPending = false;
    if (hoveredId === null) return;
    hoveredId = null;
    canvas.style.cursor = "";
    onHover(null);
  }

  function handleCanvasClick() {
    onSelect(hoveredId);
  }

  function handlePlateMove(event) {
    const bounds = plate.getBoundingClientRect();
    target.pointerX = clamp01((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    target.pointerY = clamp01((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    requestRender();
  }

  function handlePlateLeave() {
    target.pointerX = 0;
    target.pointerY = 0;
    requestRender();
  }

  function handleContextLost() {
    onContextLost();
  }

  function measure() {
    const width = Math.round(viewport.clientWidth);
    const height = Math.round(viewport.clientHeight);
    if (width < 2 || height < 2) return;
    if (width !== size.width || height !== size.height) {
      size.width = width;
      size.height = height;
      renderer.setSize(width, height, false);
      frameCamera();
    }
    const plateBounds = plate.getBoundingClientRect();
    const viewportBounds = viewport.getBoundingClientRect();
    viewportOffset.x = viewportBounds.left - plateBounds.left;
    viewportOffset.y = viewportBounds.top - plateBounds.top;
    leaders.measure();
    requestRender();
  }

  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(viewport);
  resizeObserver.observe(plate);
  rows.forEach((row) => resizeObserver.observe(row));
  canvas.addEventListener("pointermove", handleCanvasMove, { passive: true });
  canvas.addEventListener("pointerleave", handleCanvasLeave, { passive: true });
  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("webglcontextlost", handleContextLost);
  plate.addEventListener("pointermove", handlePlateMove, { passive: true });
  plate.addEventListener("pointerleave", handlePlateLeave, { passive: true });

  readPalette();

  return {
    /** Apply a scene state from the layer inspector; `immediate` skips easing (first sync). */
    update(state, immediate = false) {
      target.explode = state.explode;
      target.reveal = state.reveal;
      layers.forEach((entry, id) => {
        const inFocus = state.focus.size === 0 || state.focus.has(id);
        entry.focusTarget = inFocus ? 1 : 0;
        entry.accentTarget = id === state.primary ? 1 : 0;
        leaderStates.set(id, id === state.primary ? "primary" : inFocus ? "focus" : "ghost");
        if (immediate) {
          entry.focus = entry.focusTarget;
          entry.accent = entry.accentTarget;
        }
      });
      if (immediate) {
        current.explode = target.explode;
        current.reveal = target.reveal;
        colorsDirty = true;
      }
      requestRender();
    },
    /** Draw one frame now (used once the canvas is sized, before the poster fades out). */
    renderNow() {
      measure();
      if (size.width < 2) return false;
      draw();
      return true;
    },
    setRunning(next) {
      running = next;
      if (running) {
        requestRender();
      } else if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
        lastTime = 0;
      }
    },
    refreshTheme() {
      readPalette();
      requestRender();
    },
    dispose() {
      disposed = true;
      running = false;
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
      resizeObserver.disconnect();
      canvas.removeEventListener("pointermove", handleCanvasMove);
      canvas.removeEventListener("pointerleave", handleCanvasLeave);
      canvas.removeEventListener("click", handleCanvasClick);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      plate.removeEventListener("pointermove", handlePlateMove);
      plate.removeEventListener("pointerleave", handlePlateLeave);
      leaders.dispose();
      instancedMeshes.forEach((mesh) => mesh.dispose());
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      shadowTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
