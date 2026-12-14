# StockSense AI

**AI portfolio analysis and stock research, built around one investing philosophy.**

StockSense tracks your stock portfolio, researches individual companies, and explains in plain English whether to buy, hold, trim or sell. Its AI analyst follows Peter Lynch's "invest in what you know" approach, and deterministic rules keep its calls tied to the numbers.

**Try it:** [the live app](https://stock-insight-engine.replit.app). Create a free account; no email needed.

> Personal project, built with AI coding agents on Replit. Not financial advice.

![Walkthrough of the live app with a sample portfolio: the dashboard with gains and risk flags, the AI review of risk, taxes and strategy, a hold call for Apple with its reasons, research on Costco, and four holdings compared side by side](docs/images/walkthrough.gif)

<sub>A 17-second walkthrough of the live app, captured screen by screen with a sample portfolio.</sub>

## What it does

| Area | What you get |
| --- | --- |
| **Portfolio analysis** | A buy, hold, trim or sell call for each position, with risk metrics, benchmark comparison, scenario analysis and tax notes, shaped by your investor profile |
| **Dashboard** | Total value, profit and loss, an allocation chart, a "needs attention" list (tax-loss harvesting candidates, concentration warnings, worst performers), market movers and rebalancing suggestions |
| **Stock research** | Quotes, price history with technical indicators (SMA, EMA, RSI), news with AI sentiment scores, earnings and earnings surprises, dividends, insider trades and peer comparison |
| **Watchlist and alerts** | Follow tickers and get alerted when a price crosses your target |
| **Compare** | Every position in your portfolio, side by side |
| **Market intelligence** | An AI briefing on market sentiment, the Fed outlook, geopolitical risks and upcoming catalysts |
| **Budget** | Monthly and yearly income and expenses, next to what you have invested |

You can also import positions from a CSV file and export an analysis as a PDF.

## How the AI works

- **One philosophy, applied consistently.** The analyst sorts each company into one of Lynch's categories (fast grower, stalwart, slow grower, cyclical, turnaround, asset play) and focuses on the PEG ratio and earnings growth.
- **Four plain-English calls.** Buy (story intact, price right), hold (story intact, price fair), trim (story weakening or position too large), sell (story broken).
- **Rules before the model.** Deterministic guardrails tie each call to PEG ratio, earnings growth and loss percentage, so the same inputs get the same call from run to run.
- **It keeps working without AI.** If the model is unavailable, an algorithmic analysis fills in.
- **Your data stays yours.** Everyone signs up with their own account, and every portfolio, watchlist, alert and budget entry is scoped to that user.

## Data sources

- **Finnhub:** quotes, company news, earnings, insider transactions and peers (requests are queued to stay inside the free tier's rate limit and cached for five minutes)
- **Yahoo Finance:** price history, market indices, sector ETFs and daily movers
- **OpenAI:** stock and portfolio analysis, news sentiment scoring and the market briefing

## Tech stack

React 18, TypeScript, Vite, Tailwind CSS with shadcn/ui, TanStack Query and Recharts on the front end. Express 5, PostgreSQL and Drizzle ORM on the back end, with username and password accounts and Postgres-backed sessions.

## How this was built

I'm an AI product leader, not a software engineer. I chose the investing approach StockSense follows and the rules it has to keep, and AI coding agents wrote the code on Replit. Claude helped prepare the repository for publishing.

- **The product calls.** Apply one philosophy the same way every time, instead of letting a model improvise. Put rules before the model, so the same numbers always get the same call. Keep a fallback that works when the AI doesn't. Give everyone a private account, so every portfolio stays with its owner.
- **The review.** An expert-panel review of the app, with a prioritized backlog, is in [`docs/rory`](docs/rory).
- **Not done yet:** automated tests. The rules that tie each call to the numbers should be the first thing they cover.

## Running locally

Requirements: Node.js 20+, a PostgreSQL database, a [Finnhub](https://finnhub.io) API key and an OpenAI API key.

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Secret used to sign session cookies |
| `FINNHUB_API_KEY` | Yes | Market data |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | Yes | OpenAI API key |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | No | OpenAI-compatible base URL. Set automatically on Replit; leave unset to use OpenAI directly |

```bash
npm install
npm run db:push   # create the database tables
npm run dev       # start on http://localhost:5000
```

For production, run `npm run build`, then `npm start`.

## Project structure

```
client/   React front end (pages, components, hooks)
server/   Express API, routes and services (market data, AI analysis, caching)
shared/   Database schema and shared types
docs/     Product review and backlog
```

## Roadmap

An expert-panel review of the app, with a prioritized backlog, is in [`docs/rory`](docs/rory).

## License

[MIT](LICENSE)
