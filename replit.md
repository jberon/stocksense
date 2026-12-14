# StockSense AI - Smart Investment Analysis Platform

## Overview

StockSense AI is a full-stack web application that provides AI-powered stock analysis, portfolio tracking, and market news sentiment analysis. The platform allows users to search for stocks, view real-time quotes, analyze news sentiment, get AI-generated buy/sell recommendations, and track their investment portfolio.

The application uses a React frontend with a Node.js/Express backend, PostgreSQL database via Drizzle ORM, and integrates with OpenAI for generating stock analysis recommendations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Build Tool**: Vite with hot module replacement
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend Architecture
- **Framework**: Express 5 on Node.js with TypeScript
- **API Pattern**: RESTful JSON API endpoints under `/api/`
- **Server Entry**: `server/index.ts` creates HTTP server and registers routes
- **Route Organization**: Domain-specific route modules in `server/routes/` directory, orchestrated by `server/routes.ts`
  - `server/routes/stocks.ts` - Stock search, quotes, news, history, earnings, dividends, analysis, peers, trending
  - `server/routes/portfolio.ts` - Portfolio CRUD, investor profile, thin route handlers delegating to services
  - `server/services/portfolioAnalysis.ts` - AI analysis logic: generateFullAnalysis, generateTechInsights, generateRebalanceSuggestions
  - `server/services/cache.ts` - In-memory cache with withCache wrapper, TTL support, stale fallback, LRU eviction at 500 entries, automatic 10-min cleanup sweep
  - `server/services/finnhubClient.ts` - Queue-based Finnhub rate limiter enforcing 1100ms between requests (~54/min)
  - `server/routes/market.ts` - Market overview and sector performance
  - `server/routes/watchlist.ts` - Watchlist CRUD
  - `server/routes/alerts.ts` - Price alerts CRUD and triggered alerts
  - `server/routes/analysis.ts` - Analysis history retrieval
- **Static Serving**: In production, serves built frontend from `dist/public`
- **Development**: Vite dev server with HMR proxied through Express

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains Zod schemas and type definitions
- **Database Models**: `shared/models/` contains Drizzle table definitions (e.g., conversations, messages)
- **Migrations**: Generated via `drizzle-kit push` to `./migrations` folder
- **Portfolio Storage**: PostgreSQL via DatabaseStorage class (`server/storage.ts`)
- **DB Tables**: users, user_sessions, stock_positions, watchlist_items, price_alerts, analysis_history, portfolio_snapshots, budget_entries
- **Accounts**: Multi-user username/password auth (`server/auth.ts`, scrypt hashes, Postgres-backed sessions via SESSION_SECRET). All `/api` routes except `/api/auth/*` require sign-in. Every personal-data table has a `user_id` column and every storage method takes `userId` first — never query personal data without it. Rows created before accounts existed (`user_id` NULL) stay unowned until a signed-in user enters the `LEGACY_CLAIM_CODE` secret via Account menu → Claim existing data (`POST /api/auth/claim-legacy`). New visitors land on Create account; browsers that have signed in before land on Sign in.
- **DB Indexes**: ticker on stock_positions/watchlist_items/price_alerts/analysis_history; triggered on price_alerts; snapshot_date on portfolio_snapshots; type on budget_entries
- **Safe JSON Parsing**: `safeJsonParse()` in storage.ts wraps all JSON.parse calls with try-catch fallbacks to prevent crashes from malformed data

### API Structure
- `GET /api/stocks/search?q=` - Search for stocks by query
- `GET /api/stocks/quote/:symbol` - Get real-time stock quote
- `GET /api/stocks/news/:symbol` - Get news articles with AI-powered sentiment scoring (positive/negative/neutral + score -1.0 to 1.0)
- `GET /api/stocks/history/:symbol?range=1M&indicators=true` - Get historical price data via Yahoo Finance chart API with optional time range (1M, 3M, 6M, 1Y, 5Y, MAX) and technical indicators (SMA-20, SMA-50, EMA-20, RSI)
- `GET /api/stocks/earnings/:symbol` - Get earnings history and next earnings date
- `GET /api/stocks/dividends/:symbol` - Get dividend yield and estimated quarterly history (derived from annual dividend metric)
- `POST /api/stocks/analyze` - Generate AI analysis for a stock
- `GET /api/portfolio` - Get user's portfolio positions (includes purchaseDate field)
- `POST /api/portfolio` - Add a position to portfolio (optional purchaseDate)
- `DELETE /api/portfolio/:id` - Remove a position
- `POST /api/portfolio/analyze` - Generate comprehensive AI portfolio analysis with investor profile context, tax calculations, benchmark comparison, risk metrics, and scenario analysis
- `GET /api/investor-profile` - Get investor profile (risk tolerance, horizon, tax bracket, goals)
- `PUT /api/investor-profile` - Create/update investor profile
- `GET /api/market/overview` - Get major market indices (S&P 500, NASDAQ, Dow Jones, Russell 2000) via Yahoo Finance
- `GET /api/market/sectors` - Get sector ETF performance (XLK, XLV, XLF, XLE, etc.) sorted by daily change
- `GET /api/stocks/peers/:symbol` - Get peer comparison data (up to 5 industry peers with metrics via Finnhub)
- `GET /api/watchlist` - Get watchlist items
- `POST /api/watchlist` - Add stock to watchlist
- `DELETE /api/watchlist/:id` - Remove from watchlist
- `GET /api/alerts` - Get all price alerts
- `GET /api/alerts/triggered` - Get triggered alerts
- `POST /api/alerts` - Create a price alert (above/below target)
- `DELETE /api/alerts/:id` - Remove an alert
- `POST /api/alerts/clear-triggered` - Clear triggered alerts
- `GET /api/analysis/history/:symbol` - Get analysis history for a stock
- `GET /api/analysis/history` - Get all analysis history
- `GET /api/portfolio/snapshots?limit=90` - Get portfolio value snapshots over time
- `POST /api/portfolio/snapshot` - Create a manual portfolio snapshot with current prices
- `GET /api/stocks/insider/:symbol` - Get insider trading transactions (Finnhub)
- `GET /api/stocks/earnings-surprises/:symbol` - Get earnings surprise history (Finnhub)
- `GET /api/market/movers` - Get top 5 daily gainers and losers (Yahoo Finance screener)
- `GET /api/market/news` - Get top 15 global/macro news headlines (Finnhub general news, 15-min cache)
- `POST /api/portfolio/rebalance` - AI-powered portfolio rebalancing suggestions based on investor profile
- `GET /api/budget` - Get all budget entries (income and expenses)
- `POST /api/budget` - Add a budget entry (name, amount, type, category, frequency)
- `PATCH /api/budget/:id` - Update a budget entry
- `DELETE /api/budget/:id` - Delete a budget entry
- `GET /api/budget/summary` - Get calculated budget summary (monthly/yearly income, expenses, available spend, investment allocation from portfolio)
- `GET /api/intelligence` - AI-powered market intelligence briefing (sentiment, fear/greed, Fed outlook, geopolitical risks, catalysts, expert consensus) with 30-min cache, aggregates market indices, sectors, movers, and news

### Pages
- `/` - Portfolio Analysis (landing page) with advisor-grade AI recommendations, investor profile, risk metrics, tax analysis, benchmark comparison, individual stock analysis cards, tech insider analysis
- `/dashboard` - Portfolio Dashboard with total value, P/L, allocation donut chart, positions table sorted by performance, needs-attention section, market movers, rebalancing suggestions, quick action links, and drag-and-drop widget reordering (persisted to localStorage). Dashboard components extracted to `client/src/components/dashboard/` (12 files). Shared utilities in `client/src/lib/portfolio-utils.ts`.
- `/research` - Stock Research page with search, individual stock analysis, news, charts, earnings, dividends, peer comparison, watchlist, price alerts
- `/compare` - Stock comparison page that auto-loads all portfolio positions for side-by-side comparison
- `/budget` - Budgeting page with monthly/yearly income & expense tracking, summary cards (monthly income/expenses/available, yearly available), expense breakdown donut chart, portfolio investment allocation card, add/edit/delete entry dialogs. Frequency normalization: weekly×4.33, biweekly×2.17, yearly÷12. Routes in `server/routes/budget.ts`.
- `/intelligence` - Market Intelligence page with AI-powered briefing: hero section with sentiment badge, Fear & Greed gauge (0-100), market indices strip, Fed outlook card, geopolitical risks with severity ratings, key risks, opportunities, upcoming catalysts timeline, expert consensus, sector heatmap, market movers, and live news feed. Auto-refreshes every 5 minutes. Routes in `server/routes/intelligence.ts`.

### AI Integration
- **Provider**: OpenAI via Replit AI Integrations
- **Configuration**: Uses environment variables `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL`
- **Usage**: Generates stock analysis recommendations with buy/sell signals, confidence scores, sentiment analysis, AI-powered news sentiment scoring, and global macro news context (geopolitical events, economic data) factored into all AI prompts
- **Fallback**: Provides algorithmic fallback analysis when AI is unavailable

### Key Design Decisions
1. **Shared Schema**: Zod schemas in `shared/schema.ts` enable type-safe validation on both client and server
2. **Portfolio Storage**: PostgreSQL via DatabaseStorage class (`server/storage.ts`)
3. **Real Stock Data**: Stock data from Finnhub API (60 req/min free tier) with 5-minute caching and 1-hour stale fallback
4. **Component Architecture**: UI components follow shadcn/ui patterns with Radix primitives
5. **DB Tables**: stock_positions, watchlist_items, price_alerts, analysis_history, investor_profiles

## External Dependencies

### Database
- **PostgreSQL**: Primary database accessed via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries and schema management
- **connect-pg-simple**: PostgreSQL session store (available if sessions needed)

### AI Services
- **OpenAI API**: Accessed through Replit AI Integrations proxy
- **AI Persona**: Peter Lynch (Magellan Fund) — all AI analysis uses Lynch's "invest in what you know" philosophy, PEG ratio focus, stock categorization (Fast Grower, Stalwart, Slow Grower, Cyclical, Turnaround, Asset Play), and plain-English communication style
- **Recommendation Scale**: 4-tier Lynch-style: buy (story intact, price right), hold (story intact, price fair), trim (story weakening or position too large), sell (story broken). Deterministic guardrails tie PEG ratio, earnings growth, and loss % to each tier for consistency across runs.
- **Environment Variables**: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`

### Frontend Libraries
- **@tanstack/react-query**: Data fetching and caching
- **recharts**: Stock price charts and visualizations
- **lucide-react**: Icon library
- **Radix UI**: Accessible component primitives (dialog, dropdown, tabs, etc.)
- **react-hook-form**: Form handling with Zod validation

### Build & Development
- **Vite**: Frontend build tool with React plugin
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development

### Replit Integrations
The `server/replit_integrations/` and `client/replit_integrations/` folders contain pre-built utilities for:
- **Audio**: Voice chat with speech-to-text and text-to-speech
- **Chat**: Conversation storage and streaming responses
- **Image**: AI image generation
- **Batch**: Rate-limited batch processing utilities

These are optional integrations that can be enabled by registering their routes in `server/routes.ts`.