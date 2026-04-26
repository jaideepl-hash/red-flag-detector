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

## Run locally
```bash
npm run check
vercel dev
```

Then open `http://localhost:3000`.

## Deploy
Deploy directly on Vercel as a static + serverless project.
