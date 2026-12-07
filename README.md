# GiftForward

Holiday gift-registry shopping assistant built with Next.js and live MCP integrations (**MyRegistry**, **Axioms Truth Graph**, and **SimplyCodes**), plus optional **Gemini** live price grounding.

**The pitch:** pick the right gift from a real registry with verified product evidence, then pay less for it with working promo codes.

## Features

- **Live MyRegistry lookup** — Browse kids' holiday wishlists (or deep-link directly via `/?registry=<id>`).
- **Axioms Truth Graph MCP** — Verify product claims and surface evidence-backed picks.
- **SimplyCodes MCP** — Fetch current US merchant promo codes, filter stale/zombie offers (>30d), and label storewide vs. select-item and low-sample rates.
- **Buy Now vs. Watch Later + Budget Planner** — Freshness/TTL signals, reminder watchlist, and budget optimization using storewide percentage codes.
- **Optional Gemini grounding** — Live price checks and wish parsing when `GEMINI_API_KEY` is configured.
- **Optional shared gift claiming** — Multi-user claiming via WorkOS AuthKit + Upstash Redis (automatically disabled when env vars are omitted).

## Project Layout

```text
.
├── app/            # Next.js 15 App Router application
├── .mcp.json       # MCP server config for Claude Code
├── .env.example    # Root MCP key template
└── README.md
```

## Local Development

```bash
cd app
cp .env.example .env.local
# Add AXIOMS_API_KEY (required) and GEMINI_API_KEY (optional)
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying on Vercel

1. Import `shuhang-f/giftforward` in the [Vercel Dashboard](https://vercel.com/new).
2. Set **Root Directory** to `app`.
3. Add Environment Variables:
   - `AXIOMS_API_KEY` *(required — covers both Axioms and SimplyCodes MCP)*
   - `GEMINI_API_KEY` *(optional — enables live price check & wish parsing)*
   - *Optional gift claiming (can be added later):* `WORKOS_CLIENT_ID`, `WORKOS_COOKIE_PASSWORD`, `NEXT_PUBLIC_WORKOS_REDIRECT_URI`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
4. Click **Deploy**.

## Credits

Originally built during the **Product AI × SimplyCodes Hackathon (Dec 6, 2026)** in [SenquaSteve/ProductAi-SimplyCodes](https://github.com/SenquaSteve/ProductAi-SimplyCodes).

- **Shuhang Feng** ([@shuhang-f](https://github.com/shuhang-f))
- **Steven** ([@SenquaSteve](https://github.com/SenquaSteve))
- **Sweety Kumari** ([@sweetyaianalytics-oss](https://github.com/sweetyaianalytics-oss))
