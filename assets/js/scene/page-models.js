/**
 * Page plates: the small axonometric models shown on every page except the homepage, which
 * keeps the larger system figure (system-model.js).
 *
 * Each plate is drawn from the facts on its page: the stages of a case study, the services
 * offered, the skill groups on the profile. Shapes are schematic: counts and sizes are
 * illustrative and never encode a metric (a taller bar is not a better skill).
 *
 * The data is shared by the WebGL renderer (page-renderer.js) and the static SVG generator
 * (scripts/render_page_posters.mjs), so the drawing a visitor sees without WebGL matches the
 * live model. Pure data and maths: no DOM access and no Three.js import.
 *
 * Units are drawing modules, Y is up and the base plate's top face is y = 0. Parts are
 * axis-aligned; `anim` only affects the live model (the poster shows the rest pose).
 */
import { clamp01, project, viewBasis } from "./system-model.js";

/** Lift for hairlines and signal traces drawn on a surface, so they never z-fight it. */
export const SURFACE = 0.004;
/** Height of the raised pads that carry each station. */
export const PAD = 0.05;
/** Radius of the copper signal traces and their travelling pulses. */
export const TRACE_RADIUS = 0.013;
export const PULSE_RADIUS = 0.036;
/** Breathing room around the framed plate, shared by the renderer and the posters. */
export const FRAME_MARGIN = 1.08;

/* ---------- Primitives ---------- */

/** Box standing on [x, y, z] (y is the bottom face). */
export const box = (group, [x, y, z], [w, h, d], options = {}) => ({
  kind: "box", group, center: [x, y + h / 2, z], size: [w, h, d],
  tone: options.tone ?? "part", edges: options.edges ?? true, anim: options.anim ?? null
});
/** Vertical cylinder standing on [x, y, z]. */
export const post = (group, [x, y, z], radius, height, options = {}) => ({
  kind: "cylinder", group, axis: "y", center: [x, y + height / 2, z], radius, length: height,
  tone: options.tone ?? "part", edges: options.edges ?? true, anim: options.anim ?? null
});
/** Cylinder along the x or z axis around its centre (camera lenses, a pen). */
export const rod = (group, center, radius, length, axis, options = {}) => ({
  kind: "cylinder", group, axis, center, radius, length,
  tone: options.tone ?? "part", edges: options.edges ?? true, anim: options.anim ?? null
});
/** Hairline rectangle on the xz (horizontal), xy (facing +z) or zy (facing +x) plane. */
export const rect = (group, plane, center, [a, b], options = {}) => ({
  kind: "rect", group, plane, center, size: [a, b], tone: options.tone ?? "ink", anim: options.anim ?? null
});
/** Hairline polyline through 3D points. */
export const line = (group, points, options = {}) => ({
  kind: "line", group, points, tone: options.tone ?? "ink", anim: options.anim ?? null
});
/** Wireframe box (all twelve edges), used for detection brackets. */
export const wire = (group, [x, y, z], [w, h, d], options = {}) => ({
  kind: "wire", group, center: [x, y + h / 2, z], size: [w, h, d], tone: options.tone ?? "signal", anim: options.anim ?? null
});
/** Copper signal trace with travelling pulses. */
export const trace = (group, points, options = {}) => ({
  group, points, pulses: options.pulses ?? 2, speed: options.speed ?? 0.55
});

/* ---------- Composite parts ---------- */

const repeat = (count, make) => Array.from({ length: count }, (_, index) => make(index));

/** Raised plate that carries a station. */
const pad = (group, [x, z], [w, d]) => box(group, [x, 0, z], [w, PAD, d], { tone: "plate" });

/** Monitor on a stand, facing +z. `content`: chart | bars | rows | browser | check. */
function screen(group, [x, y, z], [w, h], content = "chart") {
  const stand = 0.17;
  const face = z + 0.025;
  const bottom = y + stand;
  const parts = [
    box(group, [x, y, z], [0.32, 0.022, 0.2]),
    box(group, [x, y + 0.022, z - 0.04], [0.055, stand - 0.022, 0.05]),
    box(group, [x, bottom, z], [w, h, 0.05]),
    box(group, [x, bottom + 0.035, face], [w - 0.08, h - 0.07, 0.006], { tone: "wash", edges: false })
  ];
  const left = x - w / 2 + 0.08;
  const right = x + w / 2 - 0.08;
  const low = bottom + 0.075;
  const high = bottom + h - 0.075;
  const zf = face + 0.006;
  const span = right - left;
  if (content === "chart" || content === "check") {
    parts.push(line(group, [[left, low, zf], [right, low, zf]], { tone: "ghost" }));
  }
  if (content === "chart") {
    const ys = [0.25, 0.42, 0.34, 0.6, 0.52, 0.78, 0.9];
    parts.push(line(group, ys.map((v, i) => [left + (span * i) / (ys.length - 1), low + (high - low) * v, zf]), { tone: "signal" }));
  } else if (content === "bars") {
    [0.45, 0.7, 0.55, 0.9, 0.65].forEach((v, i) => {
      const bw = span / 7;
      const cx = left + bw * (1.2 * i + 0.9);
      parts.push(rect(group, "xy", [cx, low + ((high - low) * v) / 2, zf], [bw * 0.7, (high - low) * v], { tone: i === 3 ? "signal" : "ink" }));
    });
  } else if (content === "rows") {
    [0.86, 0.62, 0.38, 0.14].forEach((v, i) => {
      parts.push(line(group, [[left, low + (high - low) * v, zf], [left + span * [0.9, 0.7, 0.8, 0.5][i], low + (high - low) * v, zf]], { tone: i === 0 ? "signal" : "ink" }));
    });
  } else if (content === "browser") {
    parts.push(line(group, [[left, high - 0.03, zf], [right, high - 0.03, zf]], { tone: "ink" }));
    parts.push(rect(group, "xy", [left + span * 0.3, low + (high - low) * 0.38, zf], [span * 0.56, (high - low) * 0.52], { tone: "ink" }));
    parts.push(rect(group, "xy", [left + span * 0.8, low + (high - low) * 0.38, zf], [span * 0.36, (high - low) * 0.52], { tone: "signal" }));
  } else if (content === "check") {
    const cx = x;
    const cy = (low + high) / 2;
    const s = (high - low) * 0.34;
    parts.push(line(group, [[cx - s, cy, zf], [cx - s * 0.25, cy - s * 0.7, zf], [cx + s * 1.1, cy + s * 0.75, zf]], { tone: "signal" }));
  }
  return parts;
}

/** Rack of server units with blinking status lights. */
function server(group, [x, y, z], units = 3, phase = 0) {
  const unit = 0.15;
  const gap = 0.022;
  return repeat(units, (index) => {
    const base = y + index * (unit + gap);
    return [
      box(group, [x, base, z], [0.62, unit, 0.46]),
      line(group, [[x - 0.25, base + unit / 2, z + 0.234], [x + 0.08, base + unit / 2, z + 0.234]], { tone: "ghost" }),
      box(group, [x + 0.21, base + unit / 2 - 0.018, z + 0.232], [0.045, 0.036, 0.008], {
        tone: "signal", edges: false, anim: { type: "blink", speed: 0.9, phase: phase + index * 0.37 }
      })
    ];
  }).flat();
}

/** Camera on a post, lens pointing along +x or +z. */
function camera(group, [x, y, z], height, facing = "x") {
  const head = y + height;
  const along = facing === "x";
  return [
    post(group, [x, y, z], 0.028, height),
    box(group, [x, y, z], [0.16, 0.012, 0.16]),
    box(group, [x, head, z], along ? [0.26, 0.13, 0.15] : [0.15, 0.13, 0.26]),
    along
      ? rod(group, [x + 0.17, head + 0.065, z], 0.048, 0.08, "x", { tone: "ink" })
      : rod(group, [x, head + 0.065, z + 0.17], 0.048, 0.08, "z", { tone: "ink" })
  ];
}

/** Row of bars that rise and settle in the live model. */
function bars(group, [x, y, z], heights, width = 0.1, gap = 0.05, highlight = -1) {
  const span = heights.length * width + (heights.length - 1) * gap;
  return heights.map((height, index) => box(group, [x - span / 2 + width / 2 + index * (width + gap), y, z], [width, height, width], {
    tone: index === highlight ? "wash" : "part",
    anim: { type: "grow", min: 0.55, speed: 0.32, phase: index * 0.19 }
  }));
}

/** Stack of ledger slabs with row rules on the top slab. */
function ledger(group, [x, y, z], [w, d], count = 4) {
  const slab = 0.045;
  const parts = repeat(count, (index) => box(group, [x + index * 0.018, y + index * slab, z - index * 0.012], [w, slab, d]));
  const top = y + count * slab + SURFACE;
  const ox = x + (count - 1) * 0.018;
  const oz = z - (count - 1) * 0.012;
  [-0.3, -0.1, 0.1, 0.3].forEach((t, index) => {
    parts.push(line(group, [[ox - w * 0.4, top, oz + d * t], [ox + w * (index === 0 ? 0.4 : 0.15), top, oz + d * t]], { tone: index === 0 ? "signal" : "ghost" }));
  });
  return parts;
}

/** Processor chip, optionally floating. */
function chip(group, [x, y, z], size = 0.42, float = true) {
  const anim = float ? { type: "bob", amp: 0.045, speed: 0.45, phase: 0.2 } : null;
  const parts = [
    box(group, [x, y, z], [size, 0.055, size], { anim }),
    box(group, [x, y + 0.055, z], [size * 0.46, 0.022, size * 0.46], { tone: "signal", anim })
  ];
  [-1, 1].forEach((side) => repeat(4, (index) => {
    const offset = -size * 0.3 + (index * size * 0.6) / 3;
    parts.push(box(group, [x + offset, y + 0.012, z + side * (size / 2 + 0.03)], [0.028, 0.016, 0.06], { edges: false, anim }));
    parts.push(box(group, [x + side * (size / 2 + 0.03), y + 0.012, z + offset], [0.06, 0.016, 0.028], { edges: false, anim }));
  }));
  return parts;
}

/** Accelerator card with a spinning fan and fins. */
function gpu(group, [x, y, z]) {
  const top = y + 0.14;
  const fanX = x - 0.16;
  const spin = { type: "spin", speed: 0.7, phase: 0, pivot: [fanX, z] };
  return [
    box(group, [x, y, z], [0.84, 0.14, 0.56]),
    post(group, [fanX, top, z], 0.2, 0.02, { tone: "plate" }),
    box(group, [fanX, top + 0.02, z], [0.36, 0.014, 0.05], { anim: spin }),
    box(group, [fanX, top + 0.02, z], [0.05, 0.014, 0.36], { anim: spin }),
    post(group, [fanX, top + 0.02, z], 0.045, 0.024, { tone: "signal" }),
    ...repeat(5, (index) => box(group, [x + 0.14 + index * 0.055, top, z], [0.018, 0.07, 0.42]))
  ];
}

/** Buffer of frames that advance towards the viewer. */
function frames(group, [x, y, z], count = 3, travel = 0.7) {
  return repeat(count, (index) => [
    box(group, [x, y, z - travel / 2], [0.54, 0.38, 0.024], {
      anim: { type: "slide", to: [0, 0, travel], speed: 0.24, phase: index / count }
    }),
    rect(group, "xy", [x, y + 0.19, z - travel / 2 + 0.014], [0.44, 0.28], {
      tone: index === 0 ? "signal" : "ghost",
      anim: { type: "slide", to: [0, 0, travel], speed: 0.24, phase: index / count }
    })
  ]).flat();
}

/** Grid of data cells of varying height. */
function cells(group, [x, y, z], columns, rows, size = 0.13, gap = 0.045, flat = false) {
  const heights = [0.12, 0.2, 0.08, 0.16, 0.24, 0.1, 0.18, 0.06, 0.22, 0.14, 0.09, 0.19, 0.11, 0.25, 0.15, 0.07, 0.21, 0.13, 0.17, 0.1];
  const width = columns * size + (columns - 1) * gap;
  const depth = rows * size + (rows - 1) * gap;
  return repeat(columns * rows, (index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const height = flat ? 0.03 : heights[index % heights.length];
    return box(group, [x - width / 2 + size / 2 + column * (size + gap), y, z - depth / 2 + size / 2 + row * (size + gap)], [size, height, size], {
      tone: index === 6 ? "wash" : "part",
      anim: flat ? null : { type: "grow", min: 0.6, speed: 0.22, phase: index * 0.137 }
    });
  });
}

/** Two posts and a beam with a scanning bar: a validation gate. */
function gate(group, [x, y, z], width = 0.74, height = 0.62) {
  return [
    box(group, [x - width / 2, y, z], [0.06, height, 0.08]),
    box(group, [x + width / 2, y, z], [0.06, height, 0.08]),
    box(group, [x, y + height, z], [width + 0.06, 0.06, 0.08]),
    box(group, [x, y + height - 0.1, z], [width - 0.08, 0.024, 0.03], {
      tone: "signal", edges: false, anim: { type: "slide", to: [0, -(height - 0.2), 0], speed: 0.45, phase: 0, fade: false, pingpong: true }
    })
  ];
}

/** Balance scale: reconciliation of two independent records. */
function balance(group, [x, y, z]) {
  const top = y + 0.62;
  const parts = [
    box(group, [x, y, z], [0.36, 0.03, 0.24]),
    post(group, [x, y + 0.03, z], 0.03, 0.59),
    box(group, [x, top, z], [1.04, 0.035, 0.05]),
    box(group, [x, top + 0.035, z], [0.07, 0.07, 0.07], { tone: "signal", edges: false })
  ];
  [-1, 1].forEach((side) => {
    const px = x + side * 0.46;
    const panY = y + 0.28;
    parts.push(line(group, [[px - 0.12, panY + 0.02, z], [px, top, z], [px + 0.12, panY + 0.02, z]], { tone: "ghost" }));
    parts.push(post(group, [px, panY, z], 0.17, 0.02, { tone: "plate" }));
    parts.push(...repeat(3, (index) => box(group, [px + index * 0.01, panY + 0.02 + index * 0.035, z - index * 0.008], [0.2, 0.035, 0.14])));
  });
  return parts;
}

/** Open tray (inbox) with walls. */
function tray(group, [x, y, z], [w, d], wall = 0.16) {
  const t = 0.035;
  return [
    box(group, [x, y, z], [w, t, d]),
    box(group, [x, y + t, z - d / 2 + t / 2], [w, wall, t]),
    box(group, [x - w / 2 + t / 2, y + t, z], [t, wall, d - 2 * t]),
    box(group, [x + w / 2 - t / 2, y + t, z], [t, wall, d - 2 * t]),
    box(group, [x, y + t, z + d / 2 - t / 2], [w, wall * 0.55, t])
  ];
}

/** Envelope: a flat card with a folded flap drawn in hairline. */
function envelope(group, [x, y, z], options = {}) {
  const w = 0.5;
  const d = 0.34;
  const h = 0.032;
  const top = y + h + SURFACE;
  return [
    box(group, [x, y, z], [w, h, d], { anim: options.anim }),
    line(group, [[x - w / 2 + 0.03, top, z - d / 2 + 0.03], [x, top, z + 0.04], [x + w / 2 - 0.03, top, z - d / 2 + 0.03]], { tone: "signal", anim: options.anim })
  ];
}

/** Orthogonal signal route that visits each station: in on the left, across, out on the right. */
function meander(stations, { bus, front, depthIn }) {
  const points = [[stations[0] - 0.62, SURFACE, bus]];
  stations.forEach((x) => {
    points.push(
      [x - 0.26, SURFACE, bus], [x - 0.26, SURFACE, front + 0.02], [x - 0.26, PAD + SURFACE, front],
      [x - 0.26, PAD + SURFACE, depthIn], [x + 0.26, PAD + SURFACE, depthIn], [x + 0.26, PAD + SURFACE, front],
      [x + 0.26, SURFACE, front + 0.02], [x + 0.26, SURFACE, bus]
    );
  });
  points.push([stations[stations.length - 1] + 0.62, SURFACE, bus]);
  return points;
}

/** Quadratic arc between two surface points, rising to `height`. */
function arc(from, to, height, segments = 22) {
  return repeat(segments + 1, (index) => {
    const t = index / segments;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + 4 * height * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  });
}

const base = (width, depth) => box("base", [0, -0.08, 0], [width, 0.08, depth], { tone: "plate" });

/* ---------- Plates ---------- */

const STATION_PAD = [1.18, 1.6];
const STATIONS_5 = [-2.8, -1.4, 0, 1.4, 2.8];
const STATIONS_4 = [-2.4, -0.8, 0.8, 2.4];
const WIDE_VIEW = { azimuth: 24, elevation: 27, drift: 3, turn: 6, explode: true };
const SQUARE_VIEW = { azimuth: 36, elevation: 30, drift: 3, turn: 6, explode: true };

function stationPads(ids, xs) {
  return ids.map((id, index) => pad(id, [xs[index], -0.2], STATION_PAD));
}

function stationExplode(count) {
  return (index) => [0, 0.16 + 0.12 * (index % 2), -0.06 * (index - (count - 1) / 2)];
}

function stationGroups(ids) {
  const lift = stationExplode(ids.length);
  return [{ id: "base", explode: [0, 0, 0], interactive: false }, ...ids.map((id, index) => ({ id, explode: lift(index) }))];
}

function caseRoute(xs) {
  return trace("base", meander(xs, { bus: 0.98, front: 0.6, depthIn: 0.36 }), { pulses: 4, speed: 0.75 });
}

const MODELS = {};

/* Projects: three published case studies side by side. */
MODELS.projects = {
  title: "Three case studies side by side: a camera gantry over a conveyor, a ledger with portfolio bars, and a data grid under a floating AI chip, joined by one signal route",
  view: SQUARE_VIEW,
  groups: [
    { id: "base", explode: [0, 0, 0], interactive: false },
    { id: "bgliin", explode: [-0.12, 0.28, 0] },
    { id: "pwms", explode: [0, 0.42, 0] },
    { id: "analyst", explode: [0.12, 0.28, 0] }
  ],
  parts: [
    base(4.7, 2.9),
    // BGLIIN.AI: a camera gantry above a conveyor.
    pad("bgliin", [-1.55, -0.2], [1.3, 1.7]),
    box("bgliin", [-1.55, PAD, -0.3], [0.36, 0.1, 1.3]),
    ...repeat(6, (index) => line("bgliin", [[-1.73, PAD + 0.1 + SURFACE, -0.85 + index * 0.22], [-1.37, PAD + 0.1 + SURFACE, -0.85 + index * 0.22]], { tone: "ghost" })),
    ...repeat(3, (index) => box("bgliin", [-1.55, PAD + 0.1, -0.84], [0.2, 0.15, 0.2], {
      anim: { type: "slide", to: [0, 0, 1.08], speed: 0.16, phase: index / 3 }
    })),
    box("bgliin", [-1.95, PAD, -0.3], [0.06, 0.82, 0.06]),
    box("bgliin", [-1.15, PAD, -0.3], [0.06, 0.82, 0.06]),
    box("bgliin", [-1.55, PAD + 0.82, -0.3], [0.86, 0.06, 0.08]),
    box("bgliin", [-1.55, PAD + 0.66, -0.3], [0.17, 0.16, 0.2]),
    post("bgliin", [-1.55, PAD + 0.6, -0.3], 0.05, 0.06, { tone: "ink" }),
    // Personal Wealth Monitoring: transaction ledger and portfolio bars.
    pad("pwms", [0, -0.2], [1.3, 1.7]),
    ...ledger("pwms", [-0.2, PAD, -0.48], [0.7, 0.62], 5),
    ...bars("pwms", [0.18, PAD, 0.32], [0.34, 0.5, 0.42, 0.66], 0.11, 0.05, 3),
    // AI Data Analyst Agent: data grid, review screen and a floating chip.
    pad("analyst", [1.55, -0.2], [1.3, 1.7]),
    ...screen("analyst", [1.6, PAD, -0.68], [0.82, 0.46], "rows"),
    ...cells("analyst", [1.55, PAD, 0.18], 4, 3),
    ...chip("analyst", [1.55, PAD + 0.62, 0.18], 0.36)
  ],
  traces: [
    trace("base", [[-2.2, SURFACE, 1.1], [2.2, SURFACE, 1.1]], { pulses: 3, speed: 0.6 }),
    ...[-1.55, 0, 1.55].map((x) => trace("base", [[x, SURFACE, 1.1], [x, SURFACE, 0.67], [x, PAD + SURFACE, 0.65], [x, PAD + SURFACE, 0.5]], { pulses: 1, speed: 0.4 }))
  ]
};

/* BGLIIN.AI case study: cameras → frame capture → detection → service layer → dashboard. */
const BGLIIN = ["cameras", "capture", "detect", "service", "dashboard"];
MODELS.bgliin = {
  title: "BGLIIN.AI signal path: cameras over a conveyor, a frame-capture buffer, a GPU detection stage, Django services and an Angular dashboard",
  view: WIDE_VIEW,
  groups: stationGroups(BGLIIN),
  parts: [
    base(7.3, 2.7),
    ...stationPads(BGLIIN, STATIONS_5),
    // Cameras watching a conveyor.
    box("cameras", [-2.7, PAD, -0.35], [0.36, 0.1, 1.3]),
    ...repeat(3, (index) => box("cameras", [-2.7, PAD + 0.1, -0.88], [0.19, 0.14, 0.19], {
      anim: { type: "slide", to: [0, 0, 1.06], speed: 0.16, phase: index / 3 }
    })),
    ...camera("cameras", [-3.2, PAD, -0.62], 0.62, "x"),
    ...camera("cameras", [-3.2, PAD, 0.08], 0.48, "x"),
    // Frame capture (OpenCV): a worker and frames advancing through the buffer.
    box("capture", [-1.4, PAD, -0.78], [0.62, 0.22, 0.3]),
    ...frames("capture", [-1.4, PAD, -0.05], 3, 0.62),
    // Detection (YOLOv8) on an accelerator, with a detection bracket around a product.
    ...gpu("detect", [0, PAD, -0.5]),
    box("detect", [0.05, PAD, 0.18], [0.17, 0.15, 0.17]),
    wire("detect", [0.05, PAD, 0.18], [0.3, 0.27, 0.3], { anim: { type: "blink", speed: 0.5, phase: 0 } }),
    // Service layer (Django).
    ...server("service", [1.4, PAD, -0.4], 3),
    // Dashboard (Angular).
    ...screen("dashboard", [2.8, PAD, -0.45], [0.98, 0.62], "chart")
  ],
  traces: [caseRoute(STATIONS_5)]
};

/* Personal Wealth Monitoring: transactions + prices/NAV → validation → API → reports. */
const PWMS = ["transactions", "prices", "validation", "api", "reports"];
MODELS.pwms = {
  title: "Personal Wealth Monitoring data path: a transaction ledger, a price and NAV feed, a validation gate, the Django API and an Angular report screen",
  view: WIDE_VIEW,
  groups: stationGroups(PWMS),
  parts: [
    base(7.3, 2.7),
    ...stationPads(PWMS, STATIONS_5),
    ...ledger("transactions", [-2.85, PAD, -0.25], [0.74, 0.86], 6),
    // Prices / NAV: a standing price panel and level posts.
    box("prices", [-1.4, PAD, -0.72], [0.8, 0.5, 0.03]),
    line("prices", [[-1.74, PAD + 0.14, -0.7], [-1.6, PAD + 0.24, -0.7], [-1.48, PAD + 0.2, -0.7], [-1.34, PAD + 0.33, -0.7], [-1.2, PAD + 0.29, -0.7], [-1.06, PAD + 0.4, -0.7]], { tone: "signal" }),
    ...[[-1.62, 0.18], [-1.4, 0.3], [-1.18, 0.24]].map(([x, h], index) => post("prices", [x, PAD, 0.02], 0.065, h, {
      anim: { type: "grow", min: 0.6, speed: 0.3, phase: index * 0.27 }
    })),
    // Validation: calculation rules and a scanning gate.
    box("validation", [0, PAD, -0.68], [0.6, 0.1, 0.36]),
    ...repeat(6, (index) => box("validation", [-0.18 + (index % 3) * 0.18, PAD + 0.1, -0.76 + Math.floor(index / 3) * 0.16], [0.11, 0.06, 0.11], {
      tone: index === 4 ? "wash" : "part"
    })),
    ...gate("validation", [0, PAD, -0.05]),
    ...server("api", [1.4, PAD, -0.4], 3, 0.2),
    ...screen("reports", [2.85, PAD, -0.6], [0.94, 0.58], "bars"),
    ...bars("reports", [2.85, PAD, 0.18], [0.16, 0.26, 0.2, 0.32], 0.1, 0.05, 3)
  ],
  traces: [caseRoute(STATIONS_5)]
};

/* AI Data Analyst Agent: dataset → inspect → calculate → summarise (fixed templates, no language model) → review. */
const ANALYST = ["dataset", "inspect", "calculate", "explain", "review"];
MODELS.analyst = {
  title: "AI Data Analyst Agent workflow: a dataset grid, a lens inspecting quality, a Python calculation engine, a chip for the template-written summary and a Streamlit review screen",
  view: WIDE_VIEW,
  groups: stationGroups(ANALYST),
  parts: [
    base(7.3, 2.7),
    ...stationPads(ANALYST, STATIONS_5),
    ...cells("dataset", [-2.8, PAD, -0.3], 5, 4, 0.13, 0.04),
    ...cells("inspect", [-1.4, PAD, -0.3], 3, 3, 0.16, 0.05, true),
    post("inspect", [-1.32, PAD + 0.5, -0.26], 0.26, 0.03, { tone: "wash", anim: { type: "bob", amp: 0.05, speed: 0.4, phase: 0 } }),
    box("inspect", [-1.0, PAD + 0.5, -0.26], [0.28, 0.035, 0.06], { anim: { type: "bob", amp: 0.05, speed: 0.4, phase: 0 } }),
    box("calculate", [0, PAD, -0.4], [0.66, 0.26, 0.56]),
    ...repeat(4, (index) => line("calculate", [[-0.25, PAD + 0.2 - index * 0.045, -0.115], [-0.25 + [0.36, 0.22, 0.42, 0.18][index], PAD + 0.2 - index * 0.045, -0.115]], { tone: index === 0 ? "signal" : "ghost" })),
    post("calculate", [0.12, PAD + 0.26, -0.48], 0.16, 0.02, { tone: "plate" }),
    box("calculate", [0.12, PAD + 0.28, -0.48], [0.28, 0.014, 0.05], { anim: { type: "spin", speed: 0.5, pivot: [0.12, -0.48] } }),
    box("calculate", [0.12, PAD + 0.28, -0.48], [0.05, 0.014, 0.28], { anim: { type: "spin", speed: 0.5, pivot: [0.12, -0.48] } }),
    ...chip("explain", [1.4, PAD + 0.36, -0.3], 0.46),
    rect("explain", "xz", [1.4, PAD + SURFACE, -0.3], [0.7, 0.7], { tone: "ghost" }),
    ...screen("review", [2.8, PAD, -0.45], [0.98, 0.62], "rows")
  ],
  traces: [caseRoute(STATIONS_5)]
};

/* VisionCount Multi-Model: cameras → one worker thread each → one YOLOv8 model each → CSV log → Streamlit. */
const VISIONCOUNT = ["cameras", "workers", "models", "log", "dashboard"];
MODELS.visioncount = {
  title: "VisionCount signal path: three RTSP cameras, one worker thread per camera, a rack of per-camera YOLOv8 models, a CSV count log and a Streamlit dashboard",
  view: WIDE_VIEW,
  groups: stationGroups(VISIONCOUNT),
  parts: [
    base(7.3, 2.7),
    ...stationPads(VISIONCOUNT, STATIONS_5),
    ...camera("cameras", [-3.15, PAD, -0.7], 0.62, "x"),
    ...camera("cameras", [-2.75, PAD, -0.2], 0.5, "x"),
    ...camera("cameras", [-3.15, PAD, 0.3], 0.4, "x"),
    // One daemon thread per camera: capture and inference share the lane.
    ...repeat(3, (index) => box("workers", [-1.4, PAD, -0.86 + index * 0.2], [0.72, 0.08, 0.12], { tone: index === 1 ? "wash" : "part" })),
    ...frames("workers", [-1.4, PAD, 0.1], 3, 0.6),
    // A dedicated model per camera, loaded on its first frame.
    ...cells("models", [0, PAD, -0.35], 5, 2, 0.14, 0.05),
    ...ledger("log", [1.4, PAD, -0.3], [0.72, 0.82], 5),
    ...screen("dashboard", [2.8, PAD, -0.45], [0.98, 0.62], "bars")
  ],
  traces: [caseRoute(STATIONS_5)]
};

/* TCS Power BI analysis: yearly NSE exports → combine and clean → one-table model → report pages. */
const TCS = ["exports", "combine", "model", "report"];
MODELS.tcs = {
  title: "TCS Power BI data path: six yearly quote exports, a cleaning gate that combines them, a single-table model and a report screen with charts",
  view: WIDE_VIEW,
  groups: stationGroups(TCS),
  parts: [
    base(6.3, 2.7),
    ...stationPads(TCS, STATIONS_4),
    ...ledger("exports", [-2.45, PAD, -0.3], [0.76, 0.86], 6),
    box("combine", [-0.8, PAD, -0.72], [0.62, 0.16, 0.3]),
    ...gate("combine", [-0.8, PAD, -0.05]),
    ...cells("model", [0.8, PAD, -0.3], 4, 3, 0.15, 0.05, true),
    ...screen("report", [2.4, PAD, -0.5], [0.9, 0.6], "chart"),
    ...bars("report", [2.4, PAD, 0.24], [0.14, 0.22, 0.18, 0.26], 0.1, 0.05, 3)
  ],
  traces: [trace("base", meander(STATIONS_4, { bus: 0.98, front: 0.6, depthIn: 0.42 }), { pulses: 3, speed: 0.7 })]
};

/* Services: web applications, data & BI, applied AI & automation. */
MODELS.services = {
  title: "Three service modules on one plate: a browser and server for web applications, rising bars and a table for data and BI, and a camera with an AI chip for automation",
  view: SQUARE_VIEW,
  groups: [
    { id: "base", explode: [0, 0, 0], interactive: false },
    { id: "web", explode: [-0.1, 0.36, -0.1] },
    { id: "data", explode: [0.1, 0.36, -0.1] },
    { id: "ai", explode: [0, 0.5, 0.1] }
  ],
  parts: [
    base(4.4, 3.5),
    pad("web", [-1.08, -0.72], [1.8, 1.4]),
    ...screen("web", [-1.28, PAD, -0.95], [1.06, 0.66], "browser"),
    ...server("web", [-0.5, PAD, -0.45], 2, 0.1),
    pad("data", [1.08, -0.72], [1.8, 1.4]),
    ...bars("data", [1.02, PAD, -0.98], [0.3, 0.46, 0.38, 0.62, 0.52], 0.12, 0.06, 3),
    box("data", [1.12, PAD, -0.3], [1.1, 0.03, 0.42]),
    ...repeat(3, (index) => line("data", [[0.62, PAD + 0.03 + SURFACE, -0.42 + index * 0.12], [1.62, PAD + 0.03 + SURFACE, -0.42 + index * 0.12]], { tone: index === 0 ? "signal" : "ghost" })),
    line("data", [[0.92, PAD + 0.03 + SURFACE, -0.5], [0.92, PAD + 0.03 + SURFACE, -0.1]], { tone: "ghost" }),
    post("base", [0, 0, 0.1], 0.1, 0.05, { tone: "wash" }),
    post("base", [0, 0.05, 0.1], 0.04, 0.03, { tone: "signal", edges: false, anim: { type: "blink", speed: 0.6, phase: 0 } }),
    pad("ai", [0, 0.86], [1.9, 1.3]),
    ...camera("ai", [-0.62, PAD, 0.62], 0.58, "x"),
    box("ai", [0.12, PAD, 0.62], [0.36, 0.1, 0.9]),
    ...repeat(2, (index) => box("ai", [0.12, PAD + 0.1, 0.26], [0.18, 0.13, 0.18], {
      anim: { type: "slide", to: [0, 0, 0.72], speed: 0.16, phase: index / 2 }
    })),
    ...chip("ai", [0.66, PAD + 0.42, 0.86], 0.38)
  ],
  traces: [
    ...[-1, 1].map((side) => trace("base", [[side * 1.08, SURFACE, -0.01], [side * 1.08, SURFACE, 0.1], [side * 0.12, SURFACE, 0.1]], { pulses: 2, speed: 0.45 }))
  ]
};

/* 3D web experiences: an exploded web page, from HTML content to the WebGL enhancement. */
const LEVEL_GAP = 0.42;
const webLevel = (id, level) => box(id, [0, level * LEVEL_GAP, 0], [2.7, 0.05, 1.8], { tone: "plate" });
const levelTop = (level) => level * LEVEL_GAP + 0.05;
MODELS.web3d = {
  title: "An exploded web page in four layers: HTML content at the base, the CSS layout, the optional WebGL scene and the browser viewport on top",
  view: { azimuth: 32, elevation: 28, drift: 3, turn: 8, explode: true },
  groups: [
    { id: "content", explode: [0, 0, 0] },
    { id: "layout", explode: [0, 0.34, 0] },
    { id: "scene", explode: [0, 0.68, 0] },
    { id: "viewport", explode: [0, 1.02, 0] }
  ],
  parts: [
    webLevel("content", 0),
    rect("content", "xz", [-0.62, levelTop(0) + SURFACE, -0.5], [0.9, 0.22], { tone: "ink" }),
    ...repeat(6, (index) => line("content", [[-1.05, levelTop(0) + SURFACE, -0.16 + index * 0.14], [-1.05 + [2.0, 1.7, 1.9, 1.2, 1.8, 0.9][index], levelTop(0) + SURFACE, -0.16 + index * 0.14]], { tone: index === 0 ? "signal" : "ghost" })),
    webLevel("layout", 1),
    box("layout", [0, levelTop(1), -0.62], [2.3, 0.04, 0.26]),
    ...repeat(3, (index) => box("layout", [-0.76 + index * 0.76, levelTop(1), 0.2], [0.64, 0.05, 0.82], { tone: index === 1 ? "wash" : "part" })),
    webLevel("scene", 2),
    post("scene", [0, levelTop(2), 0.05], 0.62, 0.014, { tone: "plate" }),
    box("scene", [-0.22, levelTop(2) + 0.014, 0.05], [0.28, 0.28, 0.28], { anim: { type: "spin", speed: 0.16, pivot: [0, 0.05] } }),
    box("scene", [0.24, levelTop(2) + 0.014, 0.05], [0.18, 0.18, 0.18], { tone: "wash", anim: { type: "spin", speed: 0.16, pivot: [0, 0.05] } }),
    post("scene", [0, levelTop(2) + 0.014, -0.36], 0.07, 0.24, { anim: { type: "spin", speed: 0.16, pivot: [0, 0.05] } }),
    rect("scene", "xz", [0, levelTop(2) + SURFACE, 0.05], [2.3, 1.4], { tone: "ghost" }),
    box("viewport", [0, 3 * LEVEL_GAP, -0.82], [2.7, 0.05, 0.16]),
    box("viewport", [0, 3 * LEVEL_GAP, 0.86], [2.7, 0.05, 0.08]),
    box("viewport", [-1.31, 3 * LEVEL_GAP, 0.02], [0.08, 0.05, 1.6]),
    box("viewport", [1.31, 3 * LEVEL_GAP, 0.02], [0.08, 0.05, 1.6]),
    ...repeat(3, (index) => post("viewport", [-1.18 + index * 0.1, 3 * LEVEL_GAP + 0.05, -0.82], 0.028, 0.012, { tone: index === 0 ? "signal" : "plate" }))
  ],
  traces: [
    trace("content", [[1.2, levelTop(0) + SURFACE, 0.78], [1.2, levelTop(1) - 0.05, 0.78]], { pulses: 1, speed: 0.3 }),
    trace("layout", [[1.2, levelTop(1) + SURFACE, 0.78], [1.2, levelTop(2) - 0.05, 0.78]], { pulses: 1, speed: 0.3 }),
    trace("scene", [[1.2, levelTop(2) + SURFACE, 0.78], [1.2, 3 * LEVEL_GAP, 0.78]], { pulses: 1, speed: 0.3 })
  ]
};

/* Recruiter profile: the four skill groups listed beside the drawing. */
const SKILLS = ["programming", "fullstack", "ai", "analytics"];
MODELS.skills = {
  title: "Four tool groups side by side: a database and code block, a browser with a server, a camera with an AI chip, and report bars beside a container",
  view: { azimuth: 26, elevation: 28, drift: 3, turn: 6, explode: true },
  groups: stationGroups(SKILLS),
  parts: [
    base(7.2, 2.3),
    ...SKILLS.map((id, index) => pad(id, [-2.7 + index * 1.8, -0.15], [1.5, 1.5])),
    ...repeat(3, (index) => post("programming", [-3.0, PAD + index * 0.14, -0.4], 0.27, 0.1, { tone: index === 2 ? "wash" : "part" })),
    box("programming", [-2.45, PAD, 0.12], [0.6, 0.06, 0.66]),
    ...repeat(5, (index) => line("programming", [[-2.68 + (index % 2) * 0.08, PAD + 0.06 + SURFACE, -0.12 + index * 0.11], [-2.68 + [0.38, 0.32, 0.44, 0.2, 0.3][index], PAD + 0.06 + SURFACE, -0.12 + index * 0.11]], { tone: index === 0 ? "signal" : "ghost" })),
    ...screen("fullstack", [-1.08, PAD, -0.55], [0.92, 0.56], "browser"),
    ...server("fullstack", [-0.62, PAD, 0.22], 2, 0.4),
    ...camera("ai", [0.42, PAD, -0.52], 0.66, "x"),
    box("ai", [1.0, PAD, -0.4], [0.34, 0.09, 0.8]),
    ...repeat(2, (index) => box("ai", [1.0, PAD + 0.09, -0.74], [0.17, 0.13, 0.17], {
      anim: { type: "slide", to: [0, 0, 0.62], speed: 0.16, phase: index / 2 }
    })),
    ...chip("ai", [0.82, PAD + 0.52, 0.28], 0.42),
    ...bars("analytics", [2.42, PAD, -0.48], [0.28, 0.42, 0.34, 0.52], 0.11, 0.05),
    box("analytics", [2.95, PAD, 0.2], [0.5, 0.28, 0.38]),
    ...repeat(4, (index) => line("analytics", [[2.75 + index * 0.13, PAD + 0.04, 0.392], [2.75 + index * 0.13, PAD + 0.24, 0.392]], { tone: "ghost" }))
  ],
  traces: [
    trace("base", [[-3.45, SURFACE, 0.85], [3.45, SURFACE, 0.85]], { pulses: 3, speed: 0.6 }),
    ...SKILLS.map((id, index) => trace("base", [[-2.7 + index * 1.8, SURFACE, 0.85], [-2.7 + index * 1.8, SURFACE, 0.62], [-2.7 + index * 1.8, PAD + SURFACE, 0.6], [-2.7 + index * 1.8, PAD + SURFACE, 0.48]], { pulses: 1, speed: 0.35 }))
  ]
};

/* Articles: two engineering notes laid out on a drafting desk. */
MODELS.articles = {
  title: "Two engineering notes on a drafting desk: a camera pipeline sketched on one card and a ledger beside a balance scale on the other, with a pen and a ruler",
  view: SQUARE_VIEW,
  groups: [
    { id: "base", explode: [0, 0, 0], interactive: false },
    { id: "multicam", explode: [-0.1, 0.36, 0] },
    { id: "audit", explode: [0.1, 0.5, 0] }
  ],
  parts: [
    base(4.6, 3.2),
    box("multicam", [-1.05, 0, -0.6], [2.0, 0.04, 1.5], { tone: "sheet" }),
    rect("multicam", "xz", [-1.05, 0.04 + SURFACE, -0.6], [1.84, 1.34], { tone: "ghost" }),
    ...camera("multicam", [-1.78, 0.04, -0.92], 0.42, "x"),
    ...frames("multicam", [-1.02, 0.04, -0.62], 3, 0.5),
    box("multicam", [-0.38, 0.04, -0.82], [0.4, 0.1, 0.4]),
    box("audit", [1.08, 0, 0.52], [2.0, 0.04, 1.5], { tone: "sheet" }),
    rect("audit", "xz", [1.08, 0.04 + SURFACE, 0.52], [1.84, 1.34], { tone: "ghost" }),
    ...ledger("audit", [0.45, 0.04, 0.42], [0.6, 0.7], 4),
    ...balance("audit", [1.42, 0.04, 0.38]),
    rod("base", [-1.0, 0.035, 0.85], 0.035, 1.3, "x"),
    rod("base", [-1.74, 0.035, 0.85], 0.02, 0.18, "x", { tone: "signal", edges: false }),
    box("base", [1.0, 0, -1.15], [1.7, 0.016, 0.16]),
    ...repeat(9, (index) => line("base", [[0.24 + index * 0.19, 0.016 + SURFACE, -1.23], [0.24 + index * 0.19, 0.016 + SURFACE, -1.23 + (index % 2 ? 0.05 : 0.09)]], { tone: "ghost" }))
  ],
  traces: [
    trace("multicam", [[-1.62, 0.04 + SURFACE, -0.18], [-1.62, 0.04 + SURFACE, -0.06], [-0.38, 0.04 + SURFACE, -0.06], [-0.38, 0.04 + SURFACE, -0.6]], { pulses: 2, speed: 0.4 }),
    trace("audit", [[0.4, 0.04 + SURFACE, 0.95], [1.42, 0.04 + SURFACE, 0.95], [1.42, 0.04 + SURFACE, 0.52]], { pulses: 2, speed: 0.4 })
  ]
};

/* Multi-camera monitoring article: camera → capture → inference → API and dashboard. */
const MULTICAM = ["source", "capture", "inference", "delivery"];
MODELS.multicam = {
  title: "Multi-camera monitoring pipeline: RTSP cameras, a frame-capture buffer, an inference worker behind a queue, and the API with a dashboard",
  view: WIDE_VIEW,
  groups: stationGroups(MULTICAM),
  parts: [
    base(6.3, 2.7),
    ...stationPads(MULTICAM, STATIONS_4),
    ...camera("source", [-2.62, PAD, -0.72], 0.6, "x"),
    ...camera("source", [-2.25, PAD, -0.05], 0.46, "x"),
    box("capture", [-0.8, PAD, -0.8], [0.62, 0.2, 0.28]),
    ...frames("capture", [-0.8, PAD, -0.08], 3, 0.6),
    ...repeat(4, (index) => box("inference", [0.8 - 0.34 + index * 0.2, PAD, 0.22], [0.14, 0.14, 0.14], {
      tone: index === 3 ? "wash" : "part",
      anim: { type: "slide", to: [0.2, 0, 0], speed: 0.5, phase: 0, fade: false, pingpong: true }
    })),
    ...gpu("inference", [0.8, PAD, -0.5]),
    ...server("delivery", [2.05, PAD, -0.55], 2, 0.3),
    ...screen("delivery", [2.62, PAD, 0.02], [0.72, 0.46], "chart")
  ],
  traces: [trace("base", meander(STATIONS_4, { bus: 0.98, front: 0.6, depthIn: 0.42 }), { pulses: 3, speed: 0.7 })]
};

/* Auditable portfolio calculations article: ledger → measures → reconciliation → report. */
const AUDIT = ["ledger", "measures", "reconcile", "report"];
MODELS.audit = {
  title: "Auditable calculation path: an ordered transaction ledger, a tray of defined measures, a balance scale for reconciliation and a checked report",
  view: WIDE_VIEW,
  groups: stationGroups(AUDIT),
  parts: [
    base(6.3, 2.7),
    ...stationPads(AUDIT, STATIONS_4),
    ...ledger("ledger", [-2.45, PAD, -0.3], [0.76, 0.86], 6),
    ...tray("measures", [-0.8, PAD, -0.35], [0.86, 0.86], 0.1),
    ...repeat(4, (index) => box("measures", [-0.98 + (index % 2) * 0.36, PAD + 0.035, -0.53 + Math.floor(index / 2) * 0.36], [0.28, [0.16, 0.22, 0.12, 0.19][index], 0.28], {
      tone: index === 1 ? "wash" : "part"
    })),
    ...balance("reconcile", [0.8, PAD, -0.4]),
    ...screen("report", [2.4, PAD, -0.5], [0.9, 0.6], "check"),
    ...bars("report", [2.4, PAD, 0.24], [0.14, 0.22, 0.18], 0.1, 0.05, 1)
  ],
  traces: [trace("base", meander(STATIONS_4, { bus: 0.98, front: 0.6, depthIn: 0.42 }), { pulses: 3, speed: 0.7 })]
};

/* Contact: a message route from India to remote collaborators. */
const ORIGIN = [-1.45, 0.62, 0.72];
MODELS.contact = {
  title: "A route map: messages leave a beacon in India and arc to three destinations, a freelance project screen, an office for full-time roles and two linked blocks for collaboration",
  view: SQUARE_VIEW,
  groups: [
    { id: "base", explode: [0, 0, 0], interactive: false },
    { id: "freelance", explode: [0.1, 0.4, -0.1] },
    { id: "fulltime", explode: [0.16, 0.3, 0.1] },
    { id: "collaboration", explode: [-0.1, 0.36, -0.12] }
  ],
  parts: [
    base(4.6, 3.3),
    ...repeat(11, (index) => line("base", [[-2.2 + index * 0.44, SURFACE, -1.55], [-2.2 + index * 0.44, SURFACE, 1.55]], { tone: "ghost" })),
    ...repeat(8, (index) => line("base", [[-2.2, SURFACE, -1.54 + index * 0.44], [2.2, SURFACE, -1.54 + index * 0.44]], { tone: "ghost" })),
    post("base", [ORIGIN[0], 0, ORIGIN[2]], 0.3, 0.02, { tone: "wash" }),
    post("base", [ORIGIN[0], 0.02, ORIGIN[2]], 0.035, 0.52),
    box("base", [ORIGIN[0], 0.54, ORIGIN[2]], [0.14, 0.14, 0.14], { tone: "signal", edges: false, anim: { type: "bob", amp: 0.03, speed: 0.6, phase: 0 } }),
    pad("freelance", [1.25, -0.95], [0.9, 0.8]),
    ...screen("freelance", [1.25, PAD, -1.05], [0.66, 0.42], "browser"),
    pad("fulltime", [1.45, 0.75], [0.9, 0.9]),
    box("fulltime", [1.45, PAD, 0.72], [0.5, 0.78, 0.46]),
    ...repeat(8, (index) => rect("fulltime", "xy", [1.33 + (index % 2) * 0.24, PAD + 0.16 + Math.floor(index / 2) * 0.16, 0.952], [0.13, 0.08], { tone: index === 5 ? "signal" : "ghost" })),
    pad("collaboration", [-0.35, -1.0], [1.1, 0.8]),
    box("collaboration", [-0.6, PAD, -1.0], [0.32, 0.32, 0.32]),
    box("collaboration", [-0.1, PAD, -1.0], [0.32, 0.22, 0.32], { tone: "wash" }),
    box("collaboration", [-0.35, PAD + 0.22, -1.0], [0.3, 0.05, 0.08])
  ],
  traces: [
    trace("freelance", arc([ORIGIN[0], 0.02, ORIGIN[2]], [1.25, PAD, -0.62], 1.05), { pulses: 2, speed: 0.6 }),
    trace("fulltime", arc([ORIGIN[0], 0.02, ORIGIN[2]], [1.12, PAD, 0.75], 0.85), { pulses: 2, speed: 0.6 }),
    trace("collaboration", arc([ORIGIN[0], 0.02, ORIGIN[2]], [-0.35, PAD, -0.66], 0.95), { pulses: 2, speed: 0.6 })
  ]
};

/* 404: a route of tiles with one missing, the lost tile hovering above the gap. */
const TILE = 0.44;
const tile = (x, z, options = {}) => box("base", [x, options.y ?? 0, z], [TILE, 0.045, TILE], options);
const ROUTE_TILES = [[-1.55, 0.55], [-1.03, 0.55], [-0.51, 0.55], [-0.51, 0.03], [0.01, 0.03]];
MODELS.notfound = {
  title: "A route of tiles that stops at a missing tile, with the lost tile floating above the gap and a barrier beyond it",
  view: SQUARE_VIEW,
  groups: [{ id: "base", explode: [0, 0, 0], interactive: false }, { id: "beyond", explode: [0.1, 0.34, -0.1] }],
  parts: [
    base(3.9, 2.2),
    ...ROUTE_TILES.map(([x, z], index) => tile(x, z, { tone: index === ROUTE_TILES.length - 1 ? "wash" : "part" })),
    rect("base", "xz", [0.53, SURFACE, 0.03], [TILE, TILE], { tone: "signal" }),
    tile(0.53, 0.03, { y: 0.34, anim: { type: "bob", amp: 0.08, speed: 0.32, phase: 0 } }),
    ...[[1.05, 0.03], [1.57, 0.03], [1.57, -0.49]].map(([x, z]) => box("beyond", [x, 0, z], [TILE, 0.045, TILE])),
    box("beyond", [1.57, 0.045, -0.49], [0.04, 0.72, 0.04]),
    box("beyond", [1.7, 0.54, -0.49], [0.24, 0.16, 0.012], { tone: "signal", edges: false }),
    box("beyond", [0.81, 0, -0.15], [0.05, 0.4, 0.05]),
    box("beyond", [0.81, 0, 0.21], [0.05, 0.4, 0.05]),
    box("beyond", [0.81, 0.32, 0.03], [0.07, 0.08, 0.46], { tone: "signal", edges: false })
  ],
  traces: [trace("base", [[-1.55, 0.045 + SURFACE, 0.55], [-0.51, 0.045 + SURFACE, 0.55], [-0.51, 0.045 + SURFACE, 0.03], [0.27, 0.045 + SURFACE, 0.03]], { pulses: 3, speed: 0.5 })]
};

/* Thank you: an enquiry travels from the form into the inbox. */
MODELS.delivered = {
  title: "An enquiry card travels from the contact form along a signal route into an inbox tray marked with a check",
  view: SQUARE_VIEW,
  groups: [
    { id: "base", explode: [0, 0, 0], interactive: false },
    { id: "form", explode: [-0.1, 0.36, -0.1] },
    { id: "inbox", explode: [0.1, 0.36, 0.1] }
  ],
  parts: [
    base(4.0, 2.5),
    pad("form", [-1.25, -0.5], [1.2, 1.0]),
    ...screen("form", [-1.25, PAD, -0.66], [0.84, 0.56], "rows"),
    box("base", [-0.1, 0, 0.3], [2.1, 0.06, 0.44]),
    ...envelope("base", [-0.95, 0.06, 0.3], { anim: { type: "slide", to: [1.85, 0, 0], speed: 0.2, phase: 0.15 } }),
    ...envelope("base", [-0.95, 0.06, 0.3], { anim: { type: "slide", to: [1.85, 0, 0], speed: 0.2, phase: 0.65 } }),
    pad("inbox", [1.3, 0.2], [1.1, 1.1]),
    ...tray("inbox", [1.3, PAD, 0.28], [0.8, 0.6]),
    box("inbox", [1.3, PAD + 0.035, 0.28], [0.5, 0.03, 0.34]),
    box("inbox", [1.31, PAD + 0.065, 0.27], [0.5, 0.03, 0.34]),
    line("inbox", [[1.12, 0.6, 0.28], [1.25, 0.47, 0.28], [1.54, 0.8, 0.28]], { tone: "signal", anim: { type: "bob", amp: 0.05, speed: 0.4, phase: 0 } }),
    line("inbox", [[1.13, 0.6, 0.29], [1.26, 0.475, 0.29], [1.55, 0.8, 0.29]], { tone: "signal", anim: { type: "bob", amp: 0.05, speed: 0.4, phase: 0 } })
  ],
  traces: [trace("base", [[-1.25, PAD + SURFACE, 0.0], [-1.25, SURFACE, 0.02], [-1.25, SURFACE, 0.68], [1.3, SURFACE, 0.68], [1.3, PAD + SURFACE, 0.66]], { pulses: 3, speed: 0.6 })]
};

/* Privacy notice: the three ways the site handles data, one station each. */
MODELS.privacy = {
  title: "Three data paths on one plate: an enquiry form sending a message into an inbox, page-view bars for aggregate analytics, and a browser with a theme switch for a preference kept on the visitor's device",
  view: SQUARE_VIEW,
  groups: [
    { id: "base", explode: [0, 0, 0], interactive: false },
    { id: "enquiry", explode: [-0.1, 0.36, -0.1] },
    { id: "analytics", explode: [0.1, 0.36, -0.1] },
    { id: "preferences", explode: [0, 0.5, 0.1] }
  ],
  parts: [
    base(4.4, 3.5),
    pad("enquiry", [-1.08, -0.72], [1.8, 1.4]),
    ...screen("enquiry", [-1.42, PAD, -0.98], [0.86, 0.58], "rows"),
    ...tray("enquiry", [-0.5, PAD, -0.62], [0.56, 0.5], 0.12),
    ...envelope("enquiry", [-1.36, PAD, -0.3], { anim: { type: "slide", to: [0.86, 0, -0.3], speed: 0.22, phase: 0.2 } }),
    pad("analytics", [1.08, -0.72], [1.8, 1.4]),
    ...screen("analytics", [1.08, PAD, -1.0], [1.0, 0.62], "bars"),
    ...bars("analytics", [1.08, PAD, -0.3], [0.16, 0.26, 0.2, 0.34, 0.28], 0.1, 0.06, 3),
    post("base", [0, 0, 0.1], 0.1, 0.05, { tone: "wash" }),
    post("base", [0, 0.05, 0.1], 0.04, 0.03, { tone: "signal", edges: false, anim: { type: "blink", speed: 0.6, phase: 0 } }),
    pad("preferences", [0, 0.86], [1.9, 1.3]),
    ...screen("preferences", [0.34, PAD, 0.7], [0.96, 0.54], "browser"),
    box("preferences", [-0.52, PAD, 1.0], [0.56, 0.06, 0.24], { tone: "wash" }),
    box("preferences", [-0.66, PAD + 0.06, 1.0], [0.22, 0.07, 0.2], {
      tone: "signal", edges: false, anim: { type: "slide", to: [0.28, 0, 0], speed: 0.3, phase: 0, fade: false, pingpong: true }
    })
  ],
  // Enquiries and analytics leave the browser; the theme preference has no trace because it stays on the device.
  traces: [...[-1, 1].map((side) => trace("base", [[side * 1.08, SURFACE, -0.01], [side * 1.08, SURFACE, 0.1], [side * 0.12, SURFACE, 0.1]], { pulses: 2, speed: 0.45 }))]
};

export const PAGE_MODELS = Object.freeze(MODELS);

/* ---------- Geometry helpers shared by the renderer and the poster generator ---------- */

/** Axis-aligned bounds [[minX, minY, minZ], [maxX, maxY, maxZ]] of a part at rest. */
export function partBounds(part) {
  if (part.kind === "box" || part.kind === "wire") {
    const [cx, cy, cz] = restCenter(part);
    const [w, h, d] = part.size;
    return [[cx - w / 2, cy - h / 2, cz - d / 2], [cx + w / 2, cy + h / 2, cz + d / 2]];
  }
  if (part.kind === "cylinder") {
    const [cx, cy, cz] = restCenter(part);
    const half = part.length / 2;
    const r = part.radius;
    if (part.axis === "y") return [[cx - r, cy - half, cz - r], [cx + r, cy + half, cz + r]];
    if (part.axis === "x") return [[cx - half, cy - r, cz - r], [cx + half, cy + r, cz + r]];
    return [[cx - r, cy - r, cz - half], [cx + r, cy + r, cz + half]];
  }
  if (part.kind === "rect") {
    const [cx, cy, cz] = restCenter(part);
    const [a, b] = part.size;
    if (part.plane === "xz") return [[cx - a / 2, cy, cz - b / 2], [cx + a / 2, cy, cz + b / 2]];
    if (part.plane === "xy") return [[cx - a / 2, cy - b / 2, cz], [cx + a / 2, cy + b / 2, cz]];
    return [[cx, cy - b / 2, cz - a / 2], [cx, cy + b / 2, cz + a / 2]];
  }
  const points = part.points.map((point) => offsetPoint(point, restOffset(part)));
  return [0, 1].map((side) => [0, 1, 2].map((axis) => (side ? Math.max : Math.min)(...points.map((point) => point[axis]))));
}

const offsetPoint = ([x, y, z], [dx, dy, dz]) => [x + dx, y + dy, z + dz];

/** Offset of a sliding part in its rest pose (the poster shows each slider at its phase). */
export function restOffset(part) {
  const anim = part.anim;
  if (!anim || anim.type !== "slide") return [0, 0, 0];
  const t = anim.pingpong ? 0 : anim.phase;
  return anim.to.map((value) => value * t);
}

export function restCenter(part) {
  return offsetPoint(part.center, restOffset(part));
}

/** Cumulative lengths along a trace, for placing pulses. */
export function traceLengths(points) {
  const lengths = [0];
  for (let index = 1; index < points.length; index += 1) {
    const [ax, ay, az] = points[index - 1];
    const [bx, by, bz] = points[index];
    lengths.push(lengths[index - 1] + Math.hypot(bx - ax, by - ay, bz - az));
  }
  return lengths;
}

/** Point at distance `distance` along a trace. */
export function pointAlong(points, lengths, distance, out = [0, 0, 0]) {
  const total = lengths[lengths.length - 1];
  const d = Math.min(total, Math.max(0, distance));
  let index = 1;
  while (index < lengths.length - 1 && lengths[index] < d) index += 1;
  const span = lengths[index] - lengths[index - 1] || 1;
  const t = (d - lengths[index - 1]) / span;
  for (let axis = 0; axis < 3; axis += 1) out[axis] = points[index - 1][axis] + (points[index][axis] - points[index - 1][axis]) * t;
  return out;
}

/** Bounds that cover every pose an animated part can take. */
function motionBounds(part) {
  const [min, max] = partBounds(part);
  const anim = part.anim;
  if (!anim) return [[min, max]];
  if (anim.type === "bob") return [[min, [max[0], max[1] + anim.amp, max[2]]]];
  if (anim.type === "slide") {
    const rest = restOffset(part);
    const start = [min.map((value, axis) => value - rest[axis]), max.map((value, axis) => value - rest[axis])];
    return [start, [start[0].map((value, axis) => value + anim.to[axis]), start[1].map((value, axis) => value + anim.to[axis])]];
  }
  if (anim.type === "spin") {
    const [px, pz] = anim.pivot;
    const reach = Math.max(...[min, max].flatMap((a) => [min, max].map((b) => Math.hypot(a[0] - px, b[2] - pz))));
    return [[[px - reach, min[1], pz - reach], [px + reach, max[1], pz + reach]]];
  }
  return [[min, max]];
}

/** Explode offset of a group for an explode amount 0–1. */
export function groupOffset(group, amount) {
  return group.explode.map((value) => value * amount);
}

/**
 * Picture-plane bounds that contain the plate across every view and explode state the live
 * model can reach, so the framing never pumps. The poster uses the same bounds, which keeps
 * the static drawing and the first WebGL frame aligned.
 */
export function frameBounds(model, { parallax = 1.6 } = {}) {
  const view = model.view;
  const groups = new Map(model.groups.map((group) => [group.id, group]));
  const swing = view.drift + view.turn / 2 + parallax;
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  const corners = [];
  model.parts.forEach((part) => {
    motionBounds(part).forEach(([min, max]) => {
      [0, 1].forEach((sx) => [0, 1].forEach((sy) => [0, 1].forEach((sz) => {
        corners.push({ group: part.group, point: [sx ? max[0] : min[0], sy ? max[1] : min[1], sz ? max[2] : min[2]] });
      })));
    });
  });
  model.traces.forEach((entry) => entry.points.forEach((point) => corners.push({ group: entry.group, point })));
  [-swing, 0, swing].forEach((azimuthOffset) => [-1.1, 0, 1.1].forEach((elevationOffset) => {
    const basis = viewBasis(view.azimuth + azimuthOffset, view.elevation + elevationOffset);
    [0, 1].forEach((amount) => corners.forEach(({ group, point }) => {
      const offset = groupOffset(groups.get(group), view.explode ? amount : 0);
      const p = project(offsetPoint(point, offset), basis);
      bounds.minX = Math.min(bounds.minX, p.x);
      bounds.maxX = Math.max(bounds.maxX, p.x);
      bounds.minY = Math.min(bounds.minY, p.y);
      bounds.maxY = Math.max(bounds.maxY, p.y);
    }));
  }));
  return bounds;
}

export { clamp01 };
