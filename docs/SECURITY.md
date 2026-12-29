# Security and limits

An AI wrote and reviewed this code. That is not a professional audit.

**In place:** provider keys stay on the server. Responses are checked field by field and bad values become "not available". Every address the server can call is fixed in code. Wallet addresses and market IDs are validated. Requests are limited per visitor. The browser is told to load scripts only from this site. The wallet shares a public address and nothing asks for a signature while trading is off. There are no accounts, so there is no sign-in to attack.

**Known limits**

- Request limits live in each server's memory, so a spread-out attack gets more than one allowance. Vercel's firewall can add a global limit.
- The script policy allows inline scripts, which Next.js needs for static pages.
- Very quiet markets beyond the first 700 or so events are not listed.
- The country check uses the visitor's network location, which can be wrong.
- Without `SOLANA_RPC_URL`, balances can fail when Solana's public service is busy.
- Live market images load from the provider's servers.
