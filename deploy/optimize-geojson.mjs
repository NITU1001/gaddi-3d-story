// Build-time GeoJSON optimizer.
//
// Runs on the COPY of the data that Vite writes into dist/, never on the
// files in public/. It makes the map data much smaller to download without
// changing how it looks:
//   - removes unused altitude values (MapLibre draws in 2D and ignores them)
//   - rounds coordinates to 6 decimals (about 10 cm on the ground)
//   - drops points that sit on a straight line (Douglas-Peucker, ~1-3 m)
//   - writes the file without whitespace
// Feature properties are kept exactly as they are.

import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

// Tolerances in degrees (1e-5 deg ~ 1.1 m).
const LINE_TOLERANCE = 1e-5;
const POLYGON_TOLERANCE = 3e-5;
const DECIMALS = 6;
const FACTOR = 10 ** DECIMALS;

const round = (value) => Math.round(value * FACTOR) / FACTOR;

function perpendicularDistanceSq(point, start, end) {
  let x = start[0];
  let y = start[1];
  let dx = end[0] - x;
  let dy = end[1] - y;

  if (dx !== 0 || dy !== 0) {
    const t = ((point[0] - x) * dx + (point[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = end[0];
      y = end[1];
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }

  dx = point[0] - x;
  dy = point[1] - y;
  return dx * dx + dy * dy;
}

// Iterative Douglas-Peucker (no recursion, safe for 100k+ point lines).
function simplify(points, tolerance) {
  if (points.length <= 2) return points;

  const sqTolerance = tolerance * tolerance;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let maxDistance = 0;
    let index = -1;

    for (let i = first + 1; i < last; i += 1) {
      const distance = perpendicularDistanceSq(points[i], points[first], points[last]);
      if (distance > maxDistance) {
        maxDistance = distance;
        index = i;
      }
    }

    if (index !== -1 && maxDistance > sqTolerance) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }

  return points.filter((_, i) => keep[i]);
}

function cleanPositions(positions) {
  const out = [];
  for (const position of positions) {
    const next = [round(position[0]), round(position[1])];
    const previous = out[out.length - 1];
    if (!previous || previous[0] !== next[0] || previous[1] !== next[1]) {
      out.push(next);
    }
  }
  return out;
}

function line(positions) {
  const cleaned = cleanPositions(positions);
  const simplified = simplify(cleaned, LINE_TOLERANCE);
  return simplified.length >= 2 ? simplified : cleaned;
}

function ring(positions) {
  const cleaned = cleanPositions(positions);
  const simplified = simplify(cleaned, POLYGON_TOLERANCE);
  // A valid ring needs at least 4 positions (closed triangle).
  return simplified.length >= 4 ? simplified : cleaned;
}

function geometry(geom) {
  if (!geom) return geom;
  const c = geom.coordinates;

  switch (geom.type) {
    case 'Point':
      return { ...geom, coordinates: [round(c[0]), round(c[1])] };
    case 'MultiPoint':
      return { ...geom, coordinates: c.map((p) => [round(p[0]), round(p[1])]) };
    case 'LineString':
      return { ...geom, coordinates: line(c) };
    case 'MultiLineString':
      return { ...geom, coordinates: c.map(line) };
    case 'Polygon':
      return { ...geom, coordinates: c.map(ring) };
    case 'MultiPolygon':
      return { ...geom, coordinates: c.map((polygon) => polygon.map(ring)) };
    case 'GeometryCollection':
      return { ...geom, geometries: geom.geometries.map(geometry) };
    default:
      return geom;
  }
}

function optimize(data) {
  if (data.type === 'FeatureCollection') {
    return {
      ...data,
      features: data.features.map((feature) => ({
        ...feature,
        geometry: geometry(feature.geometry)
      }))
    };
  }
  if (data.type === 'Feature') {
    return { ...data, geometry: geometry(data.geometry) };
  }
  return geometry(data);
}

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.geojson')) yield path;
  }
}

export async function optimizeGeoJSON(dir, log = console.log) {
  let before = 0;
  let after = 0;

  for await (const file of walk(dir)) {
    const original = await readFile(file, 'utf8');
    let output;
    try {
      output = JSON.stringify(optimize(JSON.parse(original)));
    } catch (error) {
      log(`  skipped ${file}: ${error.message}`);
      continue;
    }
    // Never make a file bigger.
    if (output.length < original.length) {
      await writeFile(file, output);
    } else {
      output = original;
    }
    before += Buffer.byteLength(original);
    after += Buffer.byteLength(output);
  }

  log(
    `GeoJSON optimized: ${(before / 1048576).toFixed(1)} MB -> ` +
    `${(after / 1048576).toFixed(1)} MB`
  );
}

// Allow running directly: node deploy/optimize-geojson.mjs dist/data
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const target = process.argv[2] || 'dist/data';
  await stat(target);
  await optimizeGeoJSON(target);
}
