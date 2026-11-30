#!/usr/bin/env node
/**
 * Renders the static drawings of the engineering figure from the same model as the WebGL
 * scene (assets/js/scene/system-model.js). Mobile, reduced-motion, Save-Data and no-WebGL
 * visitors therefore see the same system the live drawing shows.
 *
 *   node scripts/render_scene_poster.mjs           write both posters
 *   node scripts/render_scene_poster.mjs --check   exit 1 if a committed poster is stale
 *
 * Colours are read from the --scene-* tokens in assets/css/engineering-scene.css; faces are
 * shaded with the same light model the renderer solves from FACE_SHADE. Standard library only.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  COMPONENTS,
  FACE_SHADE,
  LAYERS,
  LEVEL_COUNT,
  LIGHT_DIRECTION,
  PLATE,
  ROUTE,
  VIEW,
  levelTop,
  project,
  viewBasis
} from "../assets/js/scene/system-model.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CSS_PATH = join(ROOT, "assets", "css", "engineering-scene.css");
const OUTPUTS = { light: "assets/3d-experience-poster.svg", dark: "assets/3d-experience-poster-dark.svg" };
const SCALE = 100;
const MARGIN = 24;
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const REQUIRED_TOKENS = ["sheet", "plate", "part", "ink", "ghost", "signal", "shadow", "shadow-strength", "muted"];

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

/* ---------- Light model shared with system-renderer.js ---------- */

const [LX, LY, LZ] = LIGHT_DIRECTION;
const DIRECT = (FACE_SHADE.front - FACE_SHADE.side) / LZ;
const AMBIENT = FACE_SHADE.top - DIRECT * LY;
const GROUND = (2 * FACE_SHADE.side) / AMBIENT - 1;
const lambert = ([nx, ny, nz]) => AMBIENT * (GROUND + (1 - GROUND) * (0.5 * ny + 0.5)) + DIRECT * Math.max(0, nx * LX + ny * LY + nz * LZ);

/* ---------- Projection ---------- */

const basis = viewBasis(VIEW.azimuth, VIEW.elevation);
const sinElevation = Math.sin((VIEW.elevation * Math.PI) / 180);
const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

function toScreen(point) {
  const p = project(point, basis);
  const x = p.x * SCALE;
  const y = -p.y * SCALE;
  bounds.minX = Math.min(bounds.minX, x);
  bounds.maxX = Math.max(bounds.maxX, x);
  bounds.minY = Math.min(bounds.minY, y);
  bounds.maxY = Math.max(bounds.maxY, y);
  return [x, y];
}
const fmt = (value) => Number(value.toFixed(1)).toString();
const points = (list) => list.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(" ");
const depthOf = (point) => project(point, basis).depth;

/* ---------- Primitive painters ---------- */

function boxFaces([cx, cy, cz], [w, h, d], fill, stroke) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const xFace = basis.toCamera[0] > 0 ? x1 : x0;
  const zFace = basis.toCamera[2] > 0 ? z1 : z0;
  const faces = [
    { normal: [Math.sign(basis.toCamera[0]), 0, 0], corners: [[xFace, y0, z0], [xFace, y0, z1], [xFace, y1, z1], [xFace, y1, z0]] },
    { normal: [0, 0, Math.sign(basis.toCamera[2])], corners: [[x0, y0, zFace], [x1, y0, zFace], [x1, y1, zFace], [x0, y1, zFace]] },
    { normal: [0, 1, 0], corners: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]] }
  ];
  return faces.map((face) => `<polygon points="${points(face.corners.map(toScreen))}" fill="${shade(fill, lambert(face.normal))}" stroke="${stroke}"/>`).join("");
}

function verticalCylinder(part, fill, stroke, id) {
  const [cx, cy, cz] = part.center;
  const [topX, topY] = toScreen([cx, cy + part.height / 2, cz]);
  const [baseX, baseY] = toScreen([cx, cy - part.height / 2, cz]);
  const rx = part.radius * SCALE;
  const ry = part.radius * SCALE * sinElevation;
  toScreen([cx + part.radius, cy, cz + part.radius]);
  toScreen([cx - part.radius, cy, cz - part.radius]);
  const azimuth = (VIEW.azimuth * Math.PI) / 180;
  const stops = [
    [0, [-Math.cos(azimuth), 0, Math.sin(azimuth)]],
    [50, [Math.sin(azimuth), 0, Math.cos(azimuth)]],
    [100, [Math.cos(azimuth), 0, -Math.sin(azimuth)]]
  ].map(([offset, normal]) => `<stop offset="${offset}%" stop-color="${shade(fill, lambert(normal))}"/>`).join("");
  const gradient = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${fmt(topX - rx)}" y1="0" x2="${fmt(topX + rx)}" y2="0">${stops}</linearGradient>`;
  const side = `<path d="M${fmt(topX - rx)} ${fmt(topY)}L${fmt(baseX - rx)} ${fmt(baseY)}A${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(baseX + rx)} ${fmt(baseY)}L${fmt(topX + rx)} ${fmt(topY)}Z" fill="url(#${id})" stroke="${stroke}"/>`;
  const top = `<ellipse cx="${fmt(topX)}" cy="${fmt(topY)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="${shade(fill, lambert([0, 1, 0]))}" stroke="${stroke}"/>`;
  return { defs: gradient, body: side + top };
}

function lensCap(part, fill, stroke) {
  const [cx, cy, cz] = part.center;
  const z = cz + part.height / 2;
  const outline = Array.from({ length: 32 }, (_, index) => {
    const angle = (index / 32) * Math.PI * 2;
    return toScreen([cx + Math.cos(angle) * part.radius, cy + Math.sin(angle) * part.radius, z]);
  });
  return `<polygon points="${points(outline)}" fill="${shade(fill, lambert([0, 0, 1]))}" stroke="${stroke}"/>`;
}

function rectangle(plane, [cx, cy, cz], [a, b], stroke) {
  const corners = plane === "xz"
    ? [[cx - a / 2, cy, cz - b / 2], [cx + a / 2, cy, cz - b / 2], [cx + a / 2, cy, cz + b / 2], [cx - a / 2, cy, cz + b / 2]]
    : [[cx - a / 2, cy - b / 2, cz], [cx + a / 2, cy - b / 2, cz], [cx + a / 2, cy + b / 2, cz], [cx - a / 2, cy + b / 2, cz]];
  return `<polygon points="${points(corners.map(toScreen))}" fill="none" stroke="${stroke}"/>`;
}

/* ---------- Poster ---------- */

function renderPoster(palette, theme) {
  bounds.minX = Infinity;
  bounds.minY = Infinity;
  bounds.maxX = -Infinity;
  bounds.maxY = -Infinity;
  const defs = [];
  const body = [];
  const plateStroke = mix(palette.ghost, palette.ink, 0.85);
  const signal = palette.signal;
  let gradientIndex = 0;

  // Contact shadow under the bottom plate.
  const floorY = levelTop(0, 1) - PLATE.thickness;
  const [shadowX, shadowY] = toScreen([0.06, floorY, 0.04]);
  defs.push(`<radialGradient id="${theme}-shadow"><stop offset="0" stop-color="${palette.shadow}" stop-opacity="${palette["shadow-strength"]}"/><stop offset="1" stop-color="${palette.shadow}" stop-opacity="0"/></radialGradient>`);
  body.push(`<ellipse cx="${fmt(shadowX)}" cy="${fmt(shadowY)}" rx="${fmt(PLATE.width * 0.6 * SCALE)}" ry="${fmt(PLATE.depth * 0.46 * SCALE)}" fill="url(#${theme}-shadow)"/>`);

  for (let level = 0; level < LEVEL_COUNT; level += 1) {
    const top = levelTop(level, 1);
    body.push(`<g data-level="${level + 1}">`);
    body.push(boxFaces([0, top - PLATE.thickness / 2, 0], [PLATE.width, PLATE.thickness, PLATE.depth], palette.plate, plateStroke));
    LAYERS.filter((layer) => layer.level === level).forEach((layer) => {
      const [x0, x1, z0, z1] = layer.region;
      body.push(rectangle("xz", [(x0 + x1) / 2, top, (z0 + z1) / 2], [x1 - x0, z1 - z0], palette.ink));
    });
    ROUTE.filter((stroke) => !stroke.riser && stroke.level === level).forEach((stroke) => {
      const path = stroke.path.map(([x, z]) => toScreen([x, top, z]));
      body.push(`<polyline points="${points(path)}" stroke="${signal}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
    });
    ROUTE.filter((stroke) => stroke.riser && stroke.level + 1 === level).forEach((stroke) => {
      const [x, y] = toScreen([stroke.riser[0], top, stroke.riser[1]]);
      body.push(`<ellipse cx="${fmt(x)}" cy="${fmt(y)}" rx="${fmt(0.044 * SCALE)}" ry="${fmt(0.044 * SCALE * sinElevation)}" stroke="${signal}" stroke-width="1.5"/>`);
    });

    const parts = COMPONENTS
      .filter((part) => LAYERS.find((layer) => layer.id === part.layer).level === level)
      .map((part) => ({ part, depth: depthOf([part.center[0], part.center[1] + top, part.center[2]]) }))
      .sort((a, b) => a.depth - b.depth);
    parts.forEach(({ part }) => {
      const center = [part.center[0], part.center[1] + top, part.center[2]];
      if (part.kind === "box") {
        body.push(boxFaces(center, part.size, palette.part, palette.ink));
      } else if (part.kind === "cylinder" && part.axis === "y") {
        gradientIndex += 1;
        const cylinder = verticalCylinder({ ...part, center }, palette.part, palette.ink, `${theme}-cylinder-${gradientIndex}`);
        defs.push(cylinder.defs);
        body.push(cylinder.body);
      } else if (part.kind === "cylinder") {
        body.push(lensCap({ ...part, center }, palette.part, palette.ink));
      } else {
        body.push(rectangle(part.plane, center, part.size, palette.ink));
      }
    });

    const [tagX, tagY] = toScreen([PLATE.width / 2, top, -PLATE.depth / 2]);
    body.push(`<text x="${fmt(tagX + 12)}" y="${fmt(tagY + 4)}" fill="${palette.muted}" font-family="${MONO}" font-size="12" font-weight="600" letter-spacing="1">L${level + 1}</text>`);
    bounds.maxX = Math.max(bounds.maxX, tagX + 34);
    body.push("</g>");

    ROUTE.filter((stroke) => stroke.riser && stroke.level === level).forEach((stroke) => {
      const [x, z] = stroke.riser;
      const from = toScreen([x, top + stroke.lift, z]);
      const to = toScreen([x, levelTop(level + 1, 1) - PLATE.thickness, z]);
      body.push(`<line x1="${fmt(from[0])}" y1="${fmt(from[1])}" x2="${fmt(to[0])}" y2="${fmt(to[1])}" stroke="${signal}" stroke-width="2" stroke-linecap="round"/>`);
    });
  }

  const x = Math.floor(bounds.minX - MARGIN);
  const y = Math.floor(bounds.minY - MARGIN);
  const width = Math.ceil(bounds.maxX + MARGIN) - x;
  const height = Math.ceil(bounds.maxY + MARGIN) - y;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}" fill="none">`,
    "<title>Signal path: exploded drawing of five system levels, from plant-floor equipment to interfaces and reports</title>",
    "<!-- Generated by scripts/render_scene_poster.mjs from assets/js/scene/system-model.js. Do not edit by hand. -->",
    "<style>polygon,polyline,path,ellipse,line{vector-effect:non-scaling-stroke;stroke-linejoin:round}</style>",
    `<defs>${defs.join("")}</defs>`,
    ...body,
    "</svg>",
    ""
  ].join("\n");
}

const css = readFileSync(CSS_PATH, "utf8");
const palettes = {
  light: readPalette(css, /\n\.engineering-visual \{([^}]*)\}/, "Light"),
  dark: readPalette(css, /\nbody\.dark \.engineering-visual,\s*html\.dark \.engineering-visual \{([^}]*)\}/, "Dark")
};
const checkOnly = process.argv.includes("--check");
let stale = 0;
Object.entries(OUTPUTS).forEach(([theme, relativePath]) => {
  const output = renderPoster(palettes[theme], theme);
  const target = join(ROOT, relativePath);
  if (checkOnly) {
    if (!existsSync(target) || readFileSync(target, "utf8") !== output) {
      console.error(`${relativePath} is out of date; run node scripts/render_scene_poster.mjs`);
      stale += 1;
    }
    return;
  }
  writeFileSync(target, output);
  const size = output.match(/width="(\d+)" height="(\d+)"/);
  console.log(`wrote ${relativePath} (${size[1]}×${size[2]}, ${output.length} bytes)`);
});
if (checkOnly) {
  if (stale) process.exit(1);
  console.log("Scene posters are up to date.");
}
