#!/usr/bin/env node
import { chromium } from 'playwright-core';

const BASE = (process.env.BASE_URL ?? 'http://127.0.0.1:8787').replace(/\/$/, '');
let failures = 0;

function pass(label, detail = '') {
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function fail(label, detail = '') {
  failures += 1;
  console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
}

function check(label, condition, detail = '') {
  if (condition) pass(label, detail);
  else fail(label, detail);
}

async function get(path, options) {
  return fetch(`${BASE}${path}`, options);
}

async function httpChecks() {
  console.log('\n[HTTP checks]');

  const home = await get('/');
  const homeBody = await home.text();
  check('1a / returns 200', home.status === 200, `${home.status}`);
  check('1b / is a hub with tool links', homeBody.includes('id="tools"'));
  check(
    '1c / has no FAQPage and no FAQ module',
    !homeBody.includes('"@type":"FAQPage"') && !homeBody.includes('data-faq'),
  );
  check('1d / has no formula table', !homeBody.includes('<table'));

  const easy = await get('/easy-grader/');
  const easyBody = await easy.text();
  check('2a /easy-grader/ returns 200', easy.status === 200, `${easy.status}`);
  check(
    '2b /easy-grader/ contains the calculator',
    easyBody.includes('id="total-questions"') && easyBody.includes('id="wrong-answers"'),
  );

  const redirect = await get('/easy-grader', { redirect: 'manual' });
  const location = redirect.headers.get('location') ?? '';
  const redirected = await get('/easy-grader/');
  const secondStatus = redirected.status;
  const redirectHops = redirect.status >= 300 && redirect.status < 400 ? 1 : 0;
  check(
    '4 /easy-grader -> /easy-grader/ is one 301 hop',
    redirect.status === 301 &&
      new URL(location, BASE).pathname === '/easy-grader/' &&
      redirectHops === 1 &&
      secondStatus === 200,
    `${redirect.status} -> ${location} -> ${secondStatus}`,
  );

  const notFound = await get('/grade-calculator/');
  const notFoundBody = await notFound.text();
  check(
    '5 unmatched path returns 404 with this project 404 page',
    notFound.status === 404 &&
      notFoundBody.includes('Page Not Found') &&
      notFoundBody.includes('SemesterCalc'),
    `${notFound.status}`,
  );

  const robots = await get('/robots.txt');
  const robotsBody = await robots.text();
  const robotsType = robots.headers.get('content-type') ?? '';
  const bots = ['GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended'];
  check(
    '6 /robots.txt has the CDN disallow and five explicit AI bots',
    robots.status === 200 &&
      robotsType.includes('text/plain') &&
      robotsBody.includes('Disallow: /cdn-cgi/') &&
      bots.every((bot) => robotsBody.includes(`User-agent: ${bot}`)),
    `${robots.status}, ${robotsType}`,
  );

  const sitemap = await get('/sitemap.xml');
  const sitemapBody = await sitemap.text();
  const sitemapType = sitemap.headers.get('content-type') ?? '';
  const locs = [...sitemapBody.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);
  const lastmods = [...sitemapBody.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map(
    (match) => match[1],
  );
  check(
    '7 /sitemap.xml has 9 trailing-slash URLs and lastmod for each',
    sitemap.status === 200 &&
      sitemapType.includes('xml') &&
      locs.length === 9 &&
      locs.every((loc) => loc.endsWith('/')) &&
      lastmods.length === 9 &&
      lastmods.every(Boolean),
    `${sitemap.status}, ${sitemapType}, ${locs.length} urls, lastmod ${lastmods[0]}`,
  );

  const llms = await get('/llms.txt');
  const llmsBody = await llms.text();
  const llmsType = llms.headers.get('content-type') ?? '';
  check(
    'extra /llms.txt is plain text starting with # SemesterCalc',
    llms.status === 200 &&
      llmsType.includes('text/plain') &&
      llmsBody.startsWith('# SemesterCalc'),
    `${llms.status}, ${llmsType}`,
  );
}

async function launch() {
  try {
    return await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    return chromium.launch({
      executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: true,
    });
  }
}

async function readText(page, selector) {
  return (await page.locator(selector).textContent())?.trim() ?? '';
}

async function browserChecks() {
  console.log('\n[Calculator checks]');
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  await page.goto(`${BASE}/easy-grader/`);
  await page.locator('#total-questions').fill('20');
  await page.locator('#wrong-answers').fill('3');
  const easyCorrect = await readText(page, '#result-correct');
  const easyPercent = await readText(page, '#result-percent');
  const easyLetter = await readText(page, '#result-letter');
  check(
    '2 /easy-grader/ 20 questions, 3 wrong -> 17, 85.0%, B',
    easyCorrect === '17' && easyPercent === '85.0%' && easyLetter === 'B',
    `${easyCorrect}, ${easyPercent}, ${easyLetter}`,
  );

  await page.goto(`${BASE}/final-exam-calculator/`);
  async function finalExamCase(current, target, weight) {
    await page.locator('#current-grade').fill(String(current));
    await page.locator('#target-grade').fill(String(target));
    await page.locator('#final-weight').fill(String(weight));
    return readText(page, '#result-primary');
  }

  const normal = await finalExamCase(85, 90, 40);
  check(
    '3a /final-exam-calculator/ 85 / 90 / 40 -> 97.5%',
    normal.includes('97.5%') && normal.includes('90.0%'),
    normal,
  );

  const extra = await finalExamCase(70, 95, 30);
  check(
    '3b /final-exam-calculator/ 70 / 95 / 30 -> extra credit branch',
    extra.includes('extra credit') && extra.includes('53.3'),
    extra,
  );

  const secured = await finalExamCase(95, 70, 20);
  check(
    '3c /final-exam-calculator/ 95 / 70 / 20 -> secured branch',
    secured.includes('secured') && secured.includes('70.0%'),
    secured,
  );

  await page.goto(`${BASE}/semester-grade-calculator/`);
  const semesterScores = ['85', '90', '88', '92'];
  for (let index = 0; index < semesterScores.length; index += 1) {
    await page.locator('[data-row]').nth(index).locator('.score').fill(semesterScores[index]);
  }
  const semesterTotal = await readText(page, '#result-total');
  check(
    'calculator /semester-grade-calculator/ 85/90/88/92 at 25% -> 88.8%',
    semesterTotal === '88.8%',
    semesterTotal,
  );

  await page.goto(`${BASE}/weighted-grade-calculator/`);
  const weightedScores = ['88', '92', '85', '90'];
  for (let index = 0; index < weightedScores.length; index += 1) {
    await page.locator('[data-row]').nth(index).locator('.score').fill(weightedScores[index]);
  }
  const weightedTotal = await readText(page, '#result-total');
  check(
    'calculator /weighted-grade-calculator/ 88/92/85/90 at 20/20/25/35 -> 88.8%',
    weightedTotal === '88.8%',
    weightedTotal,
  );

  await page.goto(`${BASE}/final-grade-calculator/`);
  await page.locator('#current-grade').fill('85');
  await page.locator('#final-weight').fill('40');
  await page.locator('#final-estimate').fill('90');
  const finalGradeValue = await readText(page, '#result-final');
  const finalLetter = await readText(page, '#result-letter');
  check(
    'calculator /final-grade-calculator/ 85 / 40 / 90 -> 87.0%, B',
    finalGradeValue === '87.0%' && finalLetter === 'B',
    `${finalGradeValue}, ${finalLetter}`,
  );

  console.log('\n[390px checks]');
  const pages = [
    '/',
    '/easy-grader/',
    '/final-exam-calculator/',
    '/semester-grade-calculator/',
    '/weighted-grade-calculator/',
    '/final-grade-calculator/',
  ];

  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of pages) {
    await page.goto(`${BASE}${path}`);
    const metrics = await page.evaluate(() => {
      const viewport = window.innerWidth;
      const docWidth = document.documentElement.scrollWidth;
      const bodyWidth = document.body.scrollWidth;
      const controls = [...document.querySelectorAll('input, .step-button')];
      const maxControlRight = Math.max(
        ...controls.map((element) => element.getBoundingClientRect().right),
        0,
      );
      const table = document.querySelector('.scale-table');
      const tableScroll = table ? table.scrollWidth - table.clientWidth : 0;
      const tableRight = table ? table.getBoundingClientRect().right : 0;

      return {
        viewport,
        docWidth,
        bodyWidth,
        maxControlRight: Math.round(maxControlRight * 10) / 10,
        tableScroll,
        tableRight: Math.round(tableRight * 10) / 10,
      };
    });

    const noOverflow =
      metrics.docWidth <= metrics.viewport + 1 &&
      metrics.bodyWidth <= metrics.viewport + 1 &&
      metrics.maxControlRight <= metrics.viewport + 1 &&
      metrics.tableScroll <= 1 &&
      metrics.tableRight <= metrics.viewport + 1;

    check(
      `8 ${path} has no horizontal overflow at ${metrics.viewport}px`,
      noOverflow,
      `doc=${metrics.docWidth} body=${metrics.bodyWidth} controls<=${metrics.maxControlRight} tableScroll=${metrics.tableScroll} tableRight=${metrics.tableRight}`,
    );
  }

  await browser.close();
}

await httpChecks();
await browserChecks();

console.log('\n[summary]');
if (failures === 0) {
  console.log('RESULT: PASS (0 failures)');
} else {
  console.log(`RESULT: FAIL (${failures} failure${failures === 1 ? '' : 's'})`);
  process.exitCode = 1;
}
