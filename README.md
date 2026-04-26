# Red Flag Detector

Single-page web app for screening US-listed companies (including ADRs) by ticker for investor red flags using free public sources.

## Features
- 0-100 overall risk score
- Top 3 red flags with linked evidence
- Detailed category report
- Focus on insider activity and footnote/audit signal detection
- Last ~4 quarters lookback

## Data sources (V1)
- SEC company ticker mapping
- SEC submissions feed
- SEC filing documents (10-K, 10-Q, 8-K, Form 4, DEF 14A, NT forms)

## Quick start (local)
1. Install dependencies/tools:
   - Node.js 18+
   - Vercel CLI (`npm i -g vercel`)
2. Optional: copy env template and set contact info for SEC User-Agent.
   ```bash
   cp .env.example .env.local
   ```
3. Run preflight checks.
   ```bash
   npm run preflight
   ```
4. Run syntax checks.
   ```bash
   npm run check
   ```
5. Start the app.
   ```bash
   npm run dev
   ```
6. Open `http://localhost:3000`.

## Deploy
Deploy directly on Vercel as a static + serverless project.


## Troubleshooting
- If you see `SEC request failed (404) for https://data.sec.gov/files/company_tickers.json`, SEC ticker mapping has moved/varies by host. This app now tries `https://www.sec.gov/files/company_tickers.json` first and falls back to `data.sec.gov`.
- SEC may throttle requests if `SEC_USER_AGENT_EMAIL` is not set. Add it to `.env.local` for better reliability.
