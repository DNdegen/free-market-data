#!/usr/bin/env node
// free-market-data CLI by @DN_degen
// Node 18+. No packages, no API keys.
//
//   node market.mjs list [category]   show endpoints from catalog.json
//   node market.mjs get <id>          call one endpoint and print the JSON
//   node market.mjs pulse             BTC price on 7 venues + funding + fear & greed
//   node market.mjs funding [COIN]    funding rates across exchanges (default BTC)
//   node market.mjs check             ping every endpoint, show which ones answer
//   node market.mjs arb [N]           funding spread scanner: same coin, different funding on Binance / Bybit / Hyperliquid
//   node market.mjs movers            biggest 24h movers on Binance perps (liquid coins only)
//   node market.mjs squeeze [N]       squeeze radar: negative funding + rising open interest + top-trader positioning
//   node market.mjs sentiment [COIN]  crowd mood 0-100 from 8 free sources (long/short, takers, OI, funding, options, stablecoins)

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(join(here, 'catalog.json'), 'utf8'));
const UA = 'free-market-data/1.0 (github.com/DNdegen/free-market-data)';

const c = { g: s => `\x1b[32m${s}\x1b[0m`, r: s => `\x1b[31m${s}\x1b[0m`, y: s => `\x1b[33m${s}\x1b[0m`, d: s => `\x1b[2m${s}\x1b[0m`, b: s => `\x1b[1m${s}\x1b[0m` };

async function call(url, opts = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal, headers: { 'User-Agent': UA, ...(opts.headers || {}) } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
function callEndpoint(e) {
  if (e.method === 'POST') return call(e.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(e.body) });
  return call(e.url);
}
const hl = body => call('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const usd = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = n => (n >= 0 ? '+' : '') + (n * 100).toFixed(4) + '%';

async function settle(rows) {
  const out = await Promise.allSettled(rows.map(([, fn]) => fn()));
  return rows.map(([name], i) => [name, out[i].status === 'fulfilled' ? out[i].value : null, out[i].reason]);
}

async function pulse() {
  const prices = await settle([
    ['Binance',     async () => +(await call('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT')).price],
    ['Coinbase',    async () => +(await call('https://api.exchange.coinbase.com/products/BTC-USD/ticker')).price],
    ['Kraken',      async () => +(await call('https://api.kraken.com/0/public/Ticker?pair=XBTUSD')).result.XXBTZUSD.c[0]],
    ['OKX',         async () => +(await call('https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT')).data[0].last],
    ['Bybit',       async () => +(await call('https://api.bybit.com/v5/market/tickers?category=spot&symbol=BTCUSDT')).result.list[0].lastPrice],
    ['KuCoin',      async () => +(await call('https://api.kucoin.com/api/v1/market/orderbook/level1?symbol=BTC-USDT')).data.price],
    ['Hyperliquid', async () => +(await hl({ type: 'allMids' })).BTC],
  ]);
  console.log(c.b('\nBTC PRICE · 7 VENUES'));
  const ok = prices.filter(p => p[1]);
  const vals = ok.map(p => p[1]);
  const hi = Math.max(...vals), lo = Math.min(...vals);
  for (const [name, v, err] of prices) {
    if (!v) { console.log(`  ${name.padEnd(12)} ${c.r('no answer')} ${c.d(err?.message || '')}`); continue; }
    const tag = v === hi ? c.g(' ▲ highest') : v === lo ? c.r(' ▼ lowest') : '';
    console.log(`  ${name.padEnd(12)} ${usd(v)}${tag}`);
  }
  if (vals.length > 1) console.log(c.d(`  spread: ${usd(hi - lo)} (${((hi - lo) / lo * 10000).toFixed(1)} bps)`));
  await funding('BTC');
  const [fng, fees] = await settle([
    ['fng', async () => (await call('https://api.alternative.me/fng/')).data[0]],
    ['fees', async () => call('https://mempool.space/api/v1/fees/recommended')],
  ]);
  console.log(c.b('\nSENTIMENT & CHAIN'));
  if (fng[1]) console.log(`  Fear & Greed   ${c.y(fng[1].value)} · ${fng[1].value_classification}`);
  if (fees[1]) console.log(`  BTC fees       fast ${fees[1].fastestFee} · 30m ${fees[1].halfHourFee} · 1h ${fees[1].hourFee} sat/vB`);
  console.log();
}

async function funding(coin = 'BTC') {
  coin = coin.toUpperCase();
  const rows = await settle([
    ['Binance',     async () => +(await call(`https://fapi.binance.com/fapi/v1/premiumIndex?symbol=${coin}USDT`)).lastFundingRate],
    ['Bybit',       async () => +(await call(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${coin}USDT`)).result.list[0].fundingRate],
    ['OKX',         async () => +(await call(`https://www.okx.com/api/v5/public/funding-rate?instId=${coin}-USDT-SWAP`)).data[0].fundingRate],
    ['Hyperliquid', async () => {
      const [meta, ctx] = await hl({ type: 'metaAndAssetCtxs' });
      const i = meta.universe.findIndex(u => u.name === coin);
      if (i < 0) throw new Error('not listed');
      return +ctx[i].funding;
    }],
  ]);
  console.log(c.b(`\n${coin} FUNDING`) + c.d('  (Hyperliquid is hourly, others per 8h)'));
  for (const [name, v, err] of rows) {
    if (v === null || Number.isNaN(v)) { console.log(`  ${name.padEnd(12)} ${c.r('no answer')} ${c.d(err?.message || '')}`); continue; }
    console.log(`  ${name.padEnd(12)} ${(v >= 0 ? c.g : c.r)(pct(v))}`);
  }
}

async function arb(top = 10) {
  top = Number(top) || 10;
  const [bn, bnInfo, by, hlRes] = await Promise.allSettled([
    call('https://fapi.binance.com/fapi/v1/premiumIndex'),
    call('https://fapi.binance.com/fapi/v1/fundingInfo'),
    call('https://api.bybit.com/v5/market/tickers?category=linear'),
    hl({ type: 'metaAndAssetCtxs' }),
  ]);
  const venues = {}; // coin -> { venue: hourlyRate }
  const add = (coin, venue, hourly) => {
    if (!Number.isFinite(hourly)) return;
    (venues[coin] ||= {})[venue] = hourly;
  };
  const used = [];
  if (bn.status === 'fulfilled') {
    used.push('Binance');
    const hours = {};
    if (bnInfo.status === 'fulfilled') for (const i of bnInfo.value) hours[i.symbol] = Number(i.fundingIntervalHours) || 8;
    for (const r of bn.value) {
      if (!r.symbol.endsWith('USDT')) continue;
      add(r.symbol.slice(0, -4), 'Binance', Number(r.lastFundingRate) / (hours[r.symbol] || 8));
    }
  }
  if (by.status === 'fulfilled') {
    used.push('Bybit');
    for (const r of by.value.result.list) {
      if (!r.symbol.endsWith('USDT') || r.fundingRate === '') continue;
      if (Number(r.turnover24h) < 1_000_000) continue; // skip illiquid contracts
      add(r.symbol.slice(0, -4), 'Bybit', Number(r.fundingRate) / (Number(r.fundingIntervalHour) || 8));
    }
  }
  if (hlRes.status === 'fulfilled') {
    used.push('Hyperliquid');
    const [meta, ctx] = hlRes.value;
    meta.universe.forEach((u, i) => {
      const c = ctx[i];
      if (!c || Number(c.dayNtlVlm) < 1_000_000) return;
      add(u.name, 'Hyperliquid', Number(c.funding));
    });
  }
  const rows = Object.entries(venues)
    .filter(([, v]) => Object.keys(v).length >= 2)
    .map(([coin, v]) => {
      const list = Object.entries(v).sort((a, b) => a[1] - b[1]);
      const lo = list[0], hi = list[list.length - 1];
      return { coin, lo, hi, spread: hi[1] - lo[1] };
    })
    .sort((a, b) => b.spread - a.spread)
    .slice(0, top);
  const apr = h => (h * 24 * 365 * 100).toFixed(1) + '%';
  console.log(c.b(`\nFUNDING SPREAD SCANNER`) + c.d(`  ${used.join(' · ')} · rates normalized to 1h\n`));
  console.log(c.d('  coin        long here (pays less)        short here (gets paid)        spread/yr'));
  for (const r of rows) {
    console.log(`  ${c.y(r.coin.padEnd(10))}  ${(r.lo[0] + ' ' + pct(r.lo[1])).padEnd(28)} ${(r.hi[0] + ' ' + pct(r.hi[1])).padEnd(29)} ${c.g(apr(r.spread))}`);
  }
  console.log(c.d('\n  spread/yr = hourly difference × 24 × 365, before fees, slippage and price moves.'));
  console.log(c.d('  funding changes every hour. this is a scanner, not a signal.\n'));
}

async function movers() {
  const all = await call('https://fapi.binance.com/fapi/v1/ticker/24hr');
  const liquid = all.filter(t => t.symbol.endsWith('USDT') && Number(t.quoteVolume) > 20_000_000);
  const sorted = liquid.sort((a, b) => Number(b.priceChangePercent) - Number(a.priceChangePercent));
  const line = t => { const p = Number(t.priceChangePercent); return `  ${c.y(t.symbol.replace('USDT', '').padEnd(10))} ${(p >= 0 ? c.g : c.r)(((p >= 0 ? '+' : '') + p.toFixed(2) + '%').padEnd(9))} ${c.d('vol $' + Math.round(Number(t.quoteVolume) / 1e6) + 'M')}`; };
  console.log(c.b('\nTOP GAINERS · 24h') + c.d(`  Binance perps with $20M+ volume (${liquid.length} coins)`));
  sorted.slice(0, 8).forEach(t => console.log(line(t)));
  console.log(c.b('\nTOP LOSERS · 24h'));
  sorted.slice(-8).reverse().forEach(t => console.log(line(t)));
  console.log();
}

async function sentiment(coin = 'BTC') {
  coin = coin.toUpperCase();
  const sym = coin + 'USDT';
  const F = 'https://fapi.binance.com';
  const now = Date.now();
  const clamp = v => Math.max(-1, Math.min(1, v));
  const [fg, ls, tk, oi, fr, opt, dv, st] = await settle([
    ['fear & greed',  async () => +(await call('https://api.alternative.me/fng/')).data[0].value],
    ['long/short',    async () => +(await call(`${F}/futures/data/globalLongShortAccountRatio?symbol=${sym}&period=1h&limit=1`))[0].longShortRatio],
    ['taker buy/sell',async () => +(await call(`${F}/futures/data/takerlongshortRatio?symbol=${sym}&period=1h&limit=1`))[0].buySellRatio],
    ['open interest', async () => { const h = await call(`${F}/futures/data/openInterestHist?symbol=${sym}&period=1h&limit=25`); return +h.at(-1).sumOpenInterestValue / +h[0].sumOpenInterestValue - 1; }],
    ['funding',       async () => +(await call(`${F}/fapi/v1/premiumIndex?symbol=${sym}`)).lastFundingRate],
    ['put/call',      async () => { if (!['BTC', 'ETH'].includes(coin)) throw new Error('options only for BTC/ETH'); const r = (await call(`https://www.deribit.com/api/v2/public/get_book_summary_by_currency?currency=${coin}&kind=option`)).result; let p = 0, k = 0; for (const o of r) o.instrument_name.endsWith('-P') ? p += o.open_interest : k += o.open_interest; return p / k; }],
    ['implied vol',   async () => { if (!['BTC', 'ETH'].includes(coin)) throw new Error('DVOL only for BTC/ETH'); const d = (await call(`https://www.deribit.com/api/v2/public/get_volatility_index_data?currency=${coin}&resolution=3600&start_timestamp=${now - 6 * 3600e3}&end_timestamp=${now}`)).result.data; return d.at(-1)[4]; }],
    ['stablecoins 7d',async () => { const a = (await call('https://stablecoins.llama.fi/stablecoins?includePrices=false')).peggedAssets; let n = 0, w = 0; for (const x of a) { n += x.circulating?.peggedUSD || 0; w += x.circulatingPrevWeek?.peggedUSD || 0; } return { now: n, chg: n / w - 1 }; }],
  ]);
  const rows = [
    [fg, v => v,                         v => (v - 50) / 50,         v => `${v}/100`],
    [ls, v => v,                         v => (v - 1) / 0.8,         v => `${v.toFixed(2)} longs per short`],
    [tk, v => v,                         v => (v - 1) / 0.3,         v => `${v.toFixed(2)} last hour`],
    [oi, v => v,                         v => v / 0.1,               v => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}% in 24h`],
    [fr, v => v,                         v => v / 0.0003,            v => `${pct(v)} per 8h`],
    [opt, v => v,                        v => (1 - v) / 0.5,         v => `${v.toFixed(2)} puts per call (OI)`],
    [dv, v => v,                         null,                       v => `DVOL ${v.toFixed(1)}`],
    [st, v => v.chg,                     v => v / 0.02,              v => `$${(st[1].now / 1e9).toFixed(1)}B, ${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}% 7d`],
  ];
  console.log(c.b(`\n${coin} MARKET SENTIMENT`) + c.d('  8 free sources · no keys'));
  const scores = [];
  for (const [[name, raw, err], pick, score, fmt] of rows) {
    if (raw == null) { console.log(`  ${name.padEnd(16)} ${c.d('n/a  ' + (err?.message || ''))}`); continue; }
    const v = pick(raw);
    let tag = c.d('info');
    if (score) { const s = clamp(score(v)); scores.push(s); tag = s > 0.2 ? c.g('bullish') : s < -0.2 ? c.r('bearish') : c.y('neutral'); }
    console.log(`  ${name.padEnd(16)} ${fmt(v).padEnd(34)} ${tag}`);
  }
  if (!scores.length) return console.log(c.r('\n  no data\n'));
  const g = Math.round(50 + 50 * scores.reduce((a, b) => a + b, 0) / scores.length);
  const label = g < 25 ? 'EXTREME FEAR' : g < 45 ? 'FEAR' : g < 55 ? 'NEUTRAL' : g < 75 ? 'GREED' : 'EXTREME GREED';
  const col = g < 45 ? c.r : g < 55 ? c.y : c.g;
  const bar = '█'.repeat(Math.round(g / 5)).padEnd(20, '░');
  console.log(`\n  ${c.b('crowd mood')}  ${col(bar)}  ${col(c.b(g + '/100 ' + label))}`);
  console.log(c.d(`  average of ${scores.length} readings. it shows how the crowd is positioned, not where price goes next\n`));
}

async function squeeze(top = 8) {
  top = Number(top) || 8;
  const F = 'https://fapi.binance.com';
  const [prem, t24, info] = await Promise.all([call(`${F}/fapi/v1/premiumIndex`), call(`${F}/fapi/v1/ticker/24hr`), call(`${F}/fapi/v1/fundingInfo`).catch(() => [])]);
  const hours = {}; for (const i of info) hours[i.symbol] = Number(i.fundingIntervalHours) || 8;
  const vol = {}, chg = {}; for (const r of t24) { vol[r.symbol] = Number(r.quoteVolume); chg[r.symbol] = Number(r.priceChangePercent); }
  const liquid = prem.filter(p => p.symbol.endsWith('USDT') && vol[p.symbol] > 20_000_000)
    .map(p => ({ sym: p.symbol, f8: Number(p.lastFundingRate) / (hours[p.symbol] || 8) * 8 }));
  liquid.sort((a, b) => a.f8 - b.f8);
  const picks = [...liquid.slice(0, top), ...liquid.slice(-top)];
  const extra = await settle(picks.map(p => [p.sym, async () => {
    const [oi, tp] = await Promise.all([
      call(`${F}/futures/data/openInterestHist?symbol=${p.sym}&period=1h&limit=25`),
      call(`${F}/futures/data/topLongShortPositionRatio?symbol=${p.sym}&period=1h&limit=1`),
    ]);
    return { oi: +oi.at(-1).sumOpenInterestValue / +oi[0].sumOpenInterestValue - 1, oiUsd: +oi.at(-1).sumOpenInterestValue, top: +tp[0].longShortRatio };
  }]));
  const rows = picks.map((p, i) => ({ ...p, ...(extra[i][1] || {}), px: chg[p.sym] }));
  const tag = r => {
    if (r.oi == null) return c.d('no OI data');
    if (r.f8 < 0 && r.oi > 0.05) return c.g('▲ SHORT SQUEEZE RISK');
    if (r.f8 > 0.0003 && r.oi > 0.05) return c.r('▼ LONG FLUSH RISK');
    if (r.oi < -0.05) return c.d('cooling off');
    return c.y('crowded');
  };
  const line = r => `  ${c.y(r.sym.replace('USDT', '').padEnd(9))} ${(r.f8 >= 0 ? c.g : c.r)(pct(r.f8).padEnd(10))} ${(r.oi == null ? '—' : (r.oi >= 0 ? '+' : '') + (r.oi * 100).toFixed(1) + '%').padEnd(8)} ${(r.oiUsd ? '$' + Math.round(r.oiUsd / 1e6) + 'M' : '—').padEnd(7)} ${(r.top ? r.top.toFixed(2) : '—').padEnd(6)} ${((r.px >= 0 ? '+' : '') + r.px.toFixed(1) + '%').padEnd(7)} ${tag(r)}`;
  const head = c.d('  coin      funding/8h  OI 24h   OI      top L/S price   read');
  console.log(c.b('\nSQUEEZE RADAR') + c.d(`  Binance perps with $20M+ volume · ${liquid.length} coins scanned`));
  console.log(c.b('\n  SHORTS PAYING (negative funding)')); console.log(head); rows.slice(0, top).forEach(r => console.log(line(r)));
  console.log(c.b('\n  LONGS PAYING (highest funding)')); console.log(head); rows.slice(top).reverse().forEach(r => console.log(line(r)));
  console.log(c.d('\n  squeeze risk = shorts pay funding while open interest keeps growing: if price moves up they are forced to buy.'));
  console.log(c.d('  top L/S = long/short position ratio of Binance top traders. a positioning read, not a signal.\n'));
}

function list(cat) {
  const rows = catalog.endpoints.filter(e => !cat || e.category === cat);
  const cats = [...new Set(catalog.endpoints.map(e => e.category))];
  console.log(c.b(`\n${rows.length} endpoints`) + c.d(`  categories: ${cats.join(', ')}`));
  for (const e of rows) console.log(`  ${c.y(e.id.padEnd(24))} ${e.provider.padEnd(26)} ${c.d(e.returns)}`);
  console.log(c.d('\n  node market.mjs get <id>\n'));
}

async function get(id) {
  const e = catalog.endpoints.find(x => x.id === id);
  if (!e) { console.log(c.r(`unknown id: ${id}`)); return list(); }
  console.log(c.d(`${e.method} ${e.url}`));
  const data = await callEndpoint(e);
  const text = JSON.stringify(data, null, 2);
  console.log(text.length > 4000 ? text.slice(0, 4000) + c.d('\n… (cut, full response is bigger)') : text);
}

async function check() {
  console.log(c.b(`\nchecking ${catalog.endpoints.length} endpoints…\n`));
  const res = await settle(catalog.endpoints.map(e => [e.id, () => callEndpoint(e)]));
  let ok = 0;
  for (const [id, v, err] of res) {
    if (v) ok++;
    console.log(`  ${v ? c.g('OK  ') : c.r('FAIL')} ${id.padEnd(24)} ${v ? '' : c.d(err?.message || '')}`);
  }
  console.log(c.b(`\n${ok}/${res.length} answered`) + c.d('  (some providers block certain countries or cloud IPs)\n'));
}

const [cmd, arg] = process.argv.slice(2);
const cmds = { list: () => list(arg), get: () => get(arg), pulse, funding: () => funding(arg), check, arb: () => arb(arg), movers, sentiment: () => sentiment(arg), squeeze: () => squeeze(arg) };
if (!cmds[cmd]) {
  console.log(`
${c.b('free-market-data')} ${c.d('by @DN_degen · no API keys')}

  node market.mjs pulse            BTC on 7 venues + funding + fear & greed
  node market.mjs funding SOL      funding rates across exchanges
  node market.mjs list [category]  all endpoints
  node market.mjs get <id>         call one endpoint
  node market.mjs check            which endpoints answer right now
  node market.mjs arb              funding spread scanner across 3 exchanges
  node market.mjs movers           biggest 24h movers on Binance perps
  node market.mjs sentiment        crowd mood 0-100 from 8 free sources
  node market.mjs squeeze          squeeze radar: who is trapped right now
`);
} else {
  try { await cmds[cmd](); } catch (e) { console.error(c.r(e.message)); process.exitCode = 1; }
}
