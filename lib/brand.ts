/** The one file to edit when the name, ticker, logo, contract or X handle arrive. */
export const brand = {
  /** Working title until the real name is chosen. */
  name: "2027",
  nameIsFinal: false,
  /** Path in /public, for example "/logo.svg". Null shows the name as text. */
  logo: null as string | null,
  ticker: null as string | null,
  /** Solana contract address. Null keeps the token area out of the site. */
  contract: null as string | null,
  /** X handle without the @. */
  x: null as string | null,
  description: "Live odds on crypto in 2027, from real prediction markets. Sports, AI and everything else are one tap away.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://year-2027-markets.vercel.app",
};
