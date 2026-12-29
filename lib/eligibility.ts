/** From the providers' own documentation, read on 28 December 2026. The provider always makes the final decision. */
export const POLYMARKET_NO_NEW_TRADES = new Set("AU BY BE BI BR CF CD CU DE ET FR GB IE IQ IR IT JP KP KR LB LY MM NI NL NZ PL RU SD SG SK SO SS SY TH TW UM US VE YE ZW".split(" "));
export const POLYMARKET_REGIONS = new Set(["CA-BC", "CA-ON", "CA-AB", "CA-QC", "UA-43", "UA-14", "UA-09"]);
export const JUPITER_NO_BUYS = new Set(["US", "KR", "AU"]);
export function eligibility(country: string | null, region: string | null) {
  if (!country) return { country: null, polymarket: null, jupiter: null };
  return { country, polymarket: !(POLYMARKET_NO_NEW_TRADES.has(country) || POLYMARKET_REGIONS.has(`${country}-${region}`)), jupiter: !JUPITER_NO_BUYS.has(country) };
}
