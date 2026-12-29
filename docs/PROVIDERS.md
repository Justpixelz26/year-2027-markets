# Providers and permissions

Read from each provider's own documents on December 28, 2026. This is a reading, not legal advice.

| Provider | State | Why |
| --- | --- | --- |
| Polymarket | On | Market data is documented as public with no key. The site terms restrict market data distributors and "Capital Market Clients" and don't say whether a third-party site may show prices. **[VERIFY]** Ask Polymarket, or join its builder program. |
| Jupiter Prediction | On, read-only | The docs name dashboards and trading apps as integrators. The licence predates the prediction API, doesn't name it, limits combining its output with outside content, and asks for "Powered by Jupiter". **[VERIFY]** Ask info@jup.ag. |
| Limitless | Off | Terms section 9: personal, non-commercial use, and no display without written permission. Its docs do allow browser calls to public endpoints. Permission first. |
| Kalshi | Not connected | Developer agreement sections 3.1 and 3.7: API data is for a member's own trading and may not be shared without written authorization. |
| Kash, World, DFlow | Not connected | Not checked. The brief says not to depend on them. |

## Data notes

- Polymarket: prices are decimals from 0 to 1, money is dollars. Deadlines are UTC and usually mean 11:59 PM New York time.
- Jupiter: prices are micro-dollars. Contracts are `POLY-<Polymarket market id>`, so they are the same contract and are never counted twice.
- Limitless: an untouched market reports 50/50 and an empty book reports 0.001 / 0.999. Both are treated as no quote.

## Permission request, ready to send

> Subject: Permission to show your market prices
>
> Hello, I run a free website that lists prediction markets about 2027. I'd like to show your public prices, volume and rules there, credited to you and linked to your market pages, so readers can compare them with other exchanges. The site doesn't take bets or hold funds. A Solana token may be associated with it, and it would be separate from any trading. Your terms ask for written permission first. Could you tell me whether this is allowed, and what conditions apply?
