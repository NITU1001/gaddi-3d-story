import { defineConfig } from 'vite';
import { writeFile, readdir } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

import { MAP_ASSETS } from './src/atlas/map-assets.js';
import { optimizeGeoJSON } from './deploy/optimize-geojson.mjs';

// ------------------------------------------------------------------
// Deployment build settings.
//
// Everything here happens at BUILD time on the generated dist/ copy.
// No file in src/ or public/ is modified, and `npm run dev` is
// unaffected apart from the base path staying '/'.
// ------------------------------------------------------------------

// Netlify (and local) serve the site from the domain root. GitHub Pages
// serves a project site from /<repo-name>/.
const repoName = (process.env.GITHUB_REPOSITORY || '').split('/')[1];
const BASE =
  process.env.GITHUB_ACTIONS && !process.env.NETLIFY && repoName
    ? `/${repoName}/`
    : '/';

// Hosts the map pulls tiles and fonts from. Opening these connections
// early saves a DNS + TLS round-trip on the very first tiles.
const TILE_HOSTS = [
  'https://server.arcgisonline.com',
  'https://s3.amazonaws.com',
  'https://fonts.openmaptiles.org'
];

// Every GeoJSON file the atlas loads, read from the project's own asset
// list so it stays correct when the data paths change.
function collectGeoJSON(value, out = new Set()) {
  if (typeof value === 'string') {
    if (value.endsWith('.geojson')) out.add(value);
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((v) => collectGeoJSON(v, out));
  }
  return out;
}
const GEOJSON_FILES = [...collectGeoJSON(MAP_ASSETS)];

const withBase = (path) => BASE + path.replace(/^\//, '');

// 1. When hosted in a sub-folder, point '/data/...' paths in the source
//    at that sub-folder (build output only).
function subfolderDataPaths() {
  return {
    name: 'subfolder-data-paths',
    apply: 'build',
    transform(code, id) {
      if (BASE === '/') return null;
      const file = id.replace(/\\/g, '/');
      if (!file.includes('/src/') || !/\.(js|css)$/.test(file)) return null;
      return {
        code: code.replace(/(['"`(])\/data\//g, `$1${BASE}data/`),
        map: null
      };
    }
  };
}

// 2. Resource hints in index.html: preconnect to tile servers and start
//    downloading all map data in parallel as soon as the page opens
//    (the app itself requests the files one after another).
function resourceHints() {
  return {
    name: 'resource-hints',
    apply: 'build',
    transformIndexHtml() {
      return [
        ...TILE_HOSTS.map((href) => ({
          tag: 'link',
          attrs: { rel: 'preconnect', href, crossorigin: '' },
          injectTo: 'head-prepend'
        })),
        ...GEOJSON_FILES.map((path) => ({
          tag: 'link',
          attrs: {
            rel: 'preload',
            href: withBase(path),
            as: 'fetch',
            crossorigin: 'anonymous'
          },
          injectTo: 'head'
        }))
      ];
    }
  };
}

// 3. Shrink the GeoJSON copies in dist/ and write Netlify headers
//    (correct content type so files are compressed, plus caching).
function optimizeOutput() {
  let outDir = 'dist';
  return {
    name: 'optimize-output',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      await optimizeGeoJSON(join(outDir, 'data'), (msg) => console.log(`  ${msg}`));

      const geojson = [];
      async function walk(dir) {
        for (const entry of await readdir(dir, { withFileTypes: true })) {
          const path = join(dir, entry.name);
          if (entry.isDirectory()) await walk(path);
          else if (entry.name.endsWith('.geojson')) geojson.push(path);
        }
      }
      await walk(join(outDir, 'data'));

      const headers = [
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '',
        '/data/*',
        '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
        '',
        ...geojson.flatMap((file) => [
          '/' + relative(outDir, file).split('\\').join('/').replace(/ /g, '%20'),
          '  Content-Type: application/json; charset=utf-8',
          ''
        ])
      ];
      await writeFile(join(outDir, '_headers'), headers.join('\n'));
    }
  };
}

export default defineConfig({
  base: BASE,
  plugins: [subfolderDataPaths(), resourceHints(), optimizeOutput()],
  build: {
    chunkSizeWarningLimit: 1500
  }
});
