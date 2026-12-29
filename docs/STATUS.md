# Status and costs

| Feature | State |
| --- | --- |
| Polymarket markets, prices, history, order books, rules, results | Implemented and verified on the live site |
| 2027 filter, categories, search, filters, featured, trending | Implemented and tested |
| Live price stream with polling as backup | Implemented and verified on the live site |
| Compare: Polymarket and Jupiter routes | Implemented and verified on the live site |
| Compare: separate exchanges | Implemented, awaiting external access |
| Limitless connection | Implemented, awaiting external access |
| Kalshi connection | Blocked by its developer agreement |
| Calendar, watchlist, wallet connection, balances | Implemented |
| Portfolio | Implemented. Verified with a public address that holds Jupiter positions; a real Phantom or Solflare connection [VERIFY] |
| Buying through this site | Implemented but switched off and untested |
| Selling, claiming and order tracking here | Planned |
| Token area | Implemented, hidden until there is a contract address |
| Creator fees funding development | Planned, needs approval |
| Own markets, vaults, oracles | Planned |

## Costs

| Item | Now | Later |
| --- | --- | --- |
| Vercel | Existing Pro plan. The list is refreshed every ten minutes by a scheduled job, which uses some of the plan's allowance. Usage beyond the plan's allowance is billed | Grows with traffic |
| Polymarket and Jupiter data | $0 | A paid Jupiter tier if traffic outgrows the free one |
| Solana RPC | $0 | Helius free tier first, then paid |
| Database | None | Only if watchlists need to sync |
| Domain | Not bought | Yearly fee |
| Legal review before trading | Not done | Needed before switching trading on |
