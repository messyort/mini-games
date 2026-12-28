import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);

function readOption(name, fallback) {
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  return args[index + 1] ?? fallback;
}

const host = readOption('--host', process.env.HOST ?? '127.0.0.1');
const port = Number(readOption('--port', process.env.PORT ?? '4173'));

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Invalid port. Use a number between 1 and 65535.');
  process.exit(1);
}

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
]);

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    send(res, 400, 'Bad Request');
    return;
  }

  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.resolve(root, relativePath);
  const relativeToRoot = path.relative(root, filePath);

  if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
    send(res, 403, 'Forbidden');
    return;
  }

  try {
    const file = await readFile(filePath);
    const contentType = contentTypes.get(path.extname(filePath).toLowerCase()) ?? 'application/octet-stream';
    send(res, 200, req.method === 'HEAD' ? undefined : file, { 'Content-Type': contentType });
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'EISDIR') {
      send(res, 404, 'Not Found');
      return;
    }
    console.error(error);
    send(res, 500, 'Internal Server Error');
  }
});

server.listen(port, host, () => {
  console.log(`MINI GAME preview: http://${host === '0.0.0.0' ? 'localhost' : host}:${port}/`);
  if (host === '0.0.0.0') {
    console.log('Listening on all network interfaces. Use your computer\'s LAN address from a phone on the same network.');
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
