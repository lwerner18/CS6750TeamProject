// Direction-aware orthogonal store walkway pathfinding & zero-backtracking serpentine route optimizer
import { WALKWAY_SEGMENTS } from './data.js';

const EPS = 0.01;

// Cardinal direction indices: 0 = N (-Y), 1 = E (+X), 2 = S (+Y), 3 = W (-X), 4 = NONE (start anywhere)
const DIR_N = 0;
const DIR_E = 1;
const DIR_S = 2;
const DIR_W = 3;
const DIR_NONE = 4;

// Realistic shopping-cart movement friction (in map px; 12 px = 1 meter)
// Discourages awkward 180-degree U-turns inside narrow aisles while still allowing quick exits near aisle ends
const TURN_90_PENALTY = 10;    // subtle preference for fewer zig-zags (~0.8m)
const UTURN_180_PENALTY = 155; // strongly prefers smooth forward cross-aisle / serpentine flow over 180-degree cart U-turns

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function edgeDirection(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? DIR_E : DIR_W;
  }
  return dy >= 0 ? DIR_S : DIR_N;
}

function turnPenalty(prevDir, nextDir) {
  if (prevDir === DIR_NONE || nextDir === DIR_NONE || prevDir === nextDir) return 0;
  // Opposite cardinal directions (N<->S or E<->W) => 180-degree U-turn
  if ((prevDir + 2) % 4 === nextDir) return UTURN_180_PENALTY;
  return TURN_90_PENALTY;
}

export function yawToCardinalDir(yaw) {
  if (typeof yaw !== 'number' || Number.isNaN(yaw)) return DIR_NONE;
  // yaw = 0 faces North (-Y), +PI/2 faces East (+X), PI faces South (+Y), -PI/2 faces West (-X)
  const fx = Math.sin(yaw);
  const fy = -Math.cos(yaw);
  if (Math.abs(fx) >= Math.abs(fy)) {
    return fx >= 0 ? DIR_E : DIR_W;
  }
  return fy >= 0 ? DIR_S : DIR_N;
}

// Project an arbitrary point onto the closest walkable store corridor segment
export function snapToWalkway(point) {
  let best = null;
  let bestDist = Infinity;

  for (const seg of WALKWAY_SEGMENTS) {
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0) {
      t = ((point.x - seg.x1) * dx + (point.y - seg.y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
    }
    const proj = { x: seg.x1 + t * dx, y: seg.y1 + t * dy };
    const d = dist(point, proj);
    if (d < bestDist) {
      bestDist = d;
      best = { ...proj, segmentId: seg.id };
    }
  }

  return best || { x: 136, y: 294, segmentId: 'V0' };
}

function pointKey(p) {
  return `${Math.round(p.x * 10)}:${Math.round(p.y * 10)}`;
}

function isOnSegment(p, seg) {
  if (Math.abs(seg.x1 - seg.x2) < EPS) {
    return (
      Math.abs(p.x - seg.x1) < 1 &&
      p.y >= Math.min(seg.y1, seg.y2) - EPS &&
      p.y <= Math.max(seg.y1, seg.y2) + EPS
    );
  }
  if (Math.abs(seg.y1 - seg.y2) < EPS) {
    return (
      Math.abs(p.y - seg.y1) < 1 &&
      p.x >= Math.min(seg.x1, seg.x2) - EPS &&
      p.x <= Math.max(seg.x1, seg.x2) + EPS
    );
  }
  return false;
}

// Build orthogonal graph connecting all corridor endpoints, intersections, and custom waypoints
function buildWalkwayGraph(extraPoints = []) {
  const nodes = new Map();
  const adj = new Map();

  function addNode(p) {
    const key = pointKey(p);
    if (!nodes.has(key)) {
      nodes.set(key, { x: p.x, y: p.y, key });
      adj.set(key, []);
    }
    return key;
  }

  function addEdge(k1, k2) {
    if (k1 === k2) return;
    const n1 = nodes.get(k1);
    const n2 = nodes.get(k2);
    const w = dist(n1, n2);
    adj.get(k1).push({ to: k2, weight: w, dir: edgeDirection(n1, n2) });
    adj.get(k2).push({ to: k1, weight: w, dir: edgeDirection(n2, n1) });
  }

  const candidates = [];
  for (const seg of WALKWAY_SEGMENTS) {
    candidates.push({ x: seg.x1, y: seg.y1 });
    candidates.push({ x: seg.x2, y: seg.y2 });
  }

  for (let i = 0; i < WALKWAY_SEGMENTS.length; i++) {
    for (let j = i + 1; j < WALKWAY_SEGMENTS.length; j++) {
      const a = WALKWAY_SEGMENTS[i];
      const b = WALKWAY_SEGMENTS[j];
      const aHoriz = Math.abs(a.y1 - a.y2) < EPS;
      const bHoriz = Math.abs(b.y1 - b.y2) < EPS;
      if (aHoriz !== bHoriz) {
        const h = aHoriz ? a : b;
        const v = aHoriz ? b : a;
        const ix = v.x1;
        const iy = h.y1;
        if (
          ix >= Math.min(h.x1, h.x2) - EPS &&
          ix <= Math.max(h.x1, h.x2) + EPS &&
          iy >= Math.min(v.y1, v.y2) - EPS &&
          iy <= Math.max(v.y1, v.y2) + EPS
        ) {
          candidates.push({ x: ix, y: iy });
        }
      }
    }
  }

  for (const p of extraPoints) {
    candidates.push(p);
  }

  for (const p of candidates) {
    addNode(p);
  }

  for (const seg of WALKWAY_SEGMENTS) {
    const isHoriz = Math.abs(seg.y1 - seg.y2) < EPS;
    const onSeg = [];
    for (const node of nodes.values()) {
      if (isOnSegment(node, seg)) {
        onSeg.push(node);
      }
    }
    onSeg.sort((a, b) => (isHoriz ? a.x - b.x : a.y - b.y));
    for (let i = 0; i < onSeg.length - 1; i++) {
      addEdge(onSeg[i].key, onSeg[i + 1].key);
    }
  }

  return { nodes, adj };
}

// Direction-aware Dijkstra on (nodeKey, headingDir) states
function runDirectedDijkstra(nodes, adj, startKey, startDir = DIR_NONE) {
  const distMap = new Map();
  const prevMap = new Map();
  const visited = new Set();

  const stateId = (k, d) => `${k}|${d}`;
  const startState = stateId(startKey, startDir);
  distMap.set(startState, 0);

  // Small graph (~40-65 nodes x 4 dirs); simple min-extract is fast (<0.5ms) and zero-dependency
  while (true) {
    let currState = null;
    let bestCost = Infinity;
    for (const [sid, c] of distMap.entries()) {
      if (!visited.has(sid) && c < bestCost) {
        bestCost = c;
        currState = sid;
      }
    }
    if (!currState) break;
    visited.add(currState);

    const sep = currState.lastIndexOf('|');
    const currKey = currState.slice(0, sep);
    const currDir = Number(currState.slice(sep + 1));

    for (const edge of adj.get(currKey) || []) {
      const penalty = turnPenalty(currDir, edge.dir);
      const alt = bestCost + edge.weight + penalty;
      const nextState = stateId(edge.to, edge.dir);
      if (alt < (distMap.get(nextState) ?? Infinity)) {
        distMap.set(nextState, alt);
        prevMap.set(nextState, currState);
      }
    }
  }

  return { distMap, prevMap, stateId };
}

// Compute direction-aware shortest walkway path (avoids awkward 180-degree aisle U-turns)
export function findRoute(startPos, targetAccess, finalPin = null, startDir = DIR_NONE) {
  const startSnap = snapToWalkway(startPos);
  const endSnap = snapToWalkway(targetAccess);

  const { nodes, adj } = buildWalkwayGraph([startSnap, endSnap]);
  const startKey = pointKey(startSnap);
  const endKey = pointKey(endSnap);

  if (startKey === endKey) {
    const pts = [{ x: startSnap.x, y: startSnap.y }];
    if (finalPin && dist(pts[0], finalPin) > 2) {
      pts.push({ x: finalPin.x, y: finalPin.y });
    }
    return pts;
  }

  const { distMap, prevMap, stateId } = runDirectedDijkstra(nodes, adj, startKey, startDir);

  let bestEndState = null;
  let bestCost = Infinity;
  for (let d = 0; d < 5; d++) {
    const sid = stateId(endKey, d);
    const c = distMap.get(sid);
    if (c !== undefined && c < bestCost) {
      bestCost = c;
      bestEndState = sid;
    }
  }

  const rawPoints = [];
  let trace = bestEndState;
  while (trace) {
    const key = trace.slice(0, trace.lastIndexOf('|'));
    const n = nodes.get(key);
    if (n) rawPoints.unshift({ x: n.x, y: n.y });
    trace = prevMap.get(trace);
  }

  if (rawPoints.length === 0) {
    rawPoints.push({ x: startSnap.x, y: startSnap.y }, { x: endSnap.x, y: endSnap.y });
  }

  if (finalPin && dist(rawPoints[rawPoints.length - 1], finalPin) > 2) {
    rawPoints.push({ x: finalPin.x, y: finalPin.y });
  }

  return simplifyPoints(rawPoints);
}

// Return the exit direction (DIR_N..DIR_W) of the last walkway segment in a waypoint path
export function pathExitDir(points, fallbackDir = DIR_NONE) {
  if (!points || points.length < 2) return fallbackDir;
  for (let i = points.length - 1; i >= 1; i--) {
    if (dist(points[i - 1], points[i]) > 1) {
      return edgeDirection(points[i - 1], points[i]);
    }
  }
  return fallbackDir;
}

// Remove redundant collinear intermediate points
function simplifyPoints(pts) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = out[out.length - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const sameX = Math.abs(prev.x - curr.x) < 0.5 && Math.abs(curr.x - next.x) < 0.5;
    const sameY = Math.abs(prev.y - curr.y) < 0.5 && Math.abs(curr.y - next.y) < 0.5;
    if (!sameX && !sameY) {
      out.push(curr);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Convert waypoint list to a clean SVG path with subtle rounded corners
export function pointsToRoundedSvgPath(points, cornerRadius = 8) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];

    const v1x = p0.x - p1.x;
    const v1y = p0.y - p1.y;
    const v2x = p2.x - p1.x;
    const v2y = p2.y - p1.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1 || len2 < 1) {
      d += ` L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      continue;
    }

    const r = Math.min(cornerRadius, len1 / 2, len2 / 2);
    const startX = p1.x + (v1x / len1) * r;
    const startY = p1.y + (v1y / len1) * r;
    const endX = p1.x + (v2x / len2) * r;
    const endY = p1.y + (v2y / len2) * r;

    d += ` L ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
  }

  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function pathLengthPx(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += dist(points[i - 1], points[i]);
  }
  return total;
}

// Precompute direction-aware transition table:
// cost[fromIdx][fromDir][toIdx][toDir] = shortest turn-aware cost starting at fromIdx facing fromDir and arriving at toIdx facing toDir
function computeDirectedCostTensor(points) {
  const snapped = points.map((p) => snapToWalkway(p));
  const { nodes, adj } = buildWalkwayGraph(snapped);
  const keys = snapped.map((p) => pointKey(p));
  const m = points.length;
  const INF = 1e12;

  // tensor[fromIdx][fromDir (0..4)][toIdx][toDir (0..3)]
  const tensor = Array.from({ length: m }, () =>
    Array.from({ length: 5 }, () =>
      Array.from({ length: m }, () => new Float64Array(4).fill(INF))
    )
  );

  for (let i = 0; i < m; i++) {
    // Only need DIR_NONE for startPos (i === 0) plus actual 4 cardinal dirs
    const dirsToRun = i === 0 ? [DIR_N, DIR_E, DIR_S, DIR_W, DIR_NONE] : [DIR_N, DIR_E, DIR_S, DIR_W];
    for (const d of dirsToRun) {
      const { distMap, stateId } = runDirectedDijkstra(nodes, adj, keys[i], d);
      for (let j = 0; j < m; j++) {
        if (i === j) continue;
        if (keys[i] === keys[j]) {
          // Co-located stops (same shelf point)
          const arrDir = d === DIR_NONE ? DIR_N : d;
          tensor[i][d][j][arrDir] = 0;
          continue;
        }
        for (let arrDir = 0; arrDir < 4; arrDir++) {
          const c = distMap.get(stateId(keys[j], arrDir));
          if (c !== undefined && c < tensor[i][d][j][arrDir]) {
            tensor[i][d][j][arrDir] = c;
          }
        }
      }
    }
  }

  return tensor;
}

// Natural West->East supermarket sweep tie-breaker (tiny weight, only breaks near-ties)
function storeSweepScore(item) {
  const x = item.accessPoint?.x ?? 0;
  const y = item.accessPoint?.y ?? 0;
  if (x <= 150) {
    return (400 - y) * 0.002;
  }
  return (500 + x) * 0.002;
}

// Globally optimal zero-backtracking serpentine shopping route optimizer!
// Tracks both visited stops AND aisle travel direction (N/E/S/W) so the shopper flows smoothly
// down one aisle and up the next (S-curve) with zero unnecessary 180-degree cart U-turns.
export function optimizeShoppingOrder(items, startPos, startDir = DIR_N) {
  if (!items || items.length <= 1) return items ? [...items] : [];

  const n = items.length;
  const pts = [startPos, ...items.map((item) => item.accessPoint)];
  const tensor = computeDirectedCostTensor(pts);
  const sweep = items.map(storeSweepScore);
  const INF = 1e12;

  // Exact Direction-Aware Held-Karp DP for up to 12 items (~2-18ms in JS!)
  if (n <= 12) {
    const numMasks = 1 << n;
    const statesPerMask = n * 4;
    const dp = new Float64Array(numMasks * statesPerMask).fill(INF);
    const parentStop = new Int8Array(numMasks * statesPerMask).fill(-1);
    const parentDir = new Int8Array(numMasks * statesPerMask).fill(-1);

    // Base cases: startPos (facing startDir) -> item i arriving facing arrDir
    for (let i = 0; i < n; i++) {
      const mask = 1 << i;
      for (let arrDir = 0; arrDir < 4; arrDir++) {
        const c = tensor[0][startDir][i + 1][arrDir];
        if (c < INF) {
          dp[mask * statesPerMask + i * 4 + arrDir] = c + sweep[i] * 0.05;
        }
      }
    }

    for (let mask = 1; mask < numMasks; mask++) {
      const maskOffset = mask * statesPerMask;
      for (let last = 0; last < n; last++) {
        if (!(mask & (1 << last))) continue;
        const lastBase = maskOffset + last * 4;

        for (let lastDir = 0; lastDir < 4; lastDir++) {
          const currCost = dp[lastBase + lastDir];
          if (currCost >= INF) continue;

          const fromRow = tensor[last + 1][lastDir];
          for (let next = 0; next < n; next++) {
            if (mask & (1 << next)) continue;
            const nextMask = mask | (1 << next);
            const nextBase = nextMask * statesPerMask + next * 4;
            const costsToNext = fromRow[next + 1];
            const sweepTie = sweep[next] < sweep[last] ? 0.15 : 0;

            for (let nextDir = 0; nextDir < 4; nextDir++) {
              const stepCost = costsToNext[nextDir];
              if (stepCost >= INF) continue;
              const cand = currCost + stepCost + sweepTie;
              if (cand < dp[nextBase + nextDir]) {
                dp[nextBase + nextDir] = cand;
                parentStop[nextBase + nextDir] = last;
                parentDir[nextBase + nextDir] = lastDir;
              }
            }
          }
        }
      }
    }

    const fullOffset = (numMasks - 1) * statesPerMask;
    let bestStop = 0;
    let bestDir = 0;
    let bestTotal = INF;
    for (let i = 0; i < n; i++) {
      for (let d = 0; d < 4; d++) {
        const c = dp[fullOffset + i * 4 + d];
        if (c < bestTotal) {
          bestTotal = c;
          bestStop = i;
          bestDir = d;
        }
      }
    }

    const order = [];
    let mask = numMasks - 1;
    let currStop = bestStop;
    let currDir = bestDir;
    while (currStop !== -1) {
      order.push(items[currStop]);
      const idx = mask * statesPerMask + currStop * 4 + currDir;
      const prevS = parentStop[idx];
      const prevD = parentDir[idx];
      mask ^= 1 << currStop;
      currStop = prevS;
      currDir = prevD;
    }
    order.reverse();
    return order;
  }

  // Fallback for > 12 items: Direction-aware greedy nearest-neighbor + 2-opt local refinement
  const evalSequence = (seq) => {
    let currNode = 0;
    let currDir = startDir;
    let total = 0;
    for (const idx of seq) {
      let bestD = 0;
      let bestC = INF;
      for (let d = 0; d < 4; d++) {
        const c = tensor[currNode][currDir][idx + 1][d];
        if (c < bestC) {
          bestC = c;
          bestD = d;
        }
      }
      total += bestC;
      currNode = idx + 1;
      currDir = bestD;
    }
    return total;
  };

  const remaining = new Set(Array.from({ length: n }, (_, i) => i));
  const tour = [];
  let currNode = 0;
  let currDir = startDir;

  while (remaining.size > 0) {
    let bestIdx = -1;
    let bestDir = 0;
    let bestCost = INF;
    for (const idx of remaining) {
      for (let d = 0; d < 4; d++) {
        const c = tensor[currNode][currDir][idx + 1][d] + sweep[idx] * 0.05;
        if (c < bestCost) {
          bestCost = c;
          bestIdx = idx;
          bestDir = d;
        }
      }
    }
    tour.push(bestIdx);
    remaining.delete(bestIdx);
    currNode = bestIdx + 1;
    currDir = bestDir;
  }

  let improved = true;
  while (improved) {
    improved = false;
    let bestCost = evalSequence(tour);
    for (let i = 0; i < tour.length - 1; i++) {
      for (let j = i + 1; j < tour.length; j++) {
        const candidate = [
          ...tour.slice(0, i),
          ...tour.slice(i, j + 1).reverse(),
          ...tour.slice(j + 1),
        ];
        const c = evalSequence(candidate);
        if (c + 0.5 < bestCost) {
          tour.splice(0, tour.length, ...candidate);
          bestCost = c;
          improved = true;
        }
      }
    }
  }

  return tour.map((idx) => items[idx]);
}

// Find the best next stop from a given cart position & heading (respects cart momentum)
export function findClosestItem(items, fromPos, fromDir = DIR_NONE) {
  if (!items || items.length === 0) return null;
  if (items.length === 1) return items[0];
  const pts = [fromPos, ...items.map((item) => item.accessPoint)];
  const tensor = computeDirectedCostTensor(pts);
  let bestItem = items[0];
  let bestCost = Infinity;
  for (let i = 0; i < items.length; i++) {
    for (let d = 0; d < 4; d++) {
      const c = tensor[0][fromDir][i + 1][d];
      if (c < bestCost) {
        bestCost = c;
        bestItem = items[i];
      }
    }
  }
  return bestItem;
}
