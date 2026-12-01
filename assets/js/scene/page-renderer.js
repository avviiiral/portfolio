/**
 * WebGL rendering of a page plate (see page-models.js).
 *
 * Same drawing language as the homepage figure: matte white-card solids in an axonometric
 * projection, hairline edges and a copper signal route. On top of that each plate is alive:
 * pulses travel the route, parts slide, rise, spin or float, the stations assemble when the
 * plate first appears and drift apart as the page scrolls past, and the view follows the
 * pointer a little. Hovering a station or pressing its key isolates it.
 *
 * The loop runs only while the plate is on screen and the tab is visible; frame time is
 * watched and the resolution steps down on slow devices, and a device that still cannot keep
 * up is reported through onSlow so the caller can fall back to the static drawing. All colours
 * come from the --scene-* custom properties on the figure.
 */
import { FACE_SHADE, LIGHT_DIRECTION, viewBasis } from "./system-model.js";
import {
  FRAME_MARGIN,
  PULSE_RADIUS,
  TRACE_RADIUS,
  clamp01,
  frameBounds,
  partBounds,
  pointAlong,
  traceLengths
} from "./page-models.js";

const PALETTE_TOKENS = ["sheet", "plate", "part", "ink", "ghost", "accent", "wash", "signal", "shadow"];
const LINE_TONES = ["ink", "ghost", "signal", "accent"];
const RATE = { explode: 4.2, pointer: 3.6, emphasis: 8, scroll: 7, pan: 3.2 };
const MAX_ZOOM = 1.9;
const CAMERA_DISTANCE = 30;
const PARALLAX = { azimuth: 1.6, elevation: 1.1 };
const DRIFT_PERIOD = 16;
const INTRO = { delay: 0.15, stagger: 0.14, duration: 1.05, turn: 9 };
const MAX_PIXEL_RATIO = 2;
const QUALITY_WINDOW = 40;
const SLOW_FRAME = 1 / 42;
const HOPELESS_FRAME = 1 / 20;
const EPSILON = 0.0004;

const ease = (current, target, rate, dt) => {
  const next = current + (target - current) * (1 - Math.exp(-rate * dt));
  return Math.abs(target - next) < EPSILON ? target : next;
};
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const fract = (value) => value - Math.floor(value);

/* ---------- Edge baking ---------- */

function pushSegment(out, a, b) {
  out.push(a[0], a[1], a[2], b[0], b[1], b[2]);
}

function pushBoxEdges(out, [cx, cy, cz], [w, h, d]) {
  const xs = [cx - w / 2, cx + w / 2];
  const ys = [cy - h / 2, cy + h / 2];
  const zs = [cz - d / 2, cz + d / 2];
  ys.forEach((y) => zs.forEach((z) => pushSegment(out, [xs[0], y, z], [xs[1], y, z])));
  xs.forEach((x) => zs.forEach((z) => pushSegment(out, [x, ys[0], z], [x, ys[1], z])));
  xs.forEach((x) => ys.forEach((y) => pushSegment(out, [x, y, zs[0]], [x, y, zs[1]])));
}

function pushCylinderEdges(out, center, radius, length, axis, toCamera) {
  const dir = axis === "x" ? [1, 0, 0] : axis === "y" ? [0, 1, 0] : [0, 0, 1];
  const at = (offset, angle) => {
    const u = Math.cos(angle) * radius;
    const v = Math.sin(angle) * radius;
    if (axis === "y") return [center[0] + u, center[1] + offset, center[2] + v];
    if (axis === "x") return [center[0] + offset, center[1] + u, center[2] + v];
    return [center[0] + u, center[1] + v, center[2] + offset];
  };
  const segments = 40;
  [-length / 2, length / 2].forEach((offset) => {
    for (let index = 0; index < segments; index += 1) {
      pushSegment(out, at(offset, (index / segments) * Math.PI * 2), at(offset, ((index + 1) / segments) * Math.PI * 2));
    }
  });
  // Silhouettes for the base view; the drift is small enough to keep them valid.
  const cross = [dir[1] * toCamera[2] - dir[2] * toCamera[1], dir[2] * toCamera[0] - dir[0] * toCamera[2], dir[0] * toCamera[1] - dir[1] * toCamera[0]];
  const size = Math.hypot(...cross) || 1;
  [-1, 1].forEach((side) => {
    const offset = cross.map((value) => (value / size) * radius * side);
    pushSegment(out,
      center.map((value, index) => value + offset[index] - (dir[index] * length) / 2),
      center.map((value, index) => value + offset[index] + (dir[index] * length) / 2));
  });
}

function pushRectEdges(out, plane, [cx, cy, cz], [a, b]) {
  const corners = plane === "xz"
    ? [[cx - a / 2, cy, cz - b / 2], [cx + a / 2, cy, cz - b / 2], [cx + a / 2, cy, cz + b / 2], [cx - a / 2, cy, cz + b / 2]]
    : plane === "xy"
      ? [[cx - a / 2, cy - b / 2, cz], [cx + a / 2, cy - b / 2, cz], [cx + a / 2, cy + b / 2, cz], [cx - a / 2, cy + b / 2, cz]]
      : [[cx, cy - b / 2, cz - a / 2], [cx, cy - b / 2, cz + a / 2], [cx, cy + b / 2, cz + a / 2], [cx, cy + b / 2, cz - a / 2]];
  corners.forEach((corner, index) => pushSegment(out, corner, corners[(index + 1) % 4]));
}

function pushPolyline(out, points) {
  for (let index = 1; index < points.length; index += 1) pushSegment(out, points[index - 1], points[index]);
}

function shadowCanvas() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.5, "rgba(255,255,255,.5)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return canvas;
}

/**
 * @param {object} THREE Three.js module namespace.
 * @param {object} options
 * @param {HTMLElement} options.figure Figure element holding the palette tokens.
 * @param {HTMLElement} options.viewport Drawing cell the canvas is mounted into.
 * @param {object} options.model Plate from PAGE_MODELS.
 * @param {boolean} options.compact Touch or small screen: cap the frame rate and resolution.
 * @param {(id: string|null) => void} options.onHover Pointer moved onto (or off) a station.
 * @param {(id: string|null) => void} options.onSelect A station (or empty space) was clicked.
 * @param {(x: number, y: number, visible: boolean) => void} options.onAnchor Screen anchor of the active station.
 * @param {() => void} options.onFirstFrame The first frame has been drawn.
 * @param {() => void} options.onSlow The device cannot keep the model fluid.
 * @param {() => void} options.onContextLost The browser discarded the WebGL context.
 */
export function createPageRenderer(THREE, { figure, viewport, model, compact, onHover, onSelect, onAnchor, onFirstFrame, onSlow, onContextLost }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power", stencil: false });
  const canvas = renderer.domElement;
  canvas.className = "page-figure-canvas";
  canvas.setAttribute("aria-hidden", "true");
  renderer.setClearColor(0x000000, 0);
  const pixelCap = compact ? 1.5 : MAX_PIXEL_RATIO;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, pixelCap);
  renderer.setPixelRatio(pixelRatio);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, CAMERA_DISTANCE * 3);
  const view = model.view;
  const baseBasis = viewBasis(view.azimuth, view.elevation);

  // Lights solved so lit faces reproduce FACE_SHADE, as in the homepage figure.
  const [lightX, lightY, lightZ] = LIGHT_DIRECTION;
  const direct = (FACE_SHADE.front - FACE_SHADE.side) / lightZ;
  const ambient = FACE_SHADE.top - direct * lightY;
  const ground = (2 * FACE_SHADE.side) / ambient - 1;
  scene.add(new THREE.HemisphereLight(0xffffff, new THREE.Color().setRGB(ground, ground, ground), ambient * Math.PI));
  const keyLight = new THREE.DirectionalLight(0xffffff, direct * Math.PI);
  keyLight.position.set(lightX, lightY, lightZ).multiplyScalar(10);
  scene.add(keyLight);

  const disposables = [];
  const track = (resource) => {
    disposables.push(resource);
    return resource;
  };
  const unitBox = track(new THREE.BoxGeometry(1, 1, 1));
  const unitCylinder = track(new THREE.CylinderGeometry(1, 1, 1, 40, 1));
  const traceRod = track(new THREE.CylinderGeometry(TRACE_RADIUS, TRACE_RADIUS, 1, 8, 1));
  const traceJoint = track(new THREE.SphereGeometry(TRACE_RADIUS, 8, 6));
  const pulseDot = track(new THREE.SphereGeometry(PULSE_RADIUS, 16, 12));
  const floorQuad = track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const hitMaterial = track(new THREE.MeshBasicMaterial({ visible: false }));
  const shadowTexture = track(new THREE.CanvasTexture(shadowCanvas()));
  const shadowMaterial = track(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
  const lineGeometry = (segments) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(segments, 3));
    return track(geometry);
  };
  const surfaceMaterial = () => track(new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const flatMaterial = () => track(new THREE.MeshBasicMaterial());
  const strokeMaterial = () => track(new THREE.LineBasicMaterial());

  const palette = Object.fromEntries(PALETTE_TOKENS.map((token) => [token, new THREE.Color()]));
  const scratch = new THREE.Color();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const projected = new THREE.Vector3();

  /* ---------- Groups ---------- */
  const groups = new Map();
  const groupList = model.groups.map((definition, index) => {
    const object = new THREE.Group();
    scene.add(object);
    const entry = {
      id: definition.id,
      index,
      interactive: definition.interactive !== false,
      explode: definition.explode,
      object,
      surfaces: {},
      edge: strokeMaterial(),
      plateEdge: strokeMaterial(),
      strokes: Object.fromEntries(LINE_TONES.map((tone) => [tone, strokeMaterial()])),
      signal: flatMaterial(),
      blinkers: [],
      staticEdges: [],
      plateEdges: [],
      staticLines: Object.fromEntries(LINE_TONES.map((tone) => [tone, []])),
      min: [Infinity, Infinity, Infinity],
      max: [-Infinity, -Infinity, -Infinity],
      amount: 1,
      focus: 1,
      focusTarget: 1,
      accent: 0,
      accentTarget: 0
    };
    groups.set(definition.id, entry);
    return entry;
  });
  const surfaceFor = (group, tone) => {
    if (!group.surfaces[tone]) group.surfaces[tone] = surfaceMaterial();
    return group.surfaces[tone];
  };

  /* ---------- Parts ---------- */
  const animated = [];
  model.parts.forEach((part) => {
    const group = groups.get(part.group);
    const [min, max] = partBounds(part);
    for (let axis = 0; axis < 3; axis += 1) {
      group.min[axis] = Math.min(group.min[axis], min[axis]);
      group.max[axis] = Math.max(group.max[axis], max[axis]);
    }
    const anim = part.anim;
    // Animated parts live in their own container so edges move with the solid.
    let origin = [0, 0, 0];
    let container = group.object;
    if (anim) {
      container = new THREE.Group();
      group.object.add(container);
      if (anim.type === "spin") origin = [anim.pivot[0], part.kind === "box" || part.kind === "cylinder" ? part.center[1] : 0, anim.pivot[1]];
      else if (anim.type === "grow") origin = [part.center[0], part.center[1] - (part.size ? part.size[1] : part.length) / 2, part.center[2]];
      else if (part.kind === "line") origin = part.points[0];
      else origin = part.center;
      container.position.fromArray(origin);
      animated.push({ part, anim, container, origin, material: null });
    }
    const local = (point) => [point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]];
    const edges = anim ? [] : part.tone === "plate" ? group.plateEdges : group.staticEdges;

    if (part.kind === "box" || part.kind === "cylinder") {
      let material = surfaceFor(group, part.tone);
      if (anim?.type === "blink") {
        material = surfaceMaterial();
        group.blinkers.push({ material, anim, tone: part.tone });
      }
      const mesh = new THREE.Mesh(part.kind === "box" ? unitBox : unitCylinder, material);
      mesh.position.fromArray(local(part.center));
      if (part.kind === "box") {
        mesh.scale.fromArray(part.size);
        if (part.edges) pushBoxEdges(edges, local(part.center), part.size);
      } else {
        mesh.scale.set(part.radius, part.length, part.radius);
        if (part.axis === "x") mesh.rotation.z = Math.PI / 2;
        if (part.axis === "z") mesh.rotation.x = Math.PI / 2;
        if (part.edges) pushCylinderEdges(edges, local(part.center), part.radius, part.length, part.axis, baseBasis.toCamera);
      }
      container.add(mesh);
    } else {
      const segments = [];
      if (part.kind === "rect") pushRectEdges(segments, part.plane, local(part.center), part.size);
      else if (part.kind === "wire") pushBoxEdges(segments, local(part.center), part.size);
      else pushPolyline(segments, part.points.map(local));
      if (anim) {
        let material = group.strokes[part.tone];
        if (anim.type === "blink") {
          material = strokeMaterial();
          group.blinkers.push({ material, anim, tone: part.tone, stroke: true });
        }
        container.add(new THREE.LineSegments(lineGeometry(segments), material));
      } else {
        group.staticLines[part.tone].push(...segments);
      }
    }
    if (anim && edges.length) container.add(new THREE.LineSegments(lineGeometry(edges), group.edge));
  });

  groupList.forEach((group) => {
    if (group.staticEdges.length) group.object.add(new THREE.LineSegments(lineGeometry(group.staticEdges), group.edge));
    if (group.plateEdges.length) group.object.add(new THREE.LineSegments(lineGeometry(group.plateEdges), group.plateEdge));
    LINE_TONES.forEach((tone) => {
      if (group.staticLines[tone].length) group.object.add(new THREE.LineSegments(lineGeometry(group.staticLines[tone]), group.strokes[tone]));
    });
  });

  /* ---------- Signal traces and pulses ---------- */
  const traces = model.traces.map((entry) => {
    const group = groups.get(entry.group);
    for (let index = 1; index < entry.points.length; index += 1) {
      const a = new THREE.Vector3().fromArray(entry.points[index - 1]);
      const b = new THREE.Vector3().fromArray(entry.points[index]);
      const length = a.distanceTo(b);
      if (length < 1e-5) continue;
      const rod = new THREE.Mesh(traceRod, group.signal);
      rod.position.copy(a).add(b).multiplyScalar(0.5);
      rod.quaternion.setFromUnitVectors(yAxis, direction.copy(b).sub(a).normalize());
      rod.scale.y = length;
      group.object.add(rod);
      const joint = new THREE.Mesh(traceJoint, group.signal);
      joint.position.copy(b);
      group.object.add(joint);
    }
    const lengths = traceLengths(entry.points);
    const pulses = Array.from({ length: entry.pulses }, () => {
      const dot = new THREE.Mesh(pulseDot, group.signal);
      group.object.add(dot);
      return dot;
    });
    return { entry, lengths, total: lengths[lengths.length - 1], pulses, point: [0, 0, 0] };
  });

  /* ---------- Contact shadow and hit volumes ---------- */
  const footprint = model.parts.map(partBounds);
  const floor = Math.min(...footprint.map((b) => b[0][1]));
  const fx = [Math.min(...footprint.map((b) => b[0][0])), Math.max(...footprint.map((b) => b[1][0]))];
  const fz = [Math.min(...footprint.map((b) => b[0][2])), Math.max(...footprint.map((b) => b[1][2]))];
  const shadow = new THREE.Mesh(floorQuad, shadowMaterial);
  shadow.scale.set((fx[1] - fx[0]) * 1.2, 1, (fz[1] - fz[0]) * 1.4);
  shadow.position.set((fx[0] + fx[1]) / 2 + 0.06, floor - 0.004, (fz[0] + fz[1]) / 2 + 0.06);
  shadow.renderOrder = -1;
  scene.add(shadow);

  const hitTargets = [];
  groupList.forEach((group) => {
    if (!group.interactive || !Number.isFinite(group.min[0])) return;
    const hit = new THREE.Mesh(unitBox, hitMaterial);
    const size = group.max.map((value, axis) => Math.max(0.2, value - group.min[axis]));
    hit.scale.fromArray(size);
    hit.position.fromArray(group.max.map((value, axis) => (value + group.min[axis]) / 2));
    hit.userData.groupId = group.id;
    group.object.add(hit);
    hitTargets.push(hit);
    group.anchor = [(group.min[0] + group.max[0]) / 2, group.max[1] + 0.08, (group.min[2] + group.max[2]) / 2];
  });

  /* ---------- State ---------- */
  const frame = frameBounds(model, { parallax: PARALLAX.azimuth });
  const size = { width: 0, height: 0 };
  const current = { scroll: 0.5, pointerX: 0, pointerY: 0, pan: -1 };
  const target = { scroll: 0.5, pointerX: 0, pointerY: 0, pan: -1 };
  // Picture-plane window; on narrow screens a wide plate is zoomed in and panned across.
  const window2d = { centerX: 0, centerY: 0, halfWidth: 1, halfHeight: 1, panRange: 0 };
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hits = [];
  const frameTimes = new Float32Array(QUALITY_WINDOW);
  const minFrameTime = compact ? 1 / 31 : 0;
  let frameCount = 0;
  let frameId = 0;
  let lastTime = 0;
  let lastDrawn = 0;
  let clock = 0;
  let introStart = -1;
  let running = false;
  let disposed = false;
  let firstFrameDrawn = false;
  let colorsDirty = true;
  let pickPending = false;
  let hoveredId = null;
  let activeId = null;
  let slowReported = false;

  viewport.append(canvas);

  function readPalette() {
    const styles = getComputedStyle(figure);
    PALETTE_TOKENS.forEach((token) => {
      const value = styles.getPropertyValue(`--scene-${token}`).trim();
      if (value) palette[token].set(value);
    });
    const strength = Number.parseFloat(styles.getPropertyValue("--scene-shadow-strength"));
    shadowMaterial.color.copy(palette.shadow);
    shadowMaterial.opacity = Number.isFinite(strength) ? strength : 0.12;
    colorsDirty = true;
  }

  function applyColors(time) {
    groupList.forEach((group) => {
      const dim = (1 - group.focus) * 0.62;
      Object.entries(group.surfaces).forEach(([tone, material]) => {
        material.color.copy(palette[tone]).lerp(palette.sheet, dim);
        if (tone === "part") material.color.lerp(palette.wash, group.accent * 0.42);
      });
      group.edge.color.copy(palette.ink).lerp(palette.ghost, (1 - group.focus) * 0.85).lerp(palette.accent, group.accent * 0.6);
      group.plateEdge.color.copy(palette.ghost).lerp(palette.ink, 0.85 * (1 - dim)).lerp(palette.accent, group.accent * 0.5);
      LINE_TONES.forEach((tone) => group.strokes[tone].color.copy(palette[tone]).lerp(palette.ghost, dim));
      group.signal.color.copy(palette.signal).lerp(palette.ghost, dim * 0.9);
      group.blinkers.forEach(({ material, anim, tone }) => {
        const on = 0.5 + 0.5 * Math.sin((time * anim.speed + (anim.phase ?? 0)) * Math.PI * 2);
        scratch.copy(palette.ghost).lerp(palette[tone === "signal" ? "signal" : tone], 0.25 + 0.75 * on);
        material.color.copy(scratch).lerp(palette.sheet, dim);
      });
    });
    colorsDirty = false;
  }

  function frameCamera() {
    const aspect = size.width / size.height;
    const fullWidth = ((frame.maxX - frame.minX) / 2) * FRAME_MARGIN;
    const fullHeight = ((frame.maxY - frame.minY) / 2) * FRAME_MARGIN;
    let halfWidth = fullWidth;
    let halfHeight = fullHeight;
    if (halfWidth / halfHeight > aspect) halfHeight = halfWidth / aspect;
    else halfWidth = halfHeight * aspect;
    // A plate much wider than a narrow drawing cell is shown closer and panned with the scroll.
    let zoom = compact ? Math.min(MAX_ZOOM, (fullWidth / fullHeight / aspect) * 0.94) : 1;
    if (zoom < 1.12) zoom = 1;
    window2d.halfWidth = halfWidth / zoom;
    window2d.halfHeight = halfHeight / zoom;
    window2d.panRange = Math.max(0, fullWidth - window2d.halfWidth);
    window2d.centerX = (frame.maxX + frame.minX) / 2;
    window2d.centerY = (frame.maxY + frame.minY) / 2;
    applyWindow();
  }

  function applyWindow() {
    const x = window2d.centerX + current.pan * window2d.panRange;
    camera.left = x - window2d.halfWidth;
    camera.right = x + window2d.halfWidth;
    camera.top = window2d.centerY + window2d.halfHeight;
    camera.bottom = window2d.centerY - window2d.halfHeight;
    camera.updateProjectionMatrix();
  }

  /** Pan target: the emphasised station, otherwise the scroll position. */
  function panTarget() {
    if (!window2d.panRange) return 0;
    const group = activeGroup();
    if (group?.anchor) {
      const x = group.anchor[0] * baseBasis.right[0] + group.anchor[2] * baseBasis.right[2];
      return Math.max(-1, Math.min(1, (x - window2d.centerX) / window2d.panRange));
    }
    return clamp01((current.scroll - 0.32) / 0.36) * 2 - 1;
  }

  function introAmount(index) {
    if (introStart < 0) return 1;
    const t = (clock - introStart - INTRO.delay - index * INTRO.stagger) / INTRO.duration;
    return 1 - easeOutCubic(clamp01(t));
  }

  function placeCamera() {
    const intro = introStart < 0 ? 1 : 1 - easeOutCubic(clamp01((clock - introStart) / (INTRO.duration + 0.6)));
    const drift = Math.sin((clock / DRIFT_PERIOD) * Math.PI * 2) * view.drift;
    const azimuth = view.azimuth + drift + view.turn * (current.scroll - 0.5) + PARALLAX.azimuth * current.pointerX + INTRO.turn * intro * 0.4;
    const elevation = view.elevation + PARALLAX.elevation * current.pointerY;
    const a = (azimuth * Math.PI) / 180;
    const e = (elevation * Math.PI) / 180;
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(CAMERA_DISTANCE);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }

  function animate(time) {
    const scrollExplode = view.explode ? smoothstep(0.52, 0.95, current.scroll) : 0;
    groupList.forEach((group) => {
      const amount = Math.max(scrollExplode, introAmount(group.index));
      group.amount = amount;
      group.object.position.set(group.explode[0] * amount, group.explode[1] * amount, group.explode[2] * amount);
    });
    animated.forEach(({ anim, container, origin }) => {
      const cycle = time * anim.speed + (anim.phase ?? 0);
      if (anim.type === "slide") {
        const f = anim.pingpong ? 0.5 - 0.5 * Math.cos(cycle * Math.PI * 2) : fract(cycle);
        container.position.set(origin[0] + anim.to[0] * f, origin[1] + anim.to[1] * f, origin[2] + anim.to[2] * f);
        const scale = anim.fade === false ? 1 : Math.max(0.001, smoothstep(0, 0.1, f) * smoothstep(1, 0.88, f));
        container.scale.setScalar(scale);
      } else if (anim.type === "grow") {
        const wave = 0.5 + 0.5 * Math.sin(cycle * Math.PI * 2);
        container.scale.y = anim.min + (1 - anim.min) * wave;
      } else if (anim.type === "spin") {
        container.rotation.y = cycle * Math.PI * 2;
      } else if (anim.type === "bob") {
        container.position.y = origin[1] + anim.amp * (0.5 + 0.5 * Math.sin(cycle * Math.PI * 2));
      }
    });
    traces.forEach(({ entry, lengths, total, pulses, point }) => {
      pulses.forEach((dot, index) => {
        const distance = fract((time * entry.speed) / total + index / pulses.length) * total;
        pointAlong(entry.points, lengths, distance, point);
        dot.position.fromArray(point);
        const edge = Math.min(distance, total - distance);
        dot.scale.setScalar(Math.max(0.001, Math.min(1, edge / 0.12)));
      });
    });
  }

  function activeGroup() {
    const id = hoveredId ?? activeId;
    return id ? groups.get(id) : null;
  }

  function updateAnchor() {
    const group = activeGroup();
    if (!group?.anchor) {
      onAnchor(0, 0, false);
      return;
    }
    projected.fromArray(group.anchor).add(group.object.position).project(camera);
    onAnchor(((projected.x + 1) / 2) * size.width, ((1 - projected.y) / 2) * size.height, true);
  }

  function advance(dt) {
    current.scroll = ease(current.scroll, target.scroll, RATE.scroll, dt);
    current.pointerX = ease(current.pointerX, target.pointerX, RATE.pointer, dt);
    current.pointerY = ease(current.pointerY, target.pointerY, RATE.pointer, dt);
    target.pan = panTarget();
    current.pan = ease(current.pan, target.pan, RATE.pan, dt);
    groupList.forEach((group) => {
      if (group.focus === group.focusTarget && group.accent === group.accentTarget) return;
      group.focus = ease(group.focus, group.focusTarget, RATE.emphasis, dt);
      group.accent = ease(group.accent, group.accentTarget, RATE.emphasis, dt);
      colorsDirty = true;
    });
  }

  function trackQuality(dt) {
    frameTimes[frameCount % QUALITY_WINDOW] = dt;
    frameCount += 1;
    if (frameCount < QUALITY_WINDOW) return;
    let total = 0;
    for (let index = 0; index < QUALITY_WINDOW; index += 1) total += frameTimes[index];
    const average = total / QUALITY_WINDOW;
    const budget = Math.max(SLOW_FRAME, minFrameTime * 1.15);
    if (average > budget && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.25);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(size.width, size.height, false);
      frameCount = 0;
    } else if (average > HOPELESS_FRAME && pixelRatio <= 1 && !slowReported) {
      slowReported = true;
      onSlow();
    }
  }

  function draw(dt) {
    advance(dt);
    animate(clock);
    // Blinking lights change colour every frame; other colours only when emphasis moves.
    if (colorsDirty || groupList.some((group) => group.blinkers.length)) applyColors(clock);
    if (window2d.panRange) applyWindow();
    placeCamera();
    renderer.render(scene, camera);
    if (pickPending) pick();
    updateAnchor();
    if (!firstFrameDrawn) {
      firstFrameDrawn = true;
      onFirstFrame();
    }
  }

  function tick(now) {
    frameId = 0;
    if (!running || disposed) return;
    frameId = window.requestAnimationFrame(tick);
    if (minFrameTime && lastDrawn && now - lastDrawn < minFrameTime * 1000 - 2) return;
    const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;
    lastDrawn = now;
    clock += dt;
    if (introStart < 0) introStart = clock;
    draw(dt);
    trackQuality(dt);
  }

  function pick() {
    pickPending = false;
    raycaster.setFromCamera(pointer, camera);
    hits.length = 0;
    raycaster.intersectObjects(hitTargets, false, hits);
    const id = hits.length ? hits[0].object.userData.groupId : null;
    if (id === hoveredId) return;
    hoveredId = id;
    canvas.style.cursor = id ? "pointer" : "";
    onHover(id);
  }

  function handleCanvasMove(event) {
    // Touch has no hover: a drag that starts on the model is a scroll, so only a tap picks.
    if (event.pointerType === "touch" && event.type === "pointermove") return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -(((event.clientY - bounds.top) / bounds.height) * 2 - 1));
    pickPending = true;
    if (event.pointerType === "mouse") {
      target.pointerX = clamp01((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      target.pointerY = clamp01((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    }
  }

  function handleCanvasLeave() {
    pickPending = false;
    target.pointerX = 0;
    target.pointerY = 0;
    if (hoveredId === null) return;
    hoveredId = null;
    canvas.style.cursor = "";
    onHover(null);
  }

  function handleCanvasClick(event) {
    handleCanvasMove(event);
    pick();
    onSelect(hoveredId);
  }

  function handleContextLost(event) {
    event.preventDefault();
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
  }

  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(viewport);
  canvas.addEventListener("pointermove", handleCanvasMove, { passive: true });
  canvas.addEventListener("pointerleave", handleCanvasLeave, { passive: true });
  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("webglcontextlost", handleContextLost);

  readPalette();
  measure();

  return {
    /** Station emphasis: `focus` is the isolated station (or null for all), `active` gets the accent. */
    setEmphasis(focusId, immediate = false) {
      activeId = focusId;
      groupList.forEach((group) => {
        const inFocus = !focusId || group.id === focusId || !group.interactive;
        group.focusTarget = inFocus ? 1 : 0;
        group.accentTarget = focusId && group.id === focusId ? 1 : 0;
        if (immediate) {
          group.focus = group.focusTarget;
          group.accent = group.accentTarget;
        }
      });
      colorsDirty = true;
    },
    /** Scroll progress of the figure through the viewport: 0 entering at the bottom, 1 leaving at the top. */
    setScroll(progress, immediate = false) {
      target.scroll = clamp01(progress);
      if (immediate) {
        current.scroll = target.scroll;
        current.pan = panTarget();
      }
    },
    setRunning(next) {
      if (next === running) return;
      running = next;
      if (running) {
        lastTime = 0;
        lastDrawn = 0;
        measure();
        if (!frameId) frameId = window.requestAnimationFrame(tick);
      } else if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    },
    refreshTheme() {
      readPalette();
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
      disposables.forEach((resource) => resource.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
