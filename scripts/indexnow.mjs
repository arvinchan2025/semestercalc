#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUBLIC_DIR = join(ROOT, 'public');
const SITEMAP = join(ROOT, 'dist', 'sitemap.xml');
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const dryRun = process.argv.includes('--dry-run');

async function findKey() {
  const entries = await readdir(PUBLIC_DIR);
  const candidates = [];

  for (const entry of entries) {
    if (!entry.endsWith('.txt')) continue;
    const key = (await readFile(join(PUBLIC_DIR, entry), 'utf8')).trim();
    if (entry === `${key}.txt` && /^[A-Za-z0-9-]{8,128}$/.test(key)) {
      candidates.push({ key, fileName: entry });
    }
  }

  if (candidates.length !== 1) {
    throw new Error(
      `Expected exactly one IndexNow key file named <key>.txt in public/, found ${candidates.length}.`,
    );
  }

  return candidates[0];
}

async function readUrls() {
  let xml;
  try {
    xml = await readFile(SITEMAP, 'utf8');
  } catch {
    throw new Error('dist/sitemap.xml not found. Run npm run build first.');
  }

  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
    match[1].trim(),
  );

  if (urls.length !== 9) {
    throw new Error(`Expected 9 URLs in the sitemap, found ${urls.length}.`);
  }

  const origin = new URL(urls[0]).origin;
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.origin !== origin || parsed.protocol !== 'https:') {
      throw new Error(`Sitemap URL is not on the same HTTPS origin: ${url}`);
    }
    if (!parsed.pathname.endsWith('/')) {
      throw new Error(`Sitemap URL is missing a trailing slash: ${url}`);
    }
  }

  return { urls, origin };
}

async function checkLive(url) {
  let response = await fetch(url, { method: 'HEAD', redirect: 'manual' });
  if (response.status === 405 || response.status === 501) {
    response = await fetch(url, { method: 'GET', redirect: 'manual' });
  }
  return response;
}

async function main() {
  const { key, fileName } = await findKey();
  const { urls, origin } = await readUrls();
  const keyLocation = `${origin}/${fileName}`;

  const payload = {
    host: new URL(origin).host,
    key,
    keyLocation,
    urlList: urls,
  };

  if (dryRun) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const keyResponse = await fetch(keyLocation, { redirect: 'manual' });
  if (keyResponse.status !== 200) {
    throw new Error(`Key file ${keyLocation} returned ${keyResponse.status}.`);
  }
  const keyText = (await keyResponse.text()).trim();
  if (keyText !== key) {
    throw new Error(`Key file ${keyLocation} does not contain the expected key.`);
  }

  for (const url of urls) {
    const response = await checkLive(url);
    if (response.status !== 200) {
      throw new Error(`Refusing to submit: ${url} returned ${response.status}.`);
    }
  }

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const body = await response.text();
  console.log(`IndexNow POST ${response.status} ${response.statusText}`);
  if (body) console.log(body);

  if (!response.ok) {
    throw new Error('IndexNow submission failed.');
  }

  console.log(`Submitted ${urls.length} URLs from ${origin}.`);
}

await main();
