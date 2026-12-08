#!/usr/bin/env node
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OG_DIR = join(ROOT, 'public', 'og');

const cards = [
  {
    slug: 'home',
    accent: '#2f9e6e',
    label: 'Calculator hub',
    title: 'Grade and exam score calculators',
    subtitle: 'Five focused tools. Results update as you type.',
  },
  {
    slug: 'easy-grader',
    accent: '#c26b0a',
    label: 'Calculator 01',
    title: 'Easy Grader',
    subtitle: 'Turn wrong answers into a percentage and letter grade.',
  },
  {
    slug: 'final-exam-calculator',
    accent: '#2b6cb0',
    label: 'Calculator 02',
    title: 'Final Exam Calculator',
    subtitle: 'What score do you need on the final?',
  },
  {
    slug: 'semester-grade-calculator',
    accent: '#6b46c1',
    label: 'Calculator 03',
    title: 'Semester Grade Calculator',
    subtitle: 'Terms, midterms, and finals in one total.',
  },
  {
    slug: 'weighted-grade-calculator',
    accent: '#0f766e',
    label: 'Calculator 04',
    title: 'Weighted Grade Calculator',
    subtitle: 'Category averages and weights, combined.',
  },
  {
    slug: 'final-grade-calculator',
    accent: '#b83280',
    label: 'Calculator 05',
    title: 'Final Grade Calculator',
    subtitle: 'Current grade plus a final exam estimate.',
  },
  {
    slug: 'about',
    accent: '#2f9e6e',
    label: 'About',
    title: 'About SemesterCalc',
    subtitle: 'Grade and exam score tools for teachers and students.',
  },
  {
    slug: 'privacy',
    accent: '#64748b',
    label: 'Privacy',
    title: 'Privacy Policy',
    subtitle: 'Calculator input stays in your browser.',
  },
  {
    slug: 'terms',
    accent: '#64748b',
    label: 'Terms',
    title: 'Terms of Service',
    subtitle: 'Using the grade and exam calculators.',
  },
];

function cardHtml(card) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; width: 1200px; height: 630px; }
      body {
        background: #0f2740;
        color: #f7fafc;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        position: relative;
        overflow: hidden;
      }
      .glow {
        position: absolute;
        width: 720px;
        height: 720px;
        right: -260px;
        top: -300px;
        border-radius: 50%;
        background: ${card.accent};
        opacity: 0.18;
      }
      .ring {
        position: absolute;
        width: 520px;
        height: 520px;
        right: -120px;
        bottom: -260px;
        border-radius: 50%;
        border: 2px solid ${card.accent};
        opacity: 0.35;
      }
      .frame {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        width: 100%;
        height: 100%;
        padding: 62px 72px 54px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 16px;
        font-size: 25px;
        font-weight: 750;
        letter-spacing: -0.02em;
      }
      .mark {
        display: grid;
        place-items: center;
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: ${card.accent};
        color: #fff;
        font-size: 29px;
        font-weight: 800;
        line-height: 1;
      }
      .label {
        margin-left: auto;
        color: #b7c8d8;
        font-size: 15px;
        font-weight: 650;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }
      main {
        max-width: 930px;
      }
      h1 {
        margin: 0 0 22px;
        font-size: 70px;
        line-height: 1.06;
        letter-spacing: -0.035em;
        font-weight: 780;
      }
      p {
        margin: 0;
        max-width: 780px;
        color: #c8d7e5;
        font-size: 29px;
        line-height: 1.35;
      }
      .footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        color: #b7c8d8;
        font-size: 20px;
        font-weight: 600;
      }
      .rule {
        width: 110px;
        height: 4px;
        border-radius: 2px;
        background: ${card.accent};
      }
    </style>
  </head>
  <body>
    <div class="glow"></div>
    <div class="ring"></div>
    <div class="frame">
      <div class="brand">
        <span class="mark">S</span>
        <span>SemesterCalc</span>
        <span class="label">${card.label}</span>
      </div>
      <main>
        <h1>${card.title}</h1>
        <p>${card.subtitle}</p>
      </main>
      <div class="footer">
        <span class="rule"></span>
        <span>semestercalc.com</span>
      </div>
    </div>
  </body>
</html>`;
}

function logoHtml() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; width: 512px; height: 512px; }
      body {
        background: #0f2740;
        display: grid;
        place-items: center;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      }
      .mark {
        display: grid;
        place-items: center;
        width: 352px;
        height: 352px;
        border-radius: 92px;
        background: #1f7a5c;
        color: #fff;
        font-size: 220px;
        font-weight: 800;
        line-height: 1;
        letter-spacing: -0.04em;
        padding-bottom: 16px;
      }
    </style>
  </head>
  <body>
    <div class="mark">S</div>
  </body>
</html>`;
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

await mkdir(OG_DIR, { recursive: true });

const browser = await launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});

for (const card of cards) {
  await page.setContent(cardHtml(card), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: join(OG_DIR, `${card.slug}.png`),
    type: 'png',
  });
  console.log(`wrote public/og/${card.slug}.png`);
}

await page.setViewportSize({ width: 512, height: 512 });
await page.setContent(logoHtml(), { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(ROOT, 'public', 'logo.png'), type: 'png' });
console.log('wrote public/logo.png');

await browser.close();
