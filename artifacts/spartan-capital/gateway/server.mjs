// Multi-domain front door for the Spartan Capital deployment.
//
// One deployment, multiple custom domains. The platform routes / (except
// /api and the other artifacts' registered paths) to this server in
// production; we pick which built frontend to serve based on the Host
// header:
//   - Ethereal domain     -> artifacts/ethereal-ai/dist/root-public
//   - investments/apex domains -> artifacts/investors/dist/root-public
//   - everything else     -> artifacts/spartan-capital/dist/public (VTNAM)
//
// Defense-in-depth: if the platform ever forwards /ethereal-ai/* or
// /investors/* here, we serve those from the sites' normal path-prefixed
// builds (dist/public, built with BASE_PATH=/ethereal-ai/ etc.) so their
// asset URLs still resolve.
//
// No dependencies: plain node http static server with SPA fallback for
// document navigations only.

import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isBlockedHost, siteForHost } from './routing.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, '..', '..', '..');

const SITES = {
  spartan: path.join(workspaceRoot, 'artifacts/spartan-capital/dist/public'),
  ethereal: path.join(workspaceRoot, 'artifacts/ethereal-ai/dist/root-public'),
  investors: path.join(workspaceRoot, 'artifacts/investors/dist/root-public'),
  // Path-prefixed builds (BASE_PATH=/ethereal-ai/, /investors/):
  etherealPrefixed: path.join(workspaceRoot, 'artifacts/ethereal-ai/dist/public'),
  investorsPrefixed: path.join(workspaceRoot, 'artifacts/investors/dist/public'),
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm',
  '.map': 'application/json',
};

async function sendFile(res, filePath, method) {
  const data = await fs.readFile(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const isHashedAsset = /\/assets\//.test(filePath) || /-[A-Za-z0-9_]{8,}\./.test(path.basename(filePath));
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': data.length,
    'Cache-Control': ext === '.html' ? 'no-cache' : isHashedAsset ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
  });
  res.end(method === 'HEAD' ? undefined : data);
}

function isNavigationRequest(req, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  // A request with a file extension is an asset request, not a navigation.
  if (path.extname(pathname)) return false;
  const accept = req.headers.accept || '';
  return accept === '' || accept.includes('text/html') || accept.includes('*/*');
}

async function serveFrom(rootDir, urlPath, req, res) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  const safe = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(rootDir, safe);
  if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const st = await fs.stat(filePath);
    if (st.isDirectory()) filePath = path.join(filePath, 'index.html');
    await sendFile(res, filePath, req.method);
  } catch {
    if (!isNavigationRequest(req, decoded)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    try {
      await sendFile(res, path.join(rootDir, 'index.html'), req.method);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
    }
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (isBlockedHost(req.headers.host)) {
      res.writeHead(410, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      }).end(req.method === 'HEAD' ? undefined : 'Site unavailable.');
      return;
    }
    const url = req.url || '/';
    if (url === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
      return;
    }
    // Defense-in-depth: path-prefixed access served from the normal
    // BASE_PATH-prefixed builds, so their /ethereal-ai/assets/... URLs
    // round-trip correctly. (Normally the platform routes these paths to
    // the artifacts' own static services.)
    if (url === '/ethereal-ai' || url.startsWith('/ethereal-ai/')) {
      await serveFrom(SITES.etherealPrefixed, url.replace(/^\/ethereal-ai\/?/, '/'), req, res);
      return;
    }
    if (url === '/investors' || url.startsWith('/investors/')) {
      await serveFrom(SITES.investorsPrefixed, url.replace(/^\/investors\/?/, '/'), req, res);
      return;
    }
    const site = siteForHost(req.headers.host);
    await serveFrom(SITES[site], url, req, res);
  } catch (err) {
    console.error('gateway error:', err);
    if (!res.headersSent) res.writeHead(500);
    res.end('Internal error');
  }
});

const port = Number(process.env.PORT || 25226);
server.listen(port, '0.0.0.0', () => {
  console.log(`[gateway] multi-domain front door listening on ${port}`);
});
