# Global Inflation Calculator

Purchasing-power and inflation calculators for eight currencies, deployed at [www.globalinflationcalculator.com](https://www.globalinflationcalculator.com).

## Tech stack

- Next.js 15.5 (App Router) and React 19
- TypeScript 5.9
- Tailwind CSS 3
- Supabase for editable content (FAQs, essays, site settings)
- Vercel for hosting

Install and run with pnpm:

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Other checks:

```bash
pnpm typecheck
pnpm lint
pnpm build
```

Copy `.env.example` for the variable names. Do not put admin secrets in any `NEXT_PUBLIC_` variable. `ADMIN_PASSWORD` is the password typed on the admin pages. `ADMIN_SESSION_SECRET` signs the httpOnly session cookie. Both stay on the server.

## Data sources

Calculator pages read JSON in `public/data`. Those files are assembled from official series, including:

- US Bureau of Labor Statistics (CPI, employment, wages)
- US Bureau of Economic Analysis (PCE and related indexes, via FRED)
- Federal Reserve Economic Data (FRED)
- UK Office for National Statistics
- Eurostat
- Statistics Canada
- Australian Bureau of Statistics
- Swiss Federal Statistical Office
- Statistics Bureau of Japan
- Stats NZ
- OECD, IMF, and BIS for international comparison series
- FAOSTAT and the US Energy Information Administration for food and energy series
- US College Scorecard for student-loan context

`public/data/last-updated.json` and each currency file's `earliest`, `latest`, and `lastUpdated` fields drive the homepage year range and last-updated label. Refreshing the JSON files updates that copy. The fetch scripts under `scripts/` are manual; this app does not run a scheduled data refresh by itself.

## Admin

`/admin-manage-content` and `/admin-blog` sign in through `POST /api/admin/login`. Write routes under `/api/admin` and the content APIs (FAQs, SEO content, site settings, about content, legacy planner, student-loan blog, IndexNow) require that session cookie.
