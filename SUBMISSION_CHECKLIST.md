# Submission Checklist — Superteam Earn "Long Tail" (Analytics, Data & Media)

**Deadline: 15 Dec 2026, 23:59 UTC = 16 Dec 07:59 Beijing time. Results 22 Dec.**
Track page: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/

## Verified rules (checked 6 Dec 2026 against the official listing)
- Prizes (this track): **1st $3,000 USDC** + 1-yr CoinGecko Lite plan ($5,988 value) ·
  **2nd $2,000 USDC** + Lite plan · **3rd $1,250 USDC** + Lite plan ·
  4th/5th: 1-yr Analyst plan ($1,548 value, no cash). USDC paid via Superteam Earn.
- Judging: Usefulness · CoinGecko data at work · Execution (judge can run from README) ·
  Solana integration · Design & demo. Track lens: *is the insight original and accurate,
  and would people share it?*
- Must use CoinGecko API as a core part + meaningful Solana use. Static site calling the
  API is explicitly fine. Built during hackathon (from 1 Dec) ✔. One project, one track.
- Never commit API keys — leaked keys = disqualified. Attribute CoinGecko data wherever shown ✔ (footer).
- Free Analyst key for registered builders: claim form by **12 Dec 23:59 UTC** (500k calls,
  500 RPM, free to 31 Dec). Optional but recommended — bigger limits + onchain endpoints.

## Already done (local build)
- [x] Working app: screener, risk×momentum map, segment atlas, auto-written brief, CSV export
- [x] Live CoinGecko integration (Demo + Analyst/Pro plans), graceful sample-mode fallback
- [x] English README with "How CoinGecko API is used" + "How Solana is used" + screenshots
- [x] `.env.example` (no real keys), `.gitignore`, MIT license
- [x] 3-minute demo script (`DEMO_SCRIPT.md`)
- [x] Local git repo initialized with first commit (not pushed)

## What only you can do (in order)
1. **Claim the free Analyst API key** (by 12 Dec 23:59 UTC) via the access form linked on the
   track page — needs your email; key arrives by email. *Or* create a free CoinGecko Demo key
   at coingecko.com → API. Either works in the app's ⚙ API key dialog.
2. **Create the public GitHub repo** (e.g. `tailscope`) and push this folder — say the word
   and it can be pushed for you under your connected GitHub account `alovin`.
3. **Deploy the live URL** — GitHub Pages (repo Settings → Pages → main branch) is free and
   enough for a static site; Vercel/Netlify also fine. Then open it, add your API key in the
   browser, confirm the badge reads "LIVE · COINGECKO".
4. **Record the ≤3-minute demo video** using `DEMO_SCRIPT.md`; upload to YouTube/Loom,
   link viewable by anyone. Never show the API key on screen.
5. **Register / log in on Superteam Earn** and complete your profile, including the
   **Solana wallet address** for USDC payout (your Binance Solana USDC deposit address works
   for receiving; a self-custody wallet you control is safer for prize claims).
6. **Submit on the track page** before the deadline with: live URL, public GitHub repo,
   demo video link, project name "TailScope — Solana Long-Tail Survival & Risk Atlas",
   and the form's CoinGecko-usage / Solana-usage fields (copy from README sections).
7. Optional, helps judging: post progress on X tagging @coingecko_api and @superteam
   ("build in public" is encouraged in the rules).

## Suggested form answers (copy-paste)
- **How CoinGecko API is used:** "One batched GET /coins/markets call (category=solana-ecosystem,
  sparkline + 24h/7d changes) powers the entire product: liquidity-depth (Vol/MCap), a transparent
  0–100 Risk Score, segment atlas, screener presets and an auto-written daily brief. Works on the
  free Demo plan (100 calls/min, 10k/month) and the hackathon Analyst key; key stored only in the
  user's browser localStorage, never committed. Data attributed in the footer."
- **How Solana is used:** "The token universe is the Solana ecosystem; users pin read-only Solana
  wallet addresses (base58-validated) with Solscan deep links. Roadmap: CoinGecko onchain Solana
  pool endpoints for true pool-liquidity depth."
