/**
 * Engineering system model shared by the WebGL renderer and the static poster generator
 * (scripts/render_scene_poster.mjs).
 *
 * The drawing is an exploded axonometric of five stacked levels, ordered by the path a
 * production signal takes: plant floor → application services → data platform →
 * applied intelligence → the interfaces and dashboards people act on.
 *
 * Units are abstract drawing modules, Y is up and every primitive is axis-aligned, so the
 * same data can be rendered by Three.js or projected into SVG. This module is pure data and
 * math: no DOM access and no Three.js import.
 */

export const PLATE = Object.freeze({ width: 4.2, depth: 2.2, thickness: 0.08 });

/** Vertical distance between plate tops when the stack is assembled and when it is exploded. */
export const STACK = Object.freeze({ assembledGap: 0.64, explodedGap: 1.62 });

/**
 * Axonometric view in degrees. A low, mostly frontal angle keeps every level legible when the
 * stack is exploded; `turn` is the total scroll-led change of azimuth.
 */
export const VIEW = Object.freeze({ azimuth: 22, elevation: 26, turn: 8 });

export const LEVEL_COUNT = 5;

/**
 * Brightness of the three visible faces of a part relative to its albedo, in linear light:
 * top (+Y), front (+Z) and side (+X). The renderer solves its lights for these values and
 * the poster generator shades faces with them directly, so both drawings share one tonal
 * structure.
 */
export const FACE_SHADE = Object.freeze({ top: 1, front: 0.76, side: 0.58 });

/** Unit vector towards the key light: above, to the left and in front of the drawing. */
export const LIGHT_DIRECTION = Object.freeze((() => {
  const [x, y, z] = [-0.35, 1, 0.75];
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
})());

/**
 * Selectable layers. `level` runs from 0 (plant floor) to 4 (experience and decisions).
 * `region` is the [xMin, xMax, zMin, zMax] rectangle the layer occupies on its plate; the
 * top level is shared by two layers, so their regions split the plate back to front.
 */
export const LAYERS = Object.freeze([
  { id: "edge", level: 0, region: [-2.0, 2.0, -1.0, 1.0] },
  { id: "api", level: 1, region: [-2.0, 2.0, -1.0, 1.0] },
  { id: "data", level: 2, region: [-2.0, 2.0, -1.0, 1.0] },
  { id: "ai", level: 3, region: [-2.0, 2.0, -1.0, 1.0] },
  { id: "interface", level: 4, region: [-2.0, 2.0, -1.0, -0.07] },
  { id: "analytics", level: 4, region: [-2.0, 2.0, 0.07, 1.0] }
]);


/* Primitive helpers. Positions are [x, z] on the plate; `y` is the height of the base above it. */
const box = (layer, [x, z], [w, h, d], y = 0) => ({ kind: "box", layer, center: [x, y + h / 2, z], size: [w, h, d] });
const disc = (layer, [x, z], radius, height, y = 0) => ({ kind: "cylinder", layer, axis: "y", center: [x, y + height / 2, z], radius, height });
const lens = (layer, center, radius, length) => ({ kind: "cylinder", layer, axis: "z", center, radius, height: length });
const outline = (layer, plane, center, size) => ({ kind: "outline", layer, plane, center, size });

// Tall parts sit towards the front (+Z) of each plate so the plate above never hides them.
const plcModules = [0, 1, 2, 3, 4].map((index) => box("edge", [-1.315 + index * 0.22, -0.45], [0.19, 0.44, 0.46]));
const eventLog = [0, 1, 2, 3, 4, 5, 6].map((index) => box("data", [-0.5 + index * 0.16, -0.4], [0.08, 0.26, 0.42]));
const databaseDiscs = [0, 0.125, 0.25].map((y) => disc("data", [-1.45, 0.35], 0.32, 0.1, y));
const modelSheets = [[0.46, 0.92], [0.4, 0.8], [0.34, 0.68], [0.28, 0.56], [0.22, 0.44]]
  .map(([h, d], index) => box("ai", [-0.6 + index * 0.3, 0.05], [0.03, h, d], 0.25 - h / 2));
const chartBars = [0.12, 0.2, 0.16, 0.28, 0.24, 0.36].map((h, index) => box("analytics", [-1.33 + index * 0.18, 0.55], [0.1, h, 0.12], 0.02));

/** Components that sit on each plate. Each one stands for something the systems really contain. */
export const COMPONENTS = Object.freeze([
  // Level 0 — plant floor: PLC rack (CPU + I/O), HMI, camera and the edge gateway that logs both.
  box("edge", [-1.62, -0.45], [0.36, 0.44, 0.46]),
  outline("edge", "xy", [-1.62, 0.31, -0.218], [0.2, 0.1]),
  ...plcModules,
  box("edge", [0.55, -0.75], [0.7, 0.42, 0.05]),
  outline("edge", "xy", [0.55, 0.23, -0.723], [0.56, 0.28]),
  box("edge", [1.55, 0], [0.06, 0.2, 0.06]),
  box("edge", [1.55, 0], [0.24, 0.2, 0.42], 0.2),
  lens("edge", [1.55, 0.3, 0.25], 0.075, 0.08),
  box("edge", [-0.15, 0.6], [0.8, 0.14, 0.34]),

  // Level 1 — application services: REST ingress in front of three Python/Django services.
  box("api", [-0.15, 0.6], [0.9, 0.16, 0.36]),
  box("api", [-1.3, -0.4], [0.66, 0.3, 0.5]),
  box("api", [-0.25, -0.4], [0.66, 0.3, 0.5]),
  box("api", [0.8, -0.4], [0.66, 0.3, 0.5]),

  // Level 2 — data platform: an append-only event log and a relational store.
  ...eventLog,
  ...databaseDiscs,

  // Level 3 — applied intelligence: an input frame with a detection box feeding a layered model.
  box("ai", [-1.45, 0.35], [0.56, 0.02, 0.56]),
  outline("ai", "xz", [-1.39, 0.021, 0.28], [0.24, 0.2]),
  outline("ai", "xz", [-1.59, 0.021, 0.49], [0.13, 0.11]),
  ...modelSheets,
  box("ai", [1.1, 0], [0.22, 0.22, 0.22]),

  // Level 4, back — operator interface: an application screen with its layout.
  box("interface", [-0.5, -0.7], [1.5, 0.5, 0.05]),
  outline("interface", "xy", [-0.5, 0.43, -0.673], [1.4, 0.06]),
  outline("interface", "xy", [-1.1, 0.205, -0.673], [0.2, 0.31]),
  outline("interface", "xy", [-0.775, 0.3, -0.673], [0.35, 0.12]),
  outline("interface", "xy", [-0.375, 0.3, -0.673], [0.35, 0.12]),
  outline("interface", "xy", [0.025, 0.3, -0.673], [0.35, 0.12]),
  outline("interface", "xy", [-0.375, 0.125, -0.673], [1.15, 0.15]),

  // Level 4, front — decisions: a report card with its measures and a headline figure.
  box("analytics", [-0.88, 0.55], [1.24, 0.02, 0.36]),
  ...chartBars,
  box("analytics", [0.45, 0.55], [0.5, 0.04, 0.34]),
  outline("analytics", "xz", [0.45, 0.041, 0.55], [0.3, 0.14])
]);

/**
 * The signal path, revealed in `step` order. A stroke runs along a plate surface in
 * axis-aligned segments, like a PCB trace; a riser climbs from the top of a component (`lift`
 * above the plate) to the underside of the next plate. Strokes that share a step are revealed
 * together.
 */
export const ROUTE = Object.freeze([
  { step: 0, level: 0, path: [[-1.62, -0.22], [-1.62, 0.6], [-0.55, 0.6]] },
  { step: 0, level: 0, path: [[1.55, 0.03], [1.55, 0.6], [0.25, 0.6]] },
  { step: 1, riser: [-0.15, 0.6], level: 0, lift: 0.14 },
  { step: 2, level: 1, path: [[-0.15, 0.42], [-0.15, 0.1], [0.8, 0.1], [0.8, -0.15]] },
  { step: 3, riser: [0.8, -0.4], level: 1, lift: 0.3 },
  { step: 4, level: 2, path: [[0.8, -0.4], [0.54, -0.4]] },
  { step: 4, level: 2, path: [[0.8, -0.4], [0.8, 0.35], [-1.13, 0.35]] },
  { step: 5, riser: [-1.45, 0.35], level: 2, lift: 0.35 },
  { step: 6, level: 3, path: [[-1.45, 0.35], [-1.45, 0], [0.99, 0]] },
  { step: 7, riser: [1.1, 0], level: 3, lift: 0.22 },
  { step: 8, level: 4, path: [[1.1, 0], [1.1, -0.4], [-0.5, -0.4], [-0.5, -0.675]] },
  { step: 8, level: 4, path: [[1.1, 0], [1.1, 0.55], [0.7, 0.55]] }
]);

const ROUTE_STEPS = ROUTE.reduce((last, stroke) => Math.max(last, stroke.step), 0) + 1;

export const clamp01 = (value) => Math.min(1, Math.max(0, value));
const lerp = (from, to, amount) => from + (to - from) * amount;

/** Height of a level's plate top for an explode factor between 0 (assembled) and 1 (exploded). */
export function levelTop(level, explode) {
  const gap = lerp(STACK.assembledGap, STACK.explodedGap, clamp01(explode));
  return (level - (LEVEL_COUNT - 1) / 2) * gap;
}

/**
 * Orthonormal camera basis for an axonometric view. `toCamera` points from the target
 * towards the eye; `right` and `up` span the picture plane.
 */
export function viewBasis(azimuthDeg, elevationDeg) {
  const azimuth = (azimuthDeg * Math.PI) / 180;
  const elevation = (elevationDeg * Math.PI) / 180;
  const cosElevation = Math.cos(elevation);
  return {
    toCamera: [Math.sin(azimuth) * cosElevation, Math.sin(elevation), Math.cos(azimuth) * cosElevation],
    right: [Math.cos(azimuth), 0, -Math.sin(azimuth)],
    up: [-Math.sin(azimuth) * Math.sin(elevation), cosElevation, -Math.cos(azimuth) * Math.sin(elevation)]
  };
}

/** Orthographic projection into picture-plane coordinates; `depth` grows towards the viewer. */
export function project([x, y, z], basis) {
  return {
    x: x * basis.right[0] + y * basis.right[1] + z * basis.right[2],
    y: x * basis.up[0] + y * basis.up[1] + z * basis.up[2],
    depth: x * basis.toCamera[0] + y * basis.toCamera[1] + z * basis.toCamera[2]
  };
}

/**
 * Reveal window [start, end] within 0–1 for every stroke in ROUTE order. Steps play one
 * after another and each lasts in proportion to its longest stroke in the exploded drawing,
 * so the signal advances at a steady pace.
 */
export function routeWindows() {
  const durations = new Array(ROUTE_STEPS).fill(0);
  ROUTE.forEach((stroke) => {
    durations[stroke.step] = Math.max(durations[stroke.step], strokeLength(stroke, 1));
  });
  const total = durations.reduce((sum, duration) => sum + duration, 0);
  const starts = [];
  let cursor = 0;
  durations.forEach((duration, step) => {
    starts[step] = cursor / total;
    cursor += duration;
  });
  return ROUTE.map((stroke) => [starts[stroke.step], starts[stroke.step] + durations[stroke.step] / total]);
}

/** Length of a stroke (sum of its segments) or riser, used to pace the reveal evenly. */
function strokeLength(stroke, explode) {
  if (stroke.riser) {
    return levelTop(stroke.level + 1, explode) - PLATE.thickness - (levelTop(stroke.level, explode) + stroke.lift);
  }
  let length = 0;
  for (let index = 1; index < stroke.path.length; index += 1) {
    const [ax, az] = stroke.path[index - 1];
    const [bx, bz] = stroke.path[index];
    length += Math.hypot(bx - ax, bz - az);
  }
  return length;
}
