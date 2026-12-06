# TailScope — Solana Long-Tail Survival & Risk Atlas

> The long tail is where Solana actually happens. TailScope helps you read it clearly:
> **can you actually exit?** Is momentum real or one thin pool? How far has it already fallen?

Built for the **Superteam × CoinGecko "Long Tail" hackathon — Analytics, Data & Media track**
(1–15 Dec 2026). Everything in this repo was built during the hackathon window.

![TailScope dashboard](assets/screenshot-dashboard.png)

## Why this exists

Most dashboards rank tokens by market cap and stop. That works for the top 20 and misleads
everywhere else. In Solana's long tail, the binding constraint is rarely direction — it is
**exit liquidity**: a token can be +40% on paper and still be unsellable at size. TailScope
turns CoinGecko market data into the three reads a holder, researcher or newsletter writer
actually needs:

1. **Liquidity depth** — 24h volume ÷ market cap for every token, with plain-language exit reads.
2. **A transparent Risk Score (0–100)** — formula published in the UI, no black box.
3. **A shareable daily story** — auto-written brief (breadth, top mover, most exit-able tail
   token, highest risk) you can copy into a newsletter, thread or report.

## Features

- **Risk × Momentum map** — every token plotted by risk vs 7-day move, bubble = market cap,
  "hot + fragile" quadrant highlighted; click any dot for detail.
- **Segment atlas** — Core / Mid / Long tail / Deep tail: token counts, market-cap share,
  turnover and average risk per segment, with an auto-generated insight line.
- **Screener presets** — Liquid long tail 💎, Danger zone ⚠, Momentum 🚀, Quiet accumulation 🌱,
  plus search, segment filter, max-risk slider, six sort orders, CSV export.
- **Token detail** — 7-day sparkline, full risk breakdown (thin-exit / volatility / drawdown /
  tail-depth), signal label, CoinGecko link.
- **Watchlist & Solana wallet pinning** — star tokens; pin read-only Solana wallet addresses
  (base58-validated) with Solscan deep links. No wallet connection, no signing — analytics only.
- **Graceful sample mode** — with no API key the app runs instantly on a clearly-labelled
  illustrative snapshot; add a key and it switches to live data. Judges can run it either way.

![Screener and token detail](assets/screenshot-screener.png)

## How CoinGecko API is used

CoinGecko data is the core of the product — every number, chart, score and sentence is derived
from it. One batched call powers the whole dashboard:

```
GET /coins/markets?vs_currency=usd&category=solana-ecosystem
    &order=market_cap_desc&per_page=100&page=1
    &sparkline=true&price_change_percentage=24h,7d
```

Fields used: `current_price`, `market_cap`, `total_volume`,
`price_change_percentage_24h_in_currency`, `price_change_percentage_7d_in_currency`,
`ath_change_percentage`, `sparkline_in_7d.price`. Derived metrics (Vol/MCap, Risk Score,
segments, story) are computed client-side with the formula shown in the UI.

**Plans & limits (verified Dec 2026):**

| Plan | Base URL | Auth header | Limit |
|---|---|---|---|
| Demo (free) | `api.coingecko.com/api/v3` | `x-cg-demo-api-key` | 100 calls/min, 10,000 credits/month |
| Analyst (hackathon complimentary, to 31 Dec) | `pro-api.coingecko.com/api/v3` | `x-cg-pro-api-key` | 500 calls/min, 500k calls |

The app makes **one call per refresh** (100 tokens batched), so it stays far inside even the
free Demo quota. Rate-limit (429) and auth errors are handled with a clear message and the
previous data stays on screen. Market data is attributed in the footer ("Data by CoinGecko API").

**Key handling:** the user pastes their own key into ⚙ API key; it is stored only in their
browser's `localStorage` and sent only to CoinGecko. No key is hard-coded, committed, or
proxied. See `.env.example` for the (optional) build-time equivalent.

## How Solana is used

- The universe is the **Solana ecosystem** itself (`category=solana-ecosystem`) — the long tail
  of Solana-native tokens, memes, DePIN, AI agents and DeFi, not a generic top-100 list.
- **Solana wallet pinning**: paste any Solana address (validated as base58) to pin it and jump
  to its on-chain activity on Solscan — read-only, no signing, no custody risk.
- Roadmap (post-hackathon): on-chain pool liquidity via CoinGecko `/onchain/networks/solana/*`
  endpoints (trending pools, pool OHLCV) to replace the Vol/MCap proxy with true pool depth,
  and holder-concentration data for the risk score.

## Run it

No build step, no dependencies — plain HTML/CSS/JS.

```bash
git clone <this-repo>
cd long-tail-hackathon
python3 -m http.server 8000
# open http://localhost:8000
```

It works immediately in sample mode. For live data: click **⚙ API key**, paste a free
CoinGecko Demo key (or the hackathon Analyst key, selecting the matching plan), save —
the dashboard reloads with live Solana-ecosystem data.

Deploy anywhere static (GitHub Pages, Vercel, Netlify, Cloudflare Pages): serve the folder as-is.

## Risk Score formula (also shown in-app)

| Component | Max | Basis |
|---|---|---|
| Thin exit | 40 | 24h volume ÷ market cap (below 1% daily turnover = max risk) |
| Volatility | 30 | \|24h move\| + \|7d move\| ÷ 3, capped |
| Drawdown | 20 | Distance below all-time high |
| Tail depth | 10 | Market-cap segment (smaller = fewer buyers of last resort) |

A triage heuristic, not financial advice. Always check pool liquidity and holders before acting.

## Repo layout

```
index.html          UI structure
styles.css          styling (responsive, mobile-safe)
app.js              data loading, scoring, charts (canvas, no deps), screener, story
sample-data.js      illustrative offline snapshot (labelled in UI, not live prices)
assets/             screenshots for this README / submission
DEMO_SCRIPT.md      3-minute demo video script with timestamps
SUBMISSION_CHECKLIST.md  what remains before submitting on Superteam Earn
```

## License

MIT — see `LICENSE`. Market data © CoinGecko; sample snapshot is illustrative only.
