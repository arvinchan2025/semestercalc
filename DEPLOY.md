# SemesterCalc deployment — Cloudflare Workers static assets

**Status:** production Worker `semestercalc` is deployed with `wrangler deploy` (final version `f48e138c-96a5-431c-be7b-cfb7ba5bb1ed`). The apex custom domain **https://semestercalc.com** is live and the full stage 2 check passes there. IndexNow accepted all 9 URLs with HTTP 202 on 2026-12-08. Always Use HTTPS is effective, and `www` now resolves through proxied DNS; the www Redirect Rule sends HTTPS and HTTP www requests to the apex in one 301 hop. The paper-gradebook redesign was deployed at `31556373`; the privacy sentence (`468ad25`) and mobile CSS (`85361eb`) followed in order. A third, approved corrective deployment (`61ab4bd`) removed the two `min-height` overrides after a proper pre/post Slow 3G measurement showed a 44.6px font-swap shift with no change to the final card position. Git-integrated Workers Builds is not connected, so these were CLI deployments on local Node 26.14.0 and the first Cloudflare build-log Node line is still pending. The pvuv dashboard checks, zone-level settings, GSC/Bing, section 9.4/10 manual checks, and the real-device check remain manual.

All items marked **[人工]** must be completed in the Cloudflare dashboard or another external console.

## Preconditions

- [x] Git repository initialized on branch `main` and pushed to https://github.com/arvinchan2025/semestercalc. Stage 2 checks passed before the push.
- [x] Branches: `main`.
- [ ] **[人工]** Confirm `feedback@semestercalc.com` can receive mail.
- [ ] **[人工]** Complete the pvuv.ai dashboard checks in 7.1 now; the analytics tag is already live, so any missing domain or wrong ID must be corrected immediately.

## 3.1 Workers configuration (already in the repository)

`wrangler.jsonc` contains only the static-assets configuration:

- `name`: `semestercalc`
- `compatibility_date`: `2026-12-08`
- `preview_urls`: `true` (keeps version preview URLs available for the Git preview flow)
- `assets.directory`: `./dist`
- `assets.html_handling`: `force-trailing-slash`
- `assets.not_found_handling`: `404-page`
- `routes`: `semestercalc.com` as a Workers custom domain

`workers_dev` is not set. With a custom domain route present, Wrangler disables the workers.dev route; the public canonical host is `semestercalc.com`. There is no `main`, `assets.binding`, `run_worker_first`, `vars`, or D1/KV/R2 binding.

`public/_redirects` supplies deterministic 301s for the eight non-slash public paths. Local Wrangler testing confirmed:

- `/easy-grader` → `301 /easy-grader/` → `200`
- `/grade-calculator/` → `404` with the project's own 404 page

## 3.2 Node version

Do not set `NODE_VERSION` in Cloudflare. The repository pins Node `22` in `.nvmrc`; `package.json` declares `engines.node` as `>=22` (a declaration, not the build selector). Cloudflare reads `.nvmrc`.

Per the task specification, the Workers Builds image defaults to Node 24.22.1 and has 22.23.4 and 24.22.1 preinstalled; the `.nvmrc` value `22` should make the build use the preinstalled 22.23.4.

- [ ] **[人工]** Settings → Build → Build variables and secrets: do **not** add `NODE_VERSION`.
- [ ] **[人工]** If a `NODE_VERSION` variable already exists with value `20`, delete it. Do not leave it alongside `.nvmrc` with a different value.
- [ ] **[人工]** After the first Workers Build, find the line in the build log that states the Node version actually used and paste it verbatim below. Confirm it is not 20.

### 3.2.1 First-build Node log (pending)

> Paste the exact build-log line below after the first Cloudflare Workers Build. Do not type or normalise the version by hand.

```text
（待首次 Cloudflare Workers Build 后粘贴日志原文）
```

Local note: the build, stage 2 checks, and the CLI production deployment were last run locally on Node 26.14.0. `wrangler deploy` uses the local Node, not the Workers Builds image, so this is not a Cloudflare build log and does not replace the line above. Cloudflare remains pinned to `.nvmrc` = 22.

## 3.3 Cloudflare console setup

Production was deployed from the local branch with `npx wrangler deploy` after the stage 2 checks passed. This created the Worker and attached the apex custom domain, but it is **not** the Git-integrated Workers Builds flow. The console connection below is still required for future automatic builds, preview deployments, and the Node build log.

- [ ] **[人工]** Workers & Pages → Create → **Workers** → Connect to Git.
- [ ] **[人工]** Git repository: the SemesterCalc repository.
- [ ] **[人工]** Git branch: `main`.
- [ ] **[人工]** Build command: `npm run build`.
- [ ] **[人工]** Deploy command: `npx wrangler deploy` (keep the default).
- [ ] **[人工]** Preview command: `npx wrangler preview` (keep the default).
- [ ] **[人工]** Root directory: `/` (default).
- [ ] **[人工]** Wait for the **Preview** deployment. Re-run the stage 2 checks against the preview URL before publishing.

Preview re-check command (after `npm install` and `npm run build` locally):

```bash
BASE_URL=https://<preview-host> node scripts/phase2-check.mjs
```

The script checks the eight stage 2 items, the three final-exam branches, all five calculators, and 390px overflow. If the preview is protected by Cloudflare Access, run the same script against `http://127.0.0.1:8787` with `npx wrangler dev`, and repeat the checks manually on the preview URL.

- [ ] **[人工]** If every preview check passes, publish the verified build to production.

## 3.4 Domain

All three items are required.

1. [x] Apex custom domain `semestercalc.com` is attached to the Worker through `wrangler.jsonc` (`routes` with `custom_domain: true`) and returns HTTPS 200.
2. [x] www is configured and verified. `www` is not attached to a Worker.
   - Proxied DNS record: `CNAME www → semestercalc.com` (orange cloud on), in the active `semestercalc.com` zone (account `Arvinchan2023@gmail.com's Account`, zone ID `993d208c9678e01f5fc98a8788054a11`).
   - Redirect Rule: match `http.host eq "www.semestercalc.com"`; destination `concat("https://semestercalc.com", http.request.uri.path)`; Static **301**; preserve query string.
   - Verified 2026-12-08: `https://www.semestercalc.com/` → 301 `https://semestercalc.com/` → 200; `/easy-grader/` → 301 `https://semestercalc.com/easy-grader/` → 200; query strings are preserved. `http://www.semestercalc.com/` also reaches the HTTPS apex in one 301 hop.
3. [x] SSL/TLS → Edge Certificates → **Always Use HTTPS** enabled. Verified 2026-12-08: `http://semestercalc.com/` returns 301 to `https://semestercalc.com/`; the query string is preserved on the redirect. HSTS remains off.

### Domain verification results (2026-12-08)

- `www.semestercalc.com` now resolves to Cloudflare proxy A records (`172.67.163.71`, `104.21.41.89`); Google DoH returns status 0. The proxied CNAME is flattened, as expected.
- `GET https://www.semestercalc.com/` → **301** to `https://semestercalc.com/`; final 200.
- `GET https://www.semestercalc.com/easy-grader/` → **301** to `https://semestercalc.com/easy-grader/`; final 200, query string preserved.
- `GET http://www.semestercalc.com/` → **301** directly to `https://semestercalc.com/`; final 200 (one hop).
- `GET http://semestercalc.com/` → **301** to `https://semestercalc.com/`; final 200. Query strings are preserved on path requests.
- `GET https://semestercalc.com/easy-grader` → **301** to `https://semestercalc.com/easy-grader/`; final 200. Query strings are preserved.
- `https://semestercalc.com/` → 200; no `Strict-Transport-Security` header (HSTS remains off).
- Cloudflare zone: `semestercalc.com`, active, zone ID `993d208c9678e01f5fc98a8788054a11`, account `Arvinchan2023@gmail.com's Account`. The Wrangler OAuth token can read the zone but receives 403 for zone settings, DNS records, and redirect rulesets; the DNS record was added manually in the dashboard.

## 3.5 Zone settings that affect functionality

- [ ] **[人工]** Speed → Optimization → **Rocket Loader: Off**. It can break calculators that rely on DOMContentLoaded.
- [ ] **[人工]** Do not create a **Cache Everything** rule. Cached HTML would delay content changes.
- [ ] **[人工]** Security → Bots → **Bot Fight Mode: Off**. It can challenge crawlers and conflicts with IndexNow.
- [ ] **[人工]** Do not enable **Under Attack Mode**.

## 3.6 Within one hour after launch

1. [ ] **[人工]** Open the home page and `/easy-grader/` in a private window and on a phone; run one calculation on each. Automated headless checks already pass at 390px, but the real private-window and phone pass is still pending.
2. [x] Confirmed the three redirects, each in one hop on 2026-12-08:
   - `https://www.semestercalc.com/easy-grader/` → 301 `https://semestercalc.com/easy-grader/` → 200; query preserved.
   - `http://semestercalc.com/` → 301 `https://semestercalc.com/` → 200.
   - `https://semestercalc.com/easy-grader` → 301 `https://semestercalc.com/easy-grader/` → 200; query preserved.
   - Additional check: `http://www.semestercalc.com/` → 301 `https://semestercalc.com/` → 200, one hop.

   ```bash
   curl -I https://www.semestercalc.com/easy-grader/
   # Expect: 301 directly to https://semestercalc.com/easy-grader/

   curl -I http://semestercalc.com/
   # Expect: 301 to https://semestercalc.com/

   curl -I https://semestercalc.com/easy-grader
   # Expect: 301 to https://semestercalc.com/easy-grader/
   ```

3. [ ] **[人工]** pvuv.ai analytics: the analytics tag and privacy revision are deployed. Complete the dashboard checks in 7.1 and the live checks in 7.3; see section 7.
4. [ ] **[人工]** Google Search Console: add the Domain property `sc-domain:semestercalc.com`, submit `https://semestercalc.com/sitemap.xml`, and request indexing for `/` and `/easy-grader/`.
5. [ ] **[人工]** Bing Webmaster Tools: import from Google Search Console, then submit the same sitemap.
6. [x] IndexNow submitted on 2026-12-08T13:26:20+08:00. `api.indexnow.org` returned **202**; the script verified the key and all 9 live URLs before posting. The key file is `public/6882f00e35c985d2bb9c32a2a1562642.txt`. For future resubmissions, run:

   ```bash
   node scripts/indexnow.mjs --dry-run   # print the exact payload
   node scripts/indexnow.mjs             # verify key + 9 URLs, then POST
   ```

   The script refuses to submit if the key file or any sitemap URL is not live. It POSTs to `https://api.indexnow.org/indexnow` with the nine sitemap URLs.
7. [x] Launch time recorded: **2026-12-08T13:26:20+08:00** (Asia/Shanghai). Freeze until **2026-12-22T13:26:20+08:00**: do not change titles, H1s, or URLs, and do not add pages.

## Verification summary

- Local `npm run build`: 10 HTML pages built.
- `npx astro check`: 0 errors, 0 warnings, 0 hints.
- `npm run verify`: PASS (0 failures).
- Stage 2 HTTP/calculator/390px checks against **https://semestercalc.com**: PASS (0 failures).
- Production endpoints: `/`, `/easy-grader/`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and the IndexNow key all return 200 with the expected content types; `/easy-grader` returns a single 301; an unknown path returns 404 with the project 404 page.
- IndexNow: `POST https://api.indexnow.org/indexnow` → **202**, 9 URLs, at 2026-12-08T13:26:20+08:00.
- Production Worker version: `f21d4b57-1c73-4389-8a24-fbed8cd3f1cb`.
- pvuv: 10/10 live pages have exactly one tag in `<head>`; `https://www.pvuv.ai/f.js` returns 200; `/privacy/` has the new text and no old no-analytics sentence.
- Production calculator/390px regression after the pvuv and CSS deployment: PASS (0 failures).
- First Cloudflare Workers Build (Git integration) Node log: still pending; this deployment was `wrangler deploy` from local Node 26.14.

## 7. pvuv.ai analytics and privacy update

The pvuv tag in the shared production layout and the `/privacy/` Cookies and analytics revision are one commit (`f7c4492`), pushed through `main` and deployed with the CSS layout commit (`f707e86`) in Worker version `f21d4b57`. No other page, title, H1, URL, calculator, or example was changed. This deployment used `wrangler deploy`; the Git-integrated Preview flow was not available because Workers Builds is not connected.

### 7.1 [人工] pvuv dashboard checks (complete now; analytics is live)

- [ ] **[人工]** The pvuv site exists and its ID exactly matches `PVUV_SITE_ID` in `src/config/site.ts`. Do not create a new site; a new site would have a different ID and would not match the deployed tag.
- [ ] **[人工]** The site's domain list includes **both** `semestercalc.com` and `www.semestercalc.com`. If either is missing, pvuv rejects the data.
- [ ] **[人工]** The site timezone is `America/New_York`. New-site timezone can be set only once.
- [ ] **[人工]** If pvuv warns that the domain already has a site, do not click "Create a new site anyway"; that creates a different ID.

### 7.2 Deployment (after human approval)

- [x] Pushed `main` through `f707e86` to GitHub and deployed production with `npx wrangler deploy`; Worker version `f21d4b57-1c73-4389-8a24-fbed8cd3f1cb`.
- [ ] **[人工]** The Git-integrated Cloudflare Preview step was not used because Workers Builds is not connected. When it is connected, use Preview before production for future changes.
- [x] Production deployment completed after the local `npm run build`, `npm run verify`, `astro check`, and phase2 checks passed.
- [x] No partial deployment: the privacy text and analytics tag are in the same commit (`f7c4492`), and the CSS layout commit (`f707e86`) was included in the same production deployment.

### 7.3 [人工] Within 30 minutes after production launch

- [ ] **[人工]** Open `https://semestercalc.com/` and `https://semestercalc.com/easy-grader/` in a private window.
- [ ] **[人工]** Confirm the pvuv dashboard shows a live visitor and a `/easy-grader/` page view.
- [ ] **[人工]** Open a missing address such as `/grade-calculator/` and confirm it appears in the pvuv 404 report.
- [ ] **[人工]** Open the site on a phone and confirm the visit is counted.
- [x] Checked the live `/privacy/` page on 2026-12-08: the new text is present, the old no-analytics sentence is gone, and the page has 1 H1 + 7 H2.
- [x] Re-checked `www` and Always Use HTTPS on 2026-12-08: `https://www.semestercalc.com/` → 301 `https://semestercalc.com/`; `http://semestercalc.com/` → 301 `https://semestercalc.com/`; both final 200. The previously reported 530/error 1016 was not reproduced; no duplicate rules or www Worker were added.

## 9. Design system deployment

### 9.1 Build and push

- [x] Design commit `b887d23` was pushed and fast-forwarded to `main`.
- [x] Git-integrated Workers Builds is not connected, so production was deployed with `npx wrangler deploy` on local Node 26.14.0. The Cloudflare build-log Node line remains pending in 3.2.1.
- [x] The design change was not split: CSS system, four font files, layout containers, and the About sentence shipped in one commit/deployment.

### 9.2 Preview self-check

- [x] A production-equivalent local preview was checked for first screen, five-card section, FAQ expansion, footer columns, and actual Fraunces/Public Sans loading (`document.fonts` status `loaded`).
- [ ] **[人工]** Cloudflare's Git-integrated Preview URL was not used because Workers Builds is not connected; use it for future changes.

### 9.3 Production deployment

- [x] Production deployed as Worker version `31556373-c344-4962-a0dc-1209822825b0`.
- [x] The pvuv tag remains unchanged in `<head>` on all pages.
- [x] Live check: fonts return 200 with `font/woff2`, no Google font references, 390 client/scroll width 390, 1440 H1 2 lines with paragraph widths 600/320, five 204.8px cards, FAQ 6 entries, and calculator regression PASS.

### 9.4 [人工] Within 24 hours after production launch

- [ ] **[人工]** Save one 1440px and one 390px screenshot alongside the pre-redesign screenshots for comparison.
- [ ] **[人工]** Open the home page and `/easy-grader/` on a real 390px phone; confirm no horizontal scroll and that the calculators are tappable.
- [ ] **[人工]** In Google Search Console, confirm no new coverage errors and that the six indexed URL states are unchanged.
- [ ] **[人工]** Three days after launch, review pvuv error rate and bounce rate against the previous week; record only, do not change code.

## 10. Observation-period micro-fixes (2026-12-08)

### 10.1 Privacy sentence — commit `468ad25`

- Cloudflare deployment created **2026-12-08T20:47:17+08:00** (`2026-12-08T12:47:17.338Z`), Worker version `7d1451de-72fc-4518-895e-744cdc028ae3`.
- Live `/privacy/`: `such as an analytics service` is absent; the replacement sentence is present; all seven H2 headings remain in the same order. The commit diff only removes those five words.
- [ ] **[人工]** Within 24 hours: open the home page and `/easy-grader/` on a real 390px phone; confirm no horizontal scroll and that the calculators are tappable.
- [ ] **[人工]** Within 24 hours: in Google Search Console, confirm no new coverage errors and that the 9 URL states are unchanged.
- [ ] **[人工]** Three days after launch: review pvuv error rate and bounce rate against the previous week; record only, do not change code.

### 10.2 Mobile CSS — commit `85361eb`

- Cloudflare deployment created **2026-12-08T20:47:56+08:00** (`2026-12-08T12:47:56.568Z`), Worker version `b337928c-1c50-4065-a1b5-aaa872be6cd1`.
- Live CSS changed from `/_astro/BaseLayout.C-0p6uox.css` to `/_astro/BaseLayout.BeKvVOqL.css`; the live file contained `@media (width<600px)` with the three approved declarations. The two `min-height` declarations were superseded by 10.5.
- Live 390: client/scroll width 390; homepage H1 2 lines; first card top 818.4px; `/easy-grader/` H1 3 lines at 25.6px. Live privacy sentence remains correct.
- Screenshots: `C:\Users\arvinchan\AppData\Local\semestercalc-toolchain\screenshots\after-fixes-1440.png`, `after-fixes-390.png`, `after-fixes-easy-grader-390.png`. The pre-redesign pair is not stored in this repo; place it alongside these files for comparison.
- [ ] **[人工]** Within 24 hours: open the home page and `/easy-grader/` on a real 390px phone; confirm no horizontal scroll and that the calculators are tappable.
- [ ] **[人工]** Within 24 hours: in Google Search Console, confirm no new coverage errors and that the 9 URL states are unchanged.
- [ ] **[人工]** Three days after launch: review pvuv error rate and bounce rate against the previous week; record only, do not change code.

### 10.3 [人工] Design review after the CSS deployment

- [ ] **[人工]** Review the homepage and one inner page after deployment. Target score at least 8/10. If below 8, adjust only within the three declarations in 2.1; do not change the type scale, spacing tokens, fonts, or any other layout.

### 10.4 Final corrective CSS — commit `61ab4bd`

- Approved after 3.4 failed on a proper pre/post Slow 3G sample: the button and first card shifted **44.6px**, not 0px. The earlier 0px result had sampled both positions after the web fonts were already loaded.
- Root cause: the base `min-height: 8em` / `9.8em` values already equal the final line heights at 390px. Replacing them with `5.5em` / `0` did not move the final card (still 818.4px); it removed the pre-load reserve and created the shift.
- Change: keep `.page-header h1 { font-size: 1.6rem; }` and remove the two `min-height` overrides.
- Deployed **2026-12-08T21:00:59+08:00** (Cloudflare created `2026-12-08T13:00:59.081Z`), Worker version `f48e138c-96a5-431c-be7b-cfb7ba5bb1ed`.
- Live CSS changed to `/_astro/BaseLayout.8TMapClA.css`; the live mobile block is `@media (width<600px){.page-header h1{font-size:1.6rem}}`.
- Re-test: Slow 3G with cache disabled, font requests delayed 2.5s, sampled before and after `document.fonts.ready`: button top 517.4px → 517.4px, first card top 818.5px → 818.5px, **delta 0px**; CLS 0.00007. `/easy-grader/` H1 3 lines, `/final-exam-calculator/` H1 2 lines. 1440px: H1 2 lines, five 204.8px cards in one row, two paragraph widths 600px / 320px.
- Screenshots: `C:\Users\arvinchan\AppData\Local\semestercalc-toolchain\screenshots\after-correction-1440.png`, `after-correction-390.png`, `after-correction-easy-grader-390.png`.
- [ ] **[人工]** Within 24 hours: open the home page and `/easy-grader/` on a real 390px phone; confirm no horizontal scroll and that the calculators are tappable.
- [ ] **[人工]** Within 24 hours: in Google Search Console, confirm no new coverage errors and that the 9 URL states are unchanged.
- [ ] **[人工]** Three days after launch: review pvuv error rate and bounce rate against the previous week; record only, do not change code.
- Constraint note: this was a third code commit and third deployment, explicitly approved after the 3.4 failure. The original two-commit/two-deploy limit is no longer literally met.
- Global gate: `node ~/.claude/scripts/verify-seo.mjs https://semestercalc.com --paths /privacy/,/terms/ --source .` reports **33/34 PASS**. The sole FAIL is the homepage missing `FAQPage`, which is the intentional project override in `CLAUDE.md` (homepage must have no FAQPage); the project verifier enforces that override and passes. No `seo-verify.config.json` was added, per the no-new-config constraint.

### 10.5 Freeze

The observation-period work is complete. Freeze through **2026-12-22**: no further Title, H1, URL, or page changes.
