// main.ts — Bitcoin Prediction Price Tomorrow (make.fun)
// Writes one short Bitcoin price forecast to <output>/entry.txt.
// The grading sandbox has no network, so the market snapshot below is
// embedded at build time (5 Dec 2026, ~05:35 UTC) and the forecast is
// derived from it by a fixed, transparent rule.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Market snapshot, 5 Dec 2026 ~05:35 UTC (CoinGecko / Finnhub / BitKan).
// Dec 4: open $52,853, low $42,000, close $45,500 (-13.9% on the day).
// Dec 3: open $58,934, low $50,855, close $52,853. 7-day return -26.4%.
// 24h liquidations ~$3.8B; Fear & Greed 9; Nov ETF outflows a record
// -$6.2B, Dec 3 alone -$715.6M (largest daily outflow since May).
const SNAPSHOT = {
  asOfUtc: "2026-12-05T05:35:00Z",
  price: 44900,
  wickLow: 41541,
  dec4Low: 42000,
  firstSupply: 48000,
  liquidationsB: 3.8,
};

// The call: the weekend has no ETF trading, so the week's main sell driver
// (ETF outflows) pauses while the liquidation cascade has already flushed
// leveraged longs and price reclaimed the $41,541 wick. The relief drift
// runs toward first overhead supply; the close lands $1,000 below it.
const ROOM_BELOW_SUPPLY = 1000;

function usd(n: number): string {
  return "$" + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function buildEntryText(): string {
  // The forecast must sit between the wick low (buyers stepped in there)
  // and first supply (overhead sellers wait there); clamp it so a bad
  // snapshot can never push the call outside that band.
  const raw = SNAPSHOT.firstSupply - ROOM_BELOW_SUPPLY;
  const forecast = Math.min(
    Math.max(raw, SNAPSHOT.wickLow),
    SNAPSHOT.firstSupply,
  );
  if (forecast !== raw) {
    throw new Error(`forecast ${raw} fell outside the wick/supply band`);
  }
  return (
    `Bitcoin closes 6 December at ${usd(forecast)}. ` +
    `The ${SNAPSHOT.liquidationsB.toFixed(1)}B liquidation cascade flushed leveraged longs, ` +
    `price reclaimed the ${usd(SNAPSHOT.wickLow)} wick to ${usd(SNAPSHOT.price)}, ` +
    `and ETF selling pauses over the weekend, with no flows Saturday or Sunday. ` +
    `Supply sits at ${usd(SNAPSHOT.firstSupply)}. ` +
    `A close back below ${usd(SNAPSHOT.dec4Low)} kills the call.`
  );
}

function main(): void {
  const text = buildEntryText();
  if (text.length < 1 || text.length > 280) {
    throw new Error(`entry text is ${text.length} chars, must be 1-280`);
  }
  // The text must carry a dated, definite call and its invalidation level;
  // a forecast missing either is not a forecast and must not be submitted.
  if (!/^Bitcoin closes 6 December at \$\d{2},\d{3}\./.test(text)) {
    throw new Error("entry text has no dated price call");
  }
  if (!text.includes(usd(SNAPSHOT.dec4Low))) {
    throw new Error("entry text names no invalidation level");
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.txt"), text, "utf8");
  console.log(text);
  console.log(`(${text.length} chars)`);
}

main();
