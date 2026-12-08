# SemesterCalc

Repository: https://github.com/arvinchan2025/semestercalc

Production: https://semestercalc.com

SemesterCalc is a static grade and exam score calculator site built with Astro. It has five calculators, three supporting pages, and a custom 404 page. All calculator logic runs in the browser.

## Requirements

- Node.js 22 or newer. The repository pins `22` in `.nvmrc` for Cloudflare Workers Builds; `package.json` declares `>=22`. The local checks also pass on Node 26.14.
- npm (the Astro version used here requires a current npm 10 release).

## Commands

```bash
npm install
npm run dev       # astro dev
npm run build     # astro build
npm run preview   # build, then wrangler dev
npm run deploy    # build, then wrangler deploy
npm run verify    # scripts/verify-seo.mjs against dist/
```

After the site is live, IndexNow can be submitted with `node scripts/indexnow.mjs --dry-run` and then `node scripts/indexnow.mjs`. The script finds the key file in `public/`, refuses to submit unless all nine sitemap URLs return 200, and posts them to `api.indexnow.org`.

`npm run preview` and `npm run deploy` use the Workers static asset configuration in `wrangler.jsonc`.

## Calculator test inputs

Use these cases for a manual check in the browser or against a local Wrangler server. Results update as the inputs change; no calculate button is used.

| Calculator | Input | Expected output |
| --- | --- | --- |
| Easy Grader | 20 total questions, 3 wrong | 17 correct, 85.0%, B |
| Easy Grader | 50 total questions, 7 wrong | 43 correct, 86.0%, B |
| Easy Grader | 25 total questions, 2 wrong | 23 correct, 92.0%, A |
| Final Exam Calculator | current 85%, target 90%, final weight 40% | 97.5% needed on the final |
| Final Exam Calculator | current 70%, target 95%, final weight 30% | 53.3 extra credit points needed (153.3% final score) |
| Final Exam Calculator | current 95%, target 70%, final weight 20% | target already secured; 0% final keeps it |
| Semester Grade Calculator | 85, 90, 88, 92 at 25% each | 88.8% |
| Semester Grade Calculator | 80, 90, 85, 95 at 40%, 40%, 10%, 10% | 86.0% |
| Semester Grade Calculator | 90, 80 at 30% each | 85.0%, with a 60.0% weight note |
| Weighted Grade Calculator | 88, 92, 85, 90 at 20%, 20%, 25%, 35% | 88.8% |
| Weighted Grade Calculator | 80, 90 at 50% each | 85.0% |
| Weighted Grade Calculator | 95, 85 at 30%, 20% | 91.0%, with a 50.0% weight note |
| Final Grade Calculator | current 85%, final weight 40%, final estimate 90% | 87.0%, B |
| Final Grade Calculator | current 78%, final weight 25%, final estimate 86% | 80.0%, B |
| Final Grade Calculator | current 92%, final weight 30%, final estimate 85% | 89.9%, B |

## Local verification

```bash
npm run build
npx wrangler dev --port 8787
# in another terminal
BASE_URL=http://127.0.0.1:8787 node scripts/phase2-check.mjs
npm run verify
npx astro check
```

The phase 2 script checks the eight required HTTP and layout cases, the three final-exam output branches, all five calculators, and horizontal overflow at 390px.

## Data handling

Calculator inputs are processed in the browser and are not sent to a server. pvuv.ai analytics is loaded only in production builds; its site ID and API URL are in `src/config/site.ts`. Email feedback goes to `feedback@semestercalc.com`.

## Status

Phase 0 (project setup), phase 1 (development), and phase 2 (local verification) are complete. The production Worker is deployed at https://semestercalc.com with the apex custom domain attached; the full stage 2 check passes against production. IndexNow accepted all 9 URLs with HTTP 202 on 2026-12-08. Always Use HTTPS and the www→apex 301 are verified; all three launch redirects pass in one hop and preserve query strings. The paper-gradebook redesign, self-hosted Fraunces/Public Sans fonts, pvuv analytics, and privacy revision are live. The observation-period changes were deployed in order: privacy sentence removal (commit `468ad25`, Worker `7d1451de-72fc-4518-895e-744cdc028ae3`), the mobile H1/hero CSS block (commit `85361eb`), and an approved corrective CSS commit (commit `61ab4bd`, Worker `f48e138c-96a5-431c-be7b-cfb7ba5bb1ed`, deployed 2026-12-08T21:00:59+08:00). The correction keeps the 1.6rem inner-page H1 and restores the base 8em/9.8em hero reserves, because the 5.5em/0 override caused a 44.6px font-swap shift without moving the final card. Re-test: 0px shift and 0.00007 CLS. Live pages carry the pvuv tag and the final stylesheet. The site is frozen through 2026-12-22. pvuv dashboard confirmation, zone-level settings, GSC/Bing submissions, Git-integrated Workers Builds, the Cloudflare build-log Node line, the section 9.4 and 10.1–10.4 manual checks, and the real-device check remain manual; see `DEPLOY.md`.
