# 2027 markets (working title)

Live odds on crypto in 2027, with every other subject second. Next.js, TypeScript, Tailwind, three.js. No database and no paid services.

- **Change the name, ticker, logo, contract address or X handle:** `lib/brand.ts`. Nothing else needs editing. A logo file goes in `public/`.
- **Run it:** `npm install`, `npm run dev`. **Test it:** `npm test`. **Build it:** `npm run build`.
- **Work offline:** `npm run mock` starts a stand-in provider on port 4010. Point the `POLYMARKET_*_URL` and `JUPITER_PREDICTION_URL` variables at it in `.env.local`. The live site never uses it.

## How it fits together

| Part | Where |
| --- | --- |
| Provider connections (one file each) | `lib/providers/` |
| Prices, units and categories | `lib/normalize.ts` |
| What counts as 2027 | `lib/year.ts` |
| Matching contracts across exchanges | `lib/match.ts` |
| Cost estimates from an order book | `lib/orders.ts` |
| Caching and combining providers | `lib/snapshot.ts`, `lib/home.ts`, `lib/compare.ts`, `lib/http.ts` |
| Trading (switched off) | `lib/trading.ts`, `app/api/trade` |
| Wallet | `components/wallet.tsx` |
| Homepage and 3D phone | `components/home/` |

To add a provider, write an adapter that implements `ProviderAdapter` in `lib/types.ts` and list it in `lib/providers/index.ts`.

## Deploy

Push this folder to a GitHub repository and import it in Vercel. The defaults are correct. Variables are listed in `.env.example`.

More: [providers and permissions](docs/PROVIDERS.md), [trading](docs/TRADING.md), [security and limits](docs/SECURITY.md), [feature checklist and costs](docs/STATUS.md).
