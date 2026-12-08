# SemesterCalc deployment — Cloudflare Workers static assets

**Status:** repository initialized and pushed to GitHub. No Cloudflare deployment, domain, DNS, analytics, or search-console action has been performed by the agent. The first Workers Build has not run, so the actual build-log Node version is still pending.

All items marked **[人工]** must be completed in the Cloudflare dashboard or another external console.

## Preconditions

- [x] Git repository initialized on branch `main` and pushed to https://github.com/arvinchan2025/semestercalc. Stage 2 checks passed before the push.
- [x] Branches: `main`.
- [ ] **[人工]** Confirm `feedback@semestercalc.com` can receive mail.
- [ ] **[人工]** Decide the analytics provider for step 3.6.3. `ANALYTICS_ID` in `src/config/site.ts` is intentionally empty until then.

## 3.1 Workers configuration (already in the repository)

`wrangler.jsonc` contains only the static-assets configuration:

- `name`: `semestercalc`
- `compatibility_date`: `2026-12-08`
- `assets.directory`: `./dist`
- `assets.html_handling`: `force-trailing-slash`
- `assets.not_found_handling`: `404-page`

There is no `main`, `assets.binding`, `run_worker_first`, `vars`, or D1/KV/R2 binding.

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

Local note: the build and stage 2 checks were last re-run locally on Node 26.14.0. This is not a Cloudflare build log and does not replace the line above. Cloudflare remains pinned to `.nvmrc` = 22.

## 3.3 Cloudflare console setup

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

1. [ ] **[人工]** Worker → Settings → Domains & Routes → Add → Custom domain: `semestercalc.com`.
2. [ ] **[人工]** Do not attach `www` to a Worker. Instead:
   - Add a proxied DNS record: `CNAME www → semestercalc.com` (orange cloud on). Without a proxied record, the redirect rule receives no traffic.
   - Domain → Rules → Redirect Rules → Create rule.
   - Match: `http.host eq "www.semestercalc.com"`.
   - Destination: `concat("https://semestercalc.com", http.request.uri.path)`.
   - Type: Static, status **301**, preserve the query string.
3. [ ] **[人工]** SSL/TLS → Edge Certificates → enable **Always Use HTTPS**. Do not enable HSTS.

## 3.5 Zone settings that affect functionality

- [ ] **[人工]** Speed → Optimization → **Rocket Loader: Off**. It can break calculators that rely on DOMContentLoaded.
- [ ] **[人工]** Do not create a **Cache Everything** rule. Cached HTML would delay content changes.
- [ ] **[人工]** Security → Bots → **Bot Fight Mode: Off**. It can challenge crawlers and conflicts with IndexNow.
- [ ] **[人工]** Do not enable **Under Attack Mode**.

## 3.6 Within one hour after launch

1. [ ] **[人工]** Open the home page and `/easy-grader/` in a private window and on a phone; run one calculation on each.
2. [ ] **[人工]** Confirm the three redirects, each in one hop:

   ```bash
   curl -I https://www.semestercalc.com/easy-grader/
   # Expect: 301 directly to https://semestercalc.com/easy-grader/

   curl -I http://semestercalc.com/
   # Expect: 301 to https://semestercalc.com/

   curl -I https://semestercalc.com/easy-grader
   # Expect: 301 to https://semestercalc.com/easy-grader/
   ```

3. [ ] **[人工]** Add `semestercalc.com` to the analytics backend, confirm data is received, then put the provider ID into the single `ANALYTICS_ID` constant in `src/config/site.ts` and redeploy. Update `/privacy/` before enabling the analytics script; the current policy states that no analytics service is loaded.
4. [ ] **[人工]** Google Search Console: add the Domain property `sc-domain:semestercalc.com`, submit `https://semestercalc.com/sitemap.xml`, and request indexing for `/` and `/easy-grader/`.
5. [ ] **[人工]** Bing Webmaster Tools: import from Google Search Console, then submit the same sitemap.
6. [ ] **[人工]** IndexNow: the key file is `public/6882f00e35c985d2bb9c32a2a1562642.txt`. It is copied into `dist/` by the build and must be live before submitting. After all nine URLs return 200, run:

   ```bash
   node scripts/indexnow.mjs --dry-run   # print the exact payload
   node scripts/indexnow.mjs             # verify key + 9 URLs, then POST
   ```

   The script refuses to submit if the key file or any sitemap URL is not live. It POSTs to `https://api.indexnow.org/indexnow` with the nine sitemap URLs.
7. [ ] **[人工]** Record the launch time. Freeze for 14 days from that time: do not change titles, H1s, or URLs, and do not add pages.

## Verification summary before this file was written

- Local `npm run build`: 10 HTML pages built.
- `npx astro check`: 0 errors, 0 warnings, 0 hints.
- `npm run verify`: PASS (0 failures).
- Stage 2 HTTP/calculator/390px checks: PASS (0 failures).
- Sitemap URLs: 9, all 200 locally.
