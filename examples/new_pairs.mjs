// Search DEX pairs on every chain via DexScreener. Node 18+, no packages, no API keys.
// node new_pairs.mjs PEPE
const q = process.argv[2] || 'PEPE';
const res = await fetch(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(q)}`);
const { pairs = [] } = await res.json();

const top = pairs
  .filter(p => (p.liquidity?.usd ?? 0) > 50_000)
  .sort((a, b) => (b.volume?.h24 ?? 0) - (a.volume?.h24 ?? 0))
  .slice(0, 10);

for (const p of top) {
  console.log(
    `${p.baseToken.symbol.padEnd(10)} ${p.chainId.padEnd(10)} $${Number(p.priceUsd).toPrecision(4).padEnd(10)}` +
    ` liq $${Math.round(p.liquidity.usd).toLocaleString()}  vol24h $${Math.round(p.volume?.h24 ?? 0).toLocaleString()}  ${p.url}`
  );
}
