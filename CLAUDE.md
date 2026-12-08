# SemesterCalc project instructions

## Project-level SEO parameters

站点域名：https://semestercalc.com

本站主攻词（首页）：SemesterCalc（品牌与 grade/exam score tools hub）。首页 Title 与 H1 不得出现五个内页目标词的完整词组。

五个内页目标词：

- `/easy-grader/` → `easy grader`
- `/final-exam-calculator/` → `final exam calculator`
- `/semester-grade-calculator/` → `semester grade calculator`
- `/weighted-grade-calculator/` → `weighted grade calculator`
- `/final-grade-calculator/` → `final grade calculator`

私有内容路径（noindex）：`/404.html`；未来任何账户页或私有页也纳入此类别。

目标语言 / 地区：`en-US`。本期不做多语言。

渲染方式：构建时静态（`output: 'static'`）。本期只有 10 个固定页面，无批量页面矩阵；这是本任务的明确要求。

每页分享卡：`public/og/` 下每个公开页面独立 PNG（1200×630），`og:title` 与 `<title>` 一致，文案为标题 + 一句邀请语。

价格或商业模式：免费工具；无账号、无付费、无广告网络。

统计：pvuv.ai。`PVUV_SITE_ID` 与 `PVUV_API` 位于 `src/config/site.ts`；统计脚本只在 `import.meta.env.PROD` 时由共享 layout 的 `<head>` 注入；`/privacy/` 已同步披露。不接 GA / GTM / Zaraz。

## Task-specific overrides

- 首页禁止 FAQPage 和可见 FAQ 模块。五个计算器内页必须有 6 条可见 FAQ，且与 FAQPage JSON-LD 一字不差。This intentionally overrides the global “homepage must have FAQPage” rule.
- `/404.html` 为 `noindex`，不输出 canonical，不进入 sitemap 或 llms.txt 的页面清单。
- 全站 URL 只使用带尾斜杠形式；非斜杠路径由 `public/_redirects` 返回 301。
- 本期页面清单固定为首页、五个计算器、about、privacy、terms 和 404；不新增 GPA、grading scale、best 列表或多语言页面。
- 所有计算器为纯前端即时计算，无“计算”按钮；学生侧四个页面保留固定的边界说明句。
- 不在站点 HTML、Title、H1 或正文中出现 2026/2027，也不出现 `best`、`#1`、`fastest`。
- 不接 GA / GTM / Zaraz；不添加 D1/KV/R2 绑定；Workers 只使用静态资源。
