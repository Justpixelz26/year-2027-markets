# Trading through this site

**Switched off.** The code builds an unsigned Jupiter order and asks the wallet to sign it. It has never been run against Jupiter's live service.

Before setting `TRADING_ENABLED=true` and `JUPITER_API_KEY`:

- [ ] Jupiter confirms in writing that this integration and its commercial use are allowed
- [ ] A lawyer reviews it. Buying is blocked by Jupiter in the US, South Korea and Australia
- [ ] The returned transaction is decoded and its payer, programs, amount and destination are checked before signing. **This is not built yet**
- [ ] The signing and submit steps are tested by someone in an allowed country with small amounts
- [ ] Failed, expired and partly filled orders are tested
- [ ] Order status after signing, selling and claiming are built and tested
- [ ] Fees are shown before signing

The server refuses an order when trading is off, the visitor's country is blocked or unknown, the amount is outside $5 to $500, or the request is malformed. Tests cover this.
