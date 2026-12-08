#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const SITE_URL = 'https://semestercalc.com';

const INNER_PAGES = [
  '/easy-grader/',
  '/final-exam-calculator/',
  '/semester-grade-calculator/',
  '/weighted-grade-calculator/',
  '/final-grade-calculator/',
];

const TARGET_PHRASES = [
  'easy grader',
  'final exam calculator',
  'semester grade calculator',
  'weighted grade calculator',
  'final grade calculator',
];

const SITEMAP_PATHS = [
  '/',
  '/easy-grader/',
  '/final-exam-calculator/',
  '/semester-grade-calculator/',
  '/weighted-grade-calculator/',
  '/final-grade-calculator/',
  '/about/',
  '/privacy/',
  '/terms/',
];

let failures = 0;

function pass(label, detail = '') {
  console.log(`  PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function fail(label, detail = '') {
  failures += 1;
  console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
}

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    );
}

function normalize(value) {
  return decodeEntities(value).replace(/\s+/g, ' ').trim();
}

function stripTags(value) {
  return normalize(value.replace(/<[^>]*>/g, ' '));
}

function visibleText(html) {
  return stripTags(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' '),
  );
}

function getAttribute(tag, name) {
  const pattern = new RegExp(
    `\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*=\\s*("([^"]*)"|'([^']*)')`,
    'i',
  );
  const match = tag.match(pattern);
  if (!match) return null;
  return decodeEntities(match[2] ?? match[3] ?? '');
}

function allTags(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'gi'))].map(
    (match) => match[0],
  );
}

function getMeta(html, attribute, value) {
  for (const tag of allTags(html, 'meta')) {
    if (getAttribute(tag, attribute) === value) {
      return getAttribute(tag, 'content');
    }
  }
  return null;
}

function getCanonicals(html) {
  return allTags(html, 'link').filter((tag) => {
    const rel = getAttribute(tag, 'rel');
    return rel?.split(/\s+/).includes('canonical');
  });
}

function getTitle(html) {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return match ? normalize(match[1]) : '';
}

function getH1s(html) {
  return [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) =>
    normalize(match[1]),
  );
}

function getJsonLd(html) {
  const blocks = [
    ...html.matchAll(
      /<script\b[^>]*type\s*=\s*"application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ];
  const values = [];

  for (const block of blocks) {
    try {
      values.push(JSON.parse(block[1]));
    } catch (error) {
      values.push({ __parseError: String(error) });
    }
  }

  return values;
}

function findByType(value, type) {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findByType(item, type);
      if (found) return found;
    }
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  if (value['@type'] === type) return value;

  for (const nested of Object.values(value)) {
    const found = findByType(nested, type);
    if (found) return found;
  }
  return null;
}

function getVisibleFaqs(html) {
  const opening = html.match(/<([a-z0-9-]+)\b[^>]*\bdata-faq\b[^>]*>/i);
  if (!opening) return null;

  const tagName = opening[1];
  const start = (opening.index ?? 0) + opening[0].length;
  const end = html.indexOf(`</${tagName}>`, start);
  if (end === -1) return null;

  const faqHtml = html.slice(start, end);
  const details = [...faqHtml.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)];
  return details.map((item) => {
    const question = item[1].match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i);
    const answer = item[1].match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
    return {
      question: question ? stripTags(question[1]) : '',
      answer: answer ? stripTags(answer[1]) : '',
    };
  });
}

function getFaqSchema(html) {
  for (const jsonLd of getJsonLd(html)) {
    if (jsonLd && typeof jsonLd === 'object' && jsonLd.__parseError) {
      continue;
    }
    const faq = findByType(jsonLd, 'FAQPage');
    if (faq) {
      const entities = Array.isArray(faq.mainEntity) ? faq.mainEntity : [];
      return entities.map((entity) => ({
        question: normalize(String(entity?.name ?? '')),
        answer: normalize(String(entity?.acceptedAnswer?.text ?? '')),
      }));
    }
  }
  return null;
}

function routeForFile(file) {
  const relativePath = relative(DIST, file).split(sep).join('/');
  if (relativePath === '404.html') return { route: '/404.html', is404: true };
  if (relativePath === 'index.html') return { route: '/', is404: false };
  if (relativePath.endsWith('/index.html')) {
    return {
      route: `/${relativePath.slice(0, -'index.html'.length)}`,
      is404: false,
    };
  }
  return { route: `/${relativePath}`, is404: false };
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function checkPage(file, html) {
  const { route, is404 } = routeForFile(file);
  console.log(`\n${route}`);

  const title = getTitle(html);
  if (title.length > 0 && title.length <= 60) {
    pass('title <= 60 chars', `${title.length}`);
  } else {
    fail('title <= 60 chars', `${title.length} chars: ${title}`);
  }

  const ogTitle = getMeta(html, 'property', 'og:title');
  if (ogTitle === title && title.length > 0) {
    pass('og:title equals title');
  } else {
    fail('og:title equals title', `og="${ogTitle ?? '(missing)'}" title="${title}"`);
  }

  const description = getMeta(html, 'name', 'description');
  const descriptionLength = description ? description.length : 0;
  if (description && descriptionLength >= 140 && descriptionLength <= 160) {
    pass('meta description 140-160 chars', `${descriptionLength}`);
  } else {
    fail(
      'meta description 140-160 chars',
      `${descriptionLength} chars: ${description ?? '(missing)'}`,
    );
  }

  const canonicals = getCanonicals(html);
  if (is404) {
    // The 404 page is noindex and can be served at any missing URL, so it cannot
    // carry a self-referencing canonical. A noindex page with a canonical is a
    // configuration error; this page is the one documented exception.
    if (canonicals.length === 0) {
      pass('canonical skipped for noindex 404');
    } else {
      fail('canonical skipped for noindex 404', '404 must not carry a canonical');
    }
  } else {
    const expected = new URL(route, SITE_URL).href;
    const actual = canonicals[0] ? getAttribute(canonicals[0], 'href') : null;
    if (canonicals.length === 1 && actual === expected) {
      pass('canonical self-references with trailing slash', actual);
    } else {
      fail(
        'canonical self-references with trailing slash',
        `count=${canonicals.length} actual=${actual ?? '(missing)'} expected=${expected}`,
      );
    }
  }

  const h1s = getH1s(html);
  if (h1s.length === 1) {
    pass('exactly one H1', h1s[0]);
  } else {
    fail('exactly one H1', `${h1s.length} found`);
  }

  if (INNER_PAGES.includes(route)) {
    const visibleFaqs = getVisibleFaqs(html);
    const schemaFaqs = getFaqSchema(html);

    if (visibleFaqs && visibleFaqs.length >= 6) {
      pass('visible FAQ count >= 6', `${visibleFaqs.length}`);
    } else {
      fail('visible FAQ count >= 6', `${visibleFaqs?.length ?? 0}`);
    }

    if (!schemaFaqs) {
      fail('FAQPage JSON-LD present');
    } else {
      pass('FAQPage JSON-LD present', `${schemaFaqs.length} entries`);

      if (visibleFaqs && schemaFaqs.length === visibleFaqs.length) {
        let match = true;
        for (let index = 0; index < visibleFaqs.length; index += 1) {
          if (
            visibleFaqs[index].question !== schemaFaqs[index].question ||
            visibleFaqs[index].answer !== schemaFaqs[index].answer
          ) {
            match = false;
            fail(
              `FAQ ${index + 1} matches JSON-LD exactly`,
              'question or answer differs',
            );
            break;
          }
        }
        if (match) {
          pass('visible FAQ and JSON-LD match one-to-one');
        }
      } else {
        fail(
          'visible FAQ and JSON-LD match one-to-one',
          `visible=${visibleFaqs?.length ?? 0} schema=${schemaFaqs.length}`,
        );
      }
    }
  }

  if (route === '/') {
    const jsonLd = getJsonLd(html);
    const hasFaqSchema = jsonLd.some((item) => findByType(item, 'FAQPage'));
    const hasFaqSection = /\bdata-faq\b/i.test(html);

    if (!hasFaqSchema && !hasFaqSection) {
      pass('home has no FAQPage and no FAQ module');
    } else {
      fail(
        'home has no FAQPage and no FAQ module',
        `schema=${hasFaqSchema} section=${hasFaqSection}`,
      );
    }

    const homeTitle = title.toLowerCase();
    const homeH1 = (h1s[0] ?? '').toLowerCase();
    const inTitle = TARGET_PHRASES.filter((phrase) => homeTitle.includes(phrase));
    const inH1 = TARGET_PHRASES.filter((phrase) => homeH1.includes(phrase));

    if (inTitle.length === 0 && inH1.length === 0) {
      pass('home title and H1 exclude all five target phrases');
    } else {
      fail(
        'home title and H1 exclude all five target phrases',
        `title=[${inTitle.join(', ')}] h1=[${inH1.join(', ')}]`,
      );
    }
  }

  if (html.includes('2026') || html.includes('2027')) {
    fail('no 2026 / 2027 in HTML');
  }

  const text = visibleText(html);
  const banned = [];
  if (/\bbest\b/i.test(text)) banned.push('best');
  if (/\bfastest\b/i.test(text)) banned.push('fastest');
  if (text.includes('#1')) banned.push('#1');
  if (banned.length === 0) {
    pass('no best / fastest / #1');
  } else {
    fail('no best / fastest / #1', banned.join(', '));
  }

  return { route, is404, title, h1s, html };
}

function checkInternalLinks(pages) {
  console.log('\n[internal links]');
  const bad = [];
  let checked = 0;

  for (const page of pages) {
    const base = new URL(page.is404 ? '/404.html' : page.route, SITE_URL);
    for (const match of page.html.matchAll(/\bhref\s*=\s*("([^"]*)"|'([^']*)')/gi)) {
      const raw = decodeEntities(match[2] ?? match[3] ?? '').trim();
      if (
        raw === '' ||
        raw.startsWith('#') ||
        raw.startsWith('mailto:') ||
        raw.startsWith('tel:') ||
        raw.startsWith('javascript:') ||
        raw.startsWith('data:')
      ) {
        continue;
      }

      let target;
      try {
        target = new URL(raw, base);
      } catch {
        bad.push(`${page.route} -> ${raw} (invalid URL)`);
        continue;
      }

      if (target.origin !== new URL(SITE_URL).origin) continue;

      const pathname = target.pathname;
      const lastSegment = pathname.split('/').pop() ?? '';
      if (lastSegment.includes('.')) continue;
      checked += 1;

      if (!pathname.endsWith('/')) {
        bad.push(`${page.route} -> ${raw}`);
      }
    }
  }

  if (bad.length === 0) {
    pass('all internal links have trailing slashes', `${checked} checked`);
  } else {
    fail('all internal links have trailing slashes', `${bad.length} bad`);
    for (const item of bad) console.log(`        ${item}`);
  }
}

async function checkSitemap() {
  console.log('\n[sitemap]');
  let xml;
  try {
    xml = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
  } catch {
    fail('sitemap.xml exists');
    return;
  }

  const blocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)].map(
    (match) => match[1],
  );

  if (blocks.length === 9) {
    pass('sitemap has exactly 9 URLs');
  } else {
    fail('sitemap has exactly 9 URLs', `${blocks.length} found`);
  }

  const locs = blocks.map((block) => {
    const match = block.match(/<loc>([\s\S]*?)<\/loc>/i);
    return match ? normalize(match[1]) : '';
  });

  const expected = SITEMAP_PATHS.map((path) => `${SITE_URL}${path}`);
  const sameSet =
    locs.length === expected.length &&
    new Set(locs).size === locs.length &&
    expected.every((url) => locs.includes(url));

  if (sameSet) {
    pass('sitemap URLs match the 9 indexable pages');
  } else {
    fail('sitemap URLs match the 9 indexable pages', locs.join(', '));
  }

  const allTrailing = locs.every((url) => url.endsWith('/'));
  if (allTrailing) {
    pass('all sitemap URLs end with a slash');
  } else {
    fail(
      'all sitemap URLs end with a slash',
      locs.filter((url) => !url.endsWith('/')).join(', '),
    );
  }

  const lastmods = blocks.map((block) => {
    const match = block.match(/<lastmod>([\s\S]*?)<\/lastmod>/i);
    return match ? normalize(match[1]) : '';
  });

  if (lastmods.length === blocks.length && lastmods.every(Boolean)) {
    pass('every sitemap URL has lastmod', [...new Set(lastmods)].join(', '));
  } else {
    fail('every sitemap URL has lastmod');
  }
}

function checkBuildShape(files) {
  console.log('\n[build shape]');
  const htmlFiles = files.filter((file) => file.endsWith('.html'));
  const flatHtml = htmlFiles.filter(
    (file) => relative(DIST, file).split(sep).join('/') !== '404.html' && !file.endsWith(`${sep}index.html`) && relative(DIST, file) !== 'index.html',
  );

  if (htmlFiles.length === 10) {
    pass('exactly 10 HTML pages built', '9 indexable + 404');
  } else {
    fail('exactly 10 HTML pages built', `${htmlFiles.length} found`);
  }

  if (flatHtml.length === 0) {
    pass('no flat .html page files besides 404.html');
  } else {
    fail(
      'no flat .html page files besides 404.html',
      flatHtml.map((file) => relative(DIST, file)).join(', '),
    );
  }

  const htmLikes = files.filter((file) => /\.(htm|php|astro|md)$/i.test(file));
  if (htmLikes.length === 0) {
    pass('no stray page files with other extensions');
  } else {
    fail(
      'no stray page files with other extensions',
      htmLikes.map((file) => relative(DIST, file)).join(', '),
    );
  }

  const routes = htmlFiles.map((file) => routeForFile(file).route);
  if (new Set(routes).size === routes.length) {
    pass('no duplicate routes');
  } else {
    fail('no duplicate routes');
  }
}

async function main() {
  console.log('SemesterCalc SEO verification');
  console.log(`source: ${DIST}`);

  let files;
  try {
    files = await walk(DIST);
  } catch {
    console.error('\nFAIL  dist/ not found. Run npm run build first.');
    process.exitCode = 1;
    return;
  }

  const htmlFiles = files.filter((file) => file.endsWith('.html'));
  const pages = [];

  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8');
    pages.push(checkPage(file, html));
  }

  checkInternalLinks(pages);
  await checkSitemap();
  checkBuildShape(files);

  console.log('\n[summary]');
  if (failures === 0) {
    console.log('RESULT: PASS (0 failures)');
  } else {
    console.log(`RESULT: FAIL (${failures} failure${failures === 1 ? '' : 's'})`);
    process.exitCode = 1;
  }
}

await main();
