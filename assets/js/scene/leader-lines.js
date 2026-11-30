/**
 * Drawing-style callout leaders: thin dog-leg lines from each layer's anchor point in the
 * 3D drawing to its row in the HTML legend. The SVG overlay is decorative (aria-hidden);
 * colour and weight come from CSS classes, so the stylesheet owns both themes.
 */
const SVG_NS = "http://www.w3.org/2000/svg";
const ELBOW = 18;
const GAP = 6;
const MOVE_THRESHOLD = 0.25;

/**
 * @param {HTMLElement} plate Positioned element the overlay covers; coordinates are relative to it.
 * @param {Map<string, HTMLElement>} rows Legend row for every layer id.
 */
export function createLeaderLines(plate, rows) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "scene-leaders");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const leaders = [...rows.entries()].map(([id, row]) => {
    const group = document.createElementNS(SVG_NS, "g");
    const path = document.createElementNS(SVG_NS, "path");
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("r", "2.5");
    group.append(path, dot);
    svg.append(group);
    return { id, row, group, path, dot, endX: 0, endY: 0, lastX: Number.NaN, lastY: Number.NaN, state: "" };
  });
  plate.append(svg);

  /** Read legend row positions relative to the plate. Call after layout changes only. */
  function measure() {
    const plateBounds = plate.getBoundingClientRect();
    leaders.forEach((leader) => {
      const bounds = leader.row.getBoundingClientRect();
      leader.endX = bounds.left - plateBounds.left - GAP;
      leader.endY = bounds.top - plateBounds.top + bounds.height / 2;
      leader.lastX = Number.NaN;
    });
  }

  /**
   * Write leader geometry for anchors in plate coordinates.
   * @param {Map<string, {x: number, y: number}>} anchors
   * @param {Map<string, string>} states "ghost", "focus" or "primary" for every layer id.
   */
  function update(anchors, states) {
    for (let index = 0; index < leaders.length; index += 1) {
      const leader = leaders[index];
      const state = states.get(leader.id);
      if (state !== leader.state) {
        leader.group.setAttribute("class", `scene-leader is-${state}`);
        leader.state = state;
      }
      const anchor = anchors.get(leader.id);
      if (Math.abs(anchor.x - leader.lastX) < MOVE_THRESHOLD && Math.abs(anchor.y - leader.lastY) < MOVE_THRESHOLD) continue;
      leader.lastX = anchor.x;
      leader.lastY = anchor.y;
      const elbowX = Math.max(anchor.x, leader.endX - ELBOW);
      leader.path.setAttribute(
        "d",
        `M${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)}L${elbowX.toFixed(1)} ${leader.endY.toFixed(1)}H${leader.endX.toFixed(1)}`
      );
      leader.dot.setAttribute("cx", anchor.x.toFixed(1));
      leader.dot.setAttribute("cy", anchor.y.toFixed(1));
    }
  }

  function dispose() {
    svg.remove();
    leaders.length = 0;
  }

  return { measure, update, dispose };
}
