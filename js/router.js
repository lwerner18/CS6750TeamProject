// Orthogonal store walkway pathfinding (Dijkstra shortest path)
import { WALKWAY_SEGMENTS } from './data.js';

const EPS = 0.01;

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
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

// Check if point p lies on orthogonal segment seg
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

// Build graph connecting all segment endpoints, intersections, and custom waypoints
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
    adj.get(k1).push({ to: k2, weight: w });
    adj.get(k2).push({ to: k1, weight: w });
  }

  // Collect all base endpoints and orthogonal intersections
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

  // For each corridor segment, sort all nodes on it and chain consecutive nodes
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

// Compute shortest walkway path between cart position and target access point (+ optional final pin)
export function findRoute(startPos, targetAccess, finalPin = null) {
  const startSnap = snapToWalkway(startPos);
  const endSnap = snapToWalkway(targetAccess);

  const { nodes, adj } = buildWalkwayGraph([startSnap, endSnap]);
  const startKey = pointKey(startSnap);
  const endKey = pointKey(endSnap);

  const distances = new Map();
  const prev = new Map();
  const visited = new Set();

  for (const key of nodes.keys()) {
    distances.set(key, Infinity);
  }
  distances.set(startKey, 0);

  while (visited.size < nodes.size) {
    let curr = null;
    let best = Infinity;
    for (const [k, d] of distances.entries()) {
      if (!visited.has(k) && d < best) {
        best = d;
        curr = k;
      }
    }
    if (!curr || curr === endKey) break;
    visited.add(curr);

    for (const edge of adj.get(curr) || []) {
      const alt = distances.get(curr) + edge.weight;
      if (alt < distances.get(edge.to)) {
        distances.set(edge.to, alt);
        prev.set(edge.to, curr);
      }
    }
  }

  // Reconstruct waypoint array
  const rawPoints = [];
  let trace = endKey;
  while (trace) {
    const n = nodes.get(trace);
    if (n) rawPoints.unshift({ x: n.x, y: n.y });
    if (trace === startKey) break;
    trace = prev.get(trace);
  }

  if (rawPoints.length === 0) {
    rawPoints.push({ x: startSnap.x, y: startSnap.y }, { x: endSnap.x, y: endSnap.y });
  }

  if (finalPin && dist(rawPoints[rawPoints.length - 1], finalPin) > 2) {
    rawPoints.push({ x: finalPin.x, y: finalPin.y });
  }

  return simplifyPoints(rawPoints);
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

// Compute exact shortest walkway distances between an array of points in one graph build
function computeDistanceMatrix(points) {
  const snapped = points.map((p) => snapToWalkway(p));
  const { nodes, adj } = buildWalkwayGraph(snapped);
  const keys = snapped.map((p) => pointKey(p));
  const n = points.length;
  const matrix = Array.from({ length: n }, () => new Float64Array(n));

  for (let i = 0; i < n; i++) {
    const startKey = keys[i];
    const distances = new Map();
    const visited = new Set();
    for (const key of nodes.keys()) {
      distances.set(key, Infinity);
    }
    distances.set(startKey, 0);

    while (visited.size < nodes.size) {
      let curr = null;
      let best = Infinity;
      for (const [k, d] of distances.entries()) {
        if (!visited.has(k) && d < best) {
          best = d;
          curr = k;
        }
      }
      if (!curr) break;
      visited.add(curr);
      const base = distances.get(curr);
      for (const edge of adj.get(curr) || []) {
        const alt = base + edge.weight;
        if (alt < distances.get(edge.to)) {
          distances.set(edge.to, alt);
        }
      }
    }

    for (let j = 0; j < n; j++) {
      matrix[i][j] = distances.get(keys[j]) ?? Infinity;
    }
  }

  return matrix;
}

// Natural store-flow tie-breaker score (clockwise sweep: Produce South->North, then West->East)
function storeFlowRank(item) {
  const x = item.accessPoint?.x ?? 0;
  const y = item.accessPoint?.y ?? 0;
  // Items on the west Produce boulevard flow bottom-to-top (smaller rank near entrance)
  if (x <= 150) {
    return (400 - y) * 0.001;
  }
  // Rest of store flows West->East cleanly
  return (500 + x) * 0.001;
}

// Order grocery items into the shortest logical no-backtracking path through the store
// Uses exact Held-Karp open-TSP DP for <= 13 items, and Nearest-Neighbor + 2-opt for larger lists
export function optimizeShoppingOrder(items, startPos) {
  if (!items || items.length <= 1) return items ? [...items] : [];

  const n = items.length;
  const pts = [startPos, ...items.map((item) => item.accessPoint)];
  const mat = computeDistanceMatrix(pts);

  // Subtle clockwise tie-break so equal-length paths sweep cleanly West->East
  const flowRanks = items.map(storeFlowRank);

  if (n <= 13) {
    const size = 1 << n;
    const INF = 1e15;
    const dp = Array.from({ length: size }, () => new Float64Array(n).fill(INF));
    const parent = Array.from({ length: size }, () => new Int8Array(n).fill(-1));

    for (let i = 0; i < n; i++) {
      dp[1 << i][i] = mat[0][i + 1] + flowRanks[i] * 0.01;
    }

    for (let mask = 1; mask < size; mask++) {
      for (let last = 0; last < n; last++) {
        if (!(mask & (1 << last))) continue;
        const currCost = dp[mask][last];
        if (currCost >= INF) continue;

        for (let next = 0; next < n; next++) {
          if (mask & (1 << next)) continue;
          const nextMask = mask | (1 << next);
          // Slight tie-break favoring progressive store flow
          const tieBreak = flowRanks[next] < flowRanks[last] ? 0.05 : 0;
          const nextCost = currCost + mat[last + 1][next + 1] + tieBreak;
          if (nextCost < dp[nextMask][next]) {
            dp[nextMask][next] = nextCost;
            parent[nextMask][next] = last;
          }
        }
      }
    }

    const fullMask = size - 1;
    let bestLast = 0;
    let bestCost = INF;
    for (let i = 0; i < n; i++) {
      if (dp[fullMask][i] < bestCost) {
        bestCost = dp[fullMask][i];
        bestLast = i;
      }
    }

    const order = [];
    let mask = fullMask;
    let curr = bestLast;
    while (curr !== -1) {
      order.push(items[curr]);
      const prev = parent[mask][curr];
      mask ^= 1 << curr;
      curr = prev;
    }
    order.reverse();
    return order;
  }

  // Fallback for > 13 items: Nearest Neighbor + 2-opt refinement
  const remaining = new Set(Array.from({ length: n }, (_, i) => i));
  const tour = [];
  let prevIdx = 0; // 0 = startPos in distance matrix

  while (remaining.size > 0) {
    let bestIdx = -1;
    let bestD = Infinity;
    for (const idx of remaining) {
      const d = mat[prevIdx][idx + 1] + flowRanks[idx] * 0.01;
      if (d < bestD) {
        bestD = d;
        bestIdx = idx;
      }
    }
    tour.push(bestIdx);
    remaining.delete(bestIdx);
    prevIdx = bestIdx + 1;
  }

  const tourCost = (arr) => {
    let total = mat[0][arr[0] + 1];
    for (let i = 0; i < arr.length - 1; i++) {
      total += mat[arr[i] + 1][arr[i + 1] + 1];
    }
    return total;
  };

  let improved = true;
  while (improved) {
    improved = false;
    let bestCost = tourCost(tour);
    for (let i = 0; i < tour.length - 1; i++) {
      for (let j = i + 1; j < tour.length; j++) {
        const candidate = [
          ...tour.slice(0, i),
          ...tour.slice(i, j + 1).reverse(),
          ...tour.slice(j + 1),
        ];
        const c = tourCost(candidate);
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

// Find the closest candidate item along store walkways from a given cart position
export function findClosestItem(items, fromPos) {
  if (!items || items.length === 0) return null;
  if (items.length === 1) return items[0];
  const pts = [fromPos, ...items.map((item) => item.accessPoint)];
  const mat = computeDistanceMatrix(pts);
  let bestItem = items[0];
  let bestDist = Infinity;
  for (let i = 0; i < items.length; i++) {
    const d = mat[0][i + 1];
    if (d < bestDist) {
      bestDist = d;
      bestItem = items[i];
    }
  }
  return bestItem;
}
