#!/usr/bin/env node
/**
 * Renders the static drawings of every page plate from the same models as the WebGL renderer
 * (assets/js/scene/page-models.js). Reduced-motion, Save-Data, low-memory and no-WebGL
 * visitors therefore see the plate the live model shows, in its rest pose.
 *
 *   node scripts/render_page_posters.mjs           write every poster
 *   node scripts/render_page_posters.mjs --check   exit 1 if a committed poster is stale
 *
 * Colours come from the --scene-* tokens in assets/css/page-scene.css and faces are shaded with
 * the light model the renderer solves from FACE_SHADE. Parts are ordered with a separating-
 * axis test (painter's algorithm for axis-aligned solids). Standard library only.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FACE_SHADE, LIGHT_DIRECTION, project, viewBasis } from "../assets/js/scene/system-model.js";
import {
  FRAME_MARGIN,
  PAGE_MODELS,
  PULSE_RADIUS,
  frameBounds,
  partBounds,
  pointAlong,
  restCenter,
  restOffset,
  traceLengths
} from "../assets/js/scene/page-models.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CSS_PATH = join(ROOT, "assets", "css", "page-scene.css");
const OUTPUT_DIR = join(ROOT, "assets", "posters");
const SCALE = 100;
/** Tolerance for touching faces; stacking (y) is decided strictly so hairlines on a surface sort by x/z. */
const EPSILON = 0.006;
const EPSILON_Y = 0.0005;
const REQUIRED_TOKENS = ["sheet", "plate", "part", "ink", "ghost", "accent", "wash", "signal", "shadow", "shadow-strength"];

/* ---------- File access with readable failures ---------- */

const relative = (path) => path.slice(ROOT.length + 1) || path;

/** Stop with one clear line instead of a stack trace when a file cannot be read or written. */
function fail(action, path, error) {
  console.error(`render_page_posters: could not ${action} ${relative(path)} (${error.code || error.message})`);
  process.exit(1);
}

function readText(path) {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    return fail("read", path, error);
  }
}

/** Contents of a file, or null when it does not exist yet (a poster not generated so far). */
function readOptional(path) {
  if (!existsSync(path)) return null;
  return readText(path);
}

function writeText(path, text) {
  try {
    writeFileSync(path, text);
  } catch (error) {
    fail("write", path, error);
  }
}

/* ---------- Palette from the stylesheet ---------- */

function readPalette(css, pattern, label) {
  const match = css.match(pattern);
  if (!match) throw new Error(`${label} --scene-* block not found in ${CSS_PATH}`);
  const tokens = {};
  for (const [, name, value] of match[1].matchAll(/--scene-([a-z-]+):\s*([^;]+);/g)) tokens[name] = value.trim();
  REQUIRED_TOKENS.forEach((name) => {
    if (!(name in tokens)) throw new Error(`${label} palette is missing --scene-${name}`);
  });
  return tokens;
}

/* ---------- Colour maths (sRGB transfer functions, as in Three.js) ---------- */

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const parseHex = (hex) => {
  const value = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) throw new Error(`Expected a #rrggbb colour, got ${hex}`);
  return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255);
};
const toHex = (linear) => `#${linear.map((c) => Math.round(toSrgb(Math.min(1, Math.max(0, c))) * 255).toString(16).padStart(2, "0")).join("")}`;
const shade = (hex, factor) => toHex(parseHex(hex).map((c) => toLinear(c) * factor));
const mix = (a, b, amount) => {
  const from = parseHex(a).map(toLinear);
  const to = parseHex(b).map(toLinear);
  return toHex(from.map((c, index) => c + (to[index] - c) * amount));
};

/* ---------- Light model shared with page-renderer.js ---------- */

const [LX, LY, LZ] = LIGHT_DIRECTION;
const DIRECT = (FACE_SHADE.front - FACE_SHADE.side) / LZ;
const AMBIENT = FACE_SHADE.top - DIRECT * LY;
const GROUND = (2 * FACE_SHADE.side) / AMBIENT - 1;
const lambert = ([nx, ny, nz]) => AMBIENT * (GROUND + (1 - GROUND) * (0.5 * ny + 0.5)) + DIRECT * Math.max(0, nx * LX + ny * LY + nz * LZ);

const fmt = (value) => Number(value.toFixed(1)).toString();
const pts = (list) => list.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(" ");
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Convex hull of 2D points (monotone chain). */
function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  sorted.forEach((point) => {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop();
    lower.push(point);
  });
  const upper = [];
  [...sorted].reverse().forEach((point) => {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop();
    upper.push(point);
  });
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/* ---------- Poster ---------- */

function renderPoster(id, model, palette, theme) {
  const view = model.view;
  const basis = viewBasis(view.azimuth, view.elevation);
  const screen = (point) => {
    const p = project(point, basis);
    return [p.x * SCALE, -p.y * SCALE];
  };
  const tone = {
    part: palette.part,
    plate: palette.plate,
    wash: palette.wash,
    signal: palette.signal,
    ink: palette.ink,
    sheet: palette.sheet
  };
  const lineTone = { ink: palette.ink, ghost: palette.ghost, signal: palette.signal, accent: palette.accent };
  const plateEdge = mix(palette.ghost, palette.ink, 0.85);
  const defs = [];
  const items = [];
  let gradientIndex = 0;

  const add = (bounds, svg) => {
    const center = [0, 1, 2].map((axis) => (bounds[0][axis] + bounds[1][axis]) / 2);
    const corners = [];
    [0, 1].forEach((sx) => [0, 1].forEach((sy) => [0, 1].forEach((sz) => corners.push(screen([bounds[sx][0], bounds[sy][1], bounds[sz][2]])))));
    items.push({
      bounds,
      svg,
      depth: project(center, basis).depth,
      box: [Math.min(...corners.map((c) => c[0])), Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[1]))]
    });
  };

  model.parts.forEach((part) => {
    const bounds = partBounds(part);
    if (part.kind === "box") {
      const [min, max] = bounds;
      const fill = tone[part.tone];
      const stroke = part.edges ? (part.tone === "plate" ? plateEdge : palette.ink) : "none";
      const faces = [
        { normal: [1, 0, 0], corners: [[max[0], min[1], min[2]], [max[0], min[1], max[2]], [max[0], max[1], max[2]], [max[0], max[1], min[2]]] },
        { normal: [-1, 0, 0], corners: [[min[0], min[1], min[2]], [min[0], max[1], min[2]], [min[0], max[1], max[2]], [min[0], min[1], max[2]]] },
        { normal: [0, 1, 0], corners: [[min[0], max[1], min[2]], [max[0], max[1], min[2]], [max[0], max[1], max[2]], [min[0], max[1], max[2]]] },
        { normal: [0, 0, 1], corners: [[min[0], min[1], max[2]], [max[0], min[1], max[2]], [max[0], max[1], max[2]], [min[0], max[1], max[2]]] },
        { normal: [0, 0, -1], corners: [[min[0], min[1], min[2]], [min[0], max[1], min[2]], [max[0], max[1], min[2]], [max[0], min[1], min[2]]] }
      ];
      const svg = faces
        .filter((face) => dot(face.normal, basis.toCamera) > 1e-6)
        .map((face) => {
          const color = shade(fill, lambert(face.normal));
          return `<polygon points="${pts(face.corners.map(screen))}" fill="${color}" stroke="${stroke === "none" ? color : stroke}"${stroke === "none" ? ' stroke-width="0.5"' : ""}/>`;
        })
        .join("");
      add(bounds, svg);
      return;
    }
    if (part.kind === "cylinder") {
      const [cx, cy, cz] = restCenter(part);
      const half = part.length / 2;
      const axis = part.axis === "x" ? [1, 0, 0] : part.axis === "y" ? [0, 1, 0] : [0, 0, 1];
      const circle = (offset) => Array.from({ length: 36 }, (_, index) => {
        const a = (index / 36) * Math.PI * 2;
        const u = Math.cos(a) * part.radius;
        const v = Math.sin(a) * part.radius;
        if (part.axis === "y") return [cx + u, cy + offset, cz + v];
        if (part.axis === "x") return [cx + offset, cy + u, cz + v];
        return [cx + u, cy + v, cz + offset];
      });
      const ends = [circle(-half), circle(half)];
      const outline = hull([...ends[0], ...ends[1]].map(screen));
      const fill = tone[part.tone];
      const stroke = part.edges ? (part.tone === "plate" ? plateEdge : palette.ink) : "none";
      const capSign = dot(axis, basis.toCamera) >= 0 ? 1 : -1;
      const capNormal = axis.map((value) => value * capSign);
      // Side shading: the part of the camera direction perpendicular to the axis.
      const along = dot(axis, basis.toCamera);
      const sideNormal = basis.toCamera.map((value, index) => value - along * axis[index]);
      const sideLength = Math.hypot(...sideNormal) || 1;
      let sideFill = shade(fill, lambert(sideNormal.map((value) => value / sideLength)));
      if (part.axis === "y" && part.length > 0.04) {
        gradientIndex += 1;
        const gid = `${id}-${theme}-cyl-${gradientIndex}`;
        const az = (view.azimuth * Math.PI) / 180;
        const xs = outline.map((p) => p[0]);
        const stops = [
          [0, [-Math.cos(az), 0, Math.sin(az)]],
          [50, [Math.sin(az), 0, Math.cos(az)]],
          [100, [Math.cos(az), 0, -Math.sin(az)]]
        ].map(([offset, normal]) => `<stop offset="${offset}%" stop-color="${shade(fill, lambert(normal))}"/>`).join("");
        defs.push(`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${fmt(Math.min(...xs))}" y1="0" x2="${fmt(Math.max(...xs))}" y2="0">${stops}</linearGradient>`);
        sideFill = `url(#${gid})`;
      }
      const capColor = shade(fill, lambert(capNormal));
      const strokeAttr = stroke === "none" ? 'stroke="none"' : `stroke="${stroke}"`;
      const cap = (capSign > 0 ? ends[1] : ends[0]).map(screen);
      add(bounds, `<polygon points="${pts(outline)}" fill="${sideFill}" ${strokeAttr}/><polygon points="${pts(cap)}" fill="${capColor}" ${strokeAttr}/>`);
      return;
    }
    if (part.kind === "rect") {
      const [cx, cy, cz] = restCenter(part);
      const [a, b] = part.size;
      const corners = part.plane === "xz"
        ? [[cx - a / 2, cy, cz - b / 2], [cx + a / 2, cy, cz - b / 2], [cx + a / 2, cy, cz + b / 2], [cx - a / 2, cy, cz + b / 2]]
        : part.plane === "xy"
          ? [[cx - a / 2, cy - b / 2, cz], [cx + a / 2, cy - b / 2, cz], [cx + a / 2, cy + b / 2, cz], [cx - a / 2, cy + b / 2, cz]]
          : [[cx, cy - b / 2, cz - a / 2], [cx, cy - b / 2, cz + a / 2], [cx, cy + b / 2, cz + a / 2], [cx, cy + b / 2, cz - a / 2]];
      add(bounds, `<polygon points="${pts(corners.map(screen))}" fill="none" stroke="${lineTone[part.tone]}"/>`);
      return;
    }
    if (part.kind === "wire") {
      const [min, max] = bounds;
      const xs = [min[0], max[0]];
      const ys = [min[1], max[1]];
      const zs = [min[2], max[2]];
      const segments = [];
      ys.forEach((y) => zs.forEach((z) => segments.push([[xs[0], y, z], [xs[1], y, z]])));
      xs.forEach((x) => zs.forEach((z) => segments.push([[x, ys[0], z], [x, ys[1], z]])));
      xs.forEach((x) => ys.forEach((y) => segments.push([[x, y, zs[0]], [x, y, zs[1]]])));
      const d = segments.map(([a, b]) => {
        const [ax, ay] = screen(a);
        const [bx, by] = screen(b);
        return `M${fmt(ax)} ${fmt(ay)}L${fmt(bx)} ${fmt(by)}`;
      }).join("");
      add(bounds, `<path d="${d}" stroke="${lineTone[part.tone]}"/>`);
      return;
    }
    // Hairline polyline: one item per segment so each sorts against the parts it crosses.
    const offset = restOffset(part);
    const points = part.points.map(([x, y, z]) => [x + offset[0], y + offset[1], z + offset[2]]);
    for (let index = 1; index < points.length; index += 1) {
      const a = points[index - 1];
      const b = points[index];
      add([[0, 1, 2].map((axis) => Math.min(a[axis], b[axis])), [0, 1, 2].map((axis) => Math.max(a[axis], b[axis]))],
        `<polyline points="${pts([a, b].map(screen))}" stroke="${lineTone[part.tone]}" stroke-linecap="round"/>`);
    }
  });

  model.traces.forEach((entry) => {
    const points = entry.points;
    for (let index = 1; index < points.length; index += 1) {
      const a = points[index - 1];
      const b = points[index];
      add([[0, 1, 2].map((axis) => Math.min(a[axis], b[axis])), [0, 1, 2].map((axis) => Math.max(a[axis], b[axis]))],
        `<polyline points="${pts([a, b].map(screen))}" stroke="${palette.signal}" stroke-width="2" stroke-linecap="round"/>`);
    }
    const lengths = traceLengths(points);
    const total = lengths[lengths.length - 1];
    for (let pulse = 0; pulse < entry.pulses; pulse += 1) {
      const at = pointAlong(points, lengths, ((pulse + 0.55) / entry.pulses) * total);
      const [x, y] = screen(at);
      const r = PULSE_RADIUS;
      add([[at[0] - r, at[1], at[2] - r], [at[0] + r, at[1] + r, at[2] + r]],
        `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(PULSE_RADIUS * SCALE)}" fill="${palette.signal}" stroke="none"/>`);
    }
  });

  /* Painter's order: a separating axis decides which of two overlapping items is behind. */
  const sign = basis.toCamera.map((value) => (value >= 0 ? 1 : -1));
  sign[1] = 1;
  const behind = (a, b) => {
    for (const axis of [1, 0, 2]) {
      const tolerance = axis === 1 ? EPSILON_Y : EPSILON;
      if (sign[axis] > 0) {
        if (a.bounds[1][axis] <= b.bounds[0][axis] + tolerance) return true;
        if (b.bounds[1][axis] <= a.bounds[0][axis] + tolerance) return false;
      } else {
        if (a.bounds[0][axis] >= b.bounds[1][axis] - tolerance) return true;
        if (b.bounds[0][axis] >= a.bounds[1][axis] - tolerance) return false;
      }
    }
    return a.depth < b.depth;
  };
  const overlaps = (a, b) => a.box[0] < b.box[2] && b.box[0] < a.box[2] && a.box[1] < b.box[3] && b.box[1] < a.box[3];
  const count = items.length;
  const after = items.map(() => []);
  const pending = new Array(count).fill(0);
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      if (!overlaps(items[i], items[j])) continue;
      if (behind(items[i], items[j])) {
        after[i].push(j);
        pending[j] += 1;
      } else {
        after[j].push(i);
        pending[i] += 1;
      }
    }
  }
  const order = [];
  const done = new Array(count).fill(false);
  while (order.length < count) {
    let next = -1;
    for (let index = 0; index < count; index += 1) {
      if (done[index] || pending[index] > 0) continue;
      if (next < 0 || items[index].depth < items[next].depth) next = index;
    }
    if (next < 0) {
      // A cycle: release the farthest remaining item.
      for (let index = 0; index < count; index += 1) {
        if (!done[index] && (next < 0 || items[index].depth < items[next].depth)) next = index;
      }
    }
    done[next] = true;
    order.push(next);
    after[next].forEach((index) => { pending[index] -= 1; });
  }

  /* Frame: the same picture-plane bounds the live model is fitted to. */
  const frame = frameBounds(model);
  const halfWidth = ((frame.maxX - frame.minX) / 2) * FRAME_MARGIN * SCALE;
  const halfHeight = ((frame.maxY - frame.minY) / 2) * FRAME_MARGIN * SCALE;
  const centerX = ((frame.maxX + frame.minX) / 2) * SCALE;
  const centerY = (-(frame.maxY + frame.minY) / 2) * SCALE;
  const x = Math.floor(centerX - halfWidth);
  const y = Math.floor(centerY - halfHeight);
  const width = Math.ceil(halfWidth * 2);
  const height = Math.ceil(halfHeight * 2);

  /* Soft contact shadow under the footprint. */
  const all = model.parts.map(partBounds);
  const floor = Math.min(...all.map((b) => b[0][1]));
  const footprint = [[Math.min(...all.map((b) => b[0][0])), Math.min(...all.map((b) => b[0][2]))], [Math.max(...all.map((b) => b[1][0])), Math.max(...all.map((b) => b[1][2]))]];
  const shadowCorners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, k]) => screen([footprint[i][0], floor, footprint[k][1]]));
  const sx = shadowCorners.map((p) => p[0]);
  const sy = shadowCorners.map((p) => p[1]);
  const shadowId = `${id}-${theme}-shadow`;
  defs.push(`<radialGradient id="${shadowId}"><stop offset="0" stop-color="${palette.shadow}" stop-opacity="${palette["shadow-strength"]}"/><stop offset="1" stop-color="${palette.shadow}" stop-opacity="0"/></radialGradient>`);
  const shadow = `<ellipse cx="${fmt((Math.min(...sx) + Math.max(...sx)) / 2 + 6)}" cy="${fmt((Math.min(...sy) + Math.max(...sy)) / 2 + 10)}" rx="${fmt((Math.max(...sx) - Math.min(...sx)) * 0.56)}" ry="${fmt((Math.max(...sy) - Math.min(...sy)) * 0.62)}" fill="url(#${shadowId})"/>`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}" fill="none">`,
    `<title>${model.title}</title>`,
    "<!-- Generated by scripts/render_page_posters.mjs from assets/js/scene/page-models.js. Do not edit by hand. -->",
    "<style>polygon,polyline,path,ellipse,line{vector-effect:non-scaling-stroke;stroke-linejoin:round}</style>",
    `<defs>${defs.join("")}</defs>`,
    shadow,
    ...order.map((index) => items[index].svg),
    "</svg>",
    ""
  ].join("\n");
}

const css = readText(CSS_PATH);
const palettes = {
  light: readPalette(css, /\n\.page-figure \{([^}]*)\}/, "Light"),
  dark: readPalette(css, /\nbody\.dark \.page-figure,\s*html\.dark \.page-figure \{([^}]*)\}/, "Dark")
};
const checkOnly = process.argv.includes("--check");
const only = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
try {
  mkdirSync(OUTPUT_DIR, { recursive: true });
} catch (error) {
  fail("create", OUTPUT_DIR, error);
}
let stale = 0;
Object.entries(PAGE_MODELS).forEach(([id, model]) => {
  if (only.length && !only.includes(id)) return;
  Object.entries(palettes).forEach(([theme, palette]) => {
    const output = renderPoster(id, model, palette, theme);
    const name = theme === "light" ? `${id}.svg` : `${id}-dark.svg`;
    const target = join(OUTPUT_DIR, name);
    if (checkOnly) {
      if (readOptional(target) !== output) {
        console.error(`assets/posters/${name} is out of date; run node scripts/render_page_posters.mjs`);
        stale += 1;
      }
      return;
    }
    writeText(target, output);
    const size = output.match(/width="(\d+)" height="(\d+)"/);
    console.log(`wrote assets/posters/${name} (${size[1]}×${size[2]}, ${output.length} bytes)`);
  });
});
/* Every key and linked element on a page must name a station of that page's plate. */
function checkPageLinks() {
  const problems = [];
  const pages = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch (error) {
      problems.push(`could not list ${relative(dir)} (${error.code || error.message})`);
      return;
    }
    entries.forEach((entry) => {
      if (entry.name.startsWith(".") || entry.name === "node_modules") return;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".html")) pages.push(path);
    });
  };
  walk(ROOT);
  pages.forEach((path) => {
    let html;
    try {
      html = readFileSync(path, "utf8");
    } catch (error) {
      problems.push(`could not read ${relative(path)} (${error.code || error.message})`);
      return;
    }
    const rel = relative(path);
    for (const figure of html.matchAll(/<figure\b[^>]*data-page-scene="([^"]+)"[^>]*>([\s\S]*?)<\/figure>/g)) {
      const [whole, id, inner] = figure;
      const model = PAGE_MODELS[id];
      if (!model) {
        problems.push(`${rel}: unknown page plate "${id}"`);
        continue;
      }
      const stations = new Set(model.groups.filter((group) => group.interactive !== false).map((group) => group.id));
      const figureId = whole.match(/\bid="([^"]+)"/)?.[1];
      const links = [...inner.matchAll(/data-scene-link="([^"]+)"/g)].map((match) => match[1]);
      if (figureId) {
        for (const match of html.matchAll(/data-scene-link="([^"]+)"[^>]*data-scene-for="([^"]+)"/g)) {
          if (match[2] === figureId) links.push(match[1]);
        }
      }
      links.forEach((link) => {
        if (!stations.has(link)) problems.push(`${rel}: data-scene-link="${link}" is not a station of plate "${id}"`);
      });
      for (const [, name, width, height] of inner.matchAll(/src="\/assets\/posters\/([a-z0-9-]+\.svg)" alt="" width="(\d+)" height="(\d+)"/g)) {
        const target = join(OUTPUT_DIR, name);
        const size = readOptional(target)?.match(/width="(\d+)" height="(\d+)"/) ?? null;
        if (!size || size[1] !== width || size[2] !== height) problems.push(`${rel}: ${name} is drawn at ${size ? `${size[1]}×${size[2]}` : "nothing"}, but the page declares ${width}×${height}`);
      }
    }
  });
  return problems;
}

if (checkOnly) {
  const problems = checkPageLinks();
  problems.forEach((problem) => console.error(problem));
  if (stale || problems.length) process.exit(1);
  console.log("Page posters are up to date and every key names a station.");
}
