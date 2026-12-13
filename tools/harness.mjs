// Shared plumbing for the screenshot and playtest tools: a static server
// for game/ on an ephemeral port, and a Playwright Chromium launch that
// resolves the playwright package from wherever it is installed.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
export const gameRoot = join(repoRoot, 'game');
export const shotsDir = join(repoRoot, 'screenshots');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

export async function serveGame() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    const path = join(gameRoot, rel === '/' || rel === '.' ? 'index.html' : rel);
    try {
      const body = await readFile(path);
      res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

export async function launchChromium() {
  let chromium = null;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    const require = createRequire(join(homedir(), '.dev-browser', 'package.json'));
    ({ chromium } = require('playwright'));
  }
  try {
    return await chromium.launch();
  } catch {
    // The installed browser build may be newer than the library expects;
    // point Playwright at the newest headless shell on disk instead.
    const { readdirSync, existsSync } = await import('node:fs');
    const cache = join(homedir(), '.cache', 'ms-playwright');
    const builds = readdirSync(cache)
      .filter((name) => name.startsWith('chromium_headless_shell-'))
      .sort()
      .reverse();
    for (const build of builds) {
      const exe = join(cache, build, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (existsSync(exe)) return chromium.launch({ executablePath: exe });
    }
    throw new Error('no Playwright Chromium build found');
  }
}
