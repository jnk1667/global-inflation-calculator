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

`public/data/last-updated.json` and each currency file's `earliest`, `latest`, and `lastUpdated` fields drive the homepage year range and the "Data through" note. Refreshing the JSON files updates that copy.

Refresh the eight CPI series, the matching files in `public/data/measures/`, and `last-updated.json` with:

```bash
pnpm data:update
```

The command uses keyless public files only (FRED `fredgraph.csv` and the BLS API v1 for US CPI-U, Eurostat `prc_hicp_minr`, the ONS time-series CSV, Statistics Canada vector `v41690973`, the ABS Data API, the Swiss FSO LIK workbook, the Statistics Bureau of Japan Statistics Dashboard, and the Stats NZ CPI CSV). No FRED or statistics-office API key is required. Completed years are annual averages of the published index. The current year stores the latest published index, not a forecast; `last-updated.json` records that period and the source. Nothing in this repo runs the command on a schedule. A later change can run it from a GitHub Action after the monthly CPI releases (the US release after the December 2026 refresh is 13 January 2027) and open a pull request with the updated JSON.

## Public MCP server

`https://www.globalinflationcalculator.com/mcp` is a stateless Streamable HTTP MCP endpoint (`mcp-handler` 2.4.0, Node.js runtime). It covers every calculator and tool page by importing static JSON from `public/data` and shared formulas in `lib/calc`. It does not fetch those files over HTTP and it does not import Supabase. ESLint `no-restricted-imports` enforces that on `lib/mcp`, `app/mcp`, and the discovery route.

Anonymous callers are allowed. `MCP_API_KEYS` is an optional comma-separated list of SHA-256 hex hashes. A matching `Authorization: Bearer` key gets a higher in-memory per-instance limit (300 requests / 10 minutes, versus 120 / 10 minutes per IP). A missing or unknown key stays anonymous. A malformed header is a JSON-RPC error. Request bodies larger than 32 KB are rejected. Rate-limit responses include a `retry-after` value equal to the remaining seconds in the current window. The in-memory limiter is defense in depth; the production limit for `/mcp` is a Vercel firewall rule configured outside this repo.

Tools cover inflation, salary, regional cost of living, housing, loans, budgeting, retirement, ROI, compound interest, net worth, investment race, deflation, PPP, education, energy, insurance, subscriptions, lifestyle and hidden-price calculators, chart summaries, and the legacy planner. Each returns computed answers, summary stats, and a credit link to the matching calculator page. None of them return raw bulk JSON or full year-by-year dumps. `compare_currencies` accepts at most eight currencies. The full tool list is in `public/llms.txt`.

A browser `GET` with `Accept: text/html` and no MCP session returns a short HTML explanation. MCP clients keep using `POST`. Discovery is `https://www.globalinflationcalculator.com/.well-known/mcp.json`. The blue navigation dot's info menu links to `/mcp`.

Generate a key (print it once; store only the hash):

```bash
node scripts/generate-mcp-key.mjs
```

Local check:

```bash
pnpm dev
curl -s http://localhost:3000/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Admin

`/admin-manage-content` and `/admin-blog` sign in through `POST /api/admin/login`. Write routes under `/api/admin` and the content APIs (FAQs, SEO content, site settings, about content, legacy planner, student-loan blog, IndexNow) require that session cookie.
