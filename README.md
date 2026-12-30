# free market data for trading bots

Crypto, stocks, futures, macro. No paid data plans. Most of it needs no API key.

Curated by [@DN_degen](https://x.com/DN_degen) for people building trading bots, terminals and dashboards.

## ⚡ Quick start

Node.js 18+. Nothing to install.

```bash
git clone https://github.com/DNdegen/free-market-data.git
cd free-market-data
node market.mjs pulse          # BTC on 7 venues + funding + fear & greed
node market.mjs funding SOL    # funding rates across 4 exchanges
node market.mjs list futures   # endpoints by category
node market.mjs get okx-oi     # call any endpoint by id
node market.mjs check          # which endpoints answer right now
node market.mjs squeeze        # squeeze radar, who is trapped right now
node market.mjs sentiment      # crowd mood 0-100 from 8 free sources
node market.mjs arb            # funding spread scanner across Binance, Bybit, Hyperliquid
node market.mjs movers         # biggest 24h movers on liquid Binance perps
```

## 🤖 NEW: Claude Opus 5.6 setup for trading bots

The [`claude-setup/`](claude-setup/) folder is a drop-in Claude Code setup: a `CLAUDE.md` rulebook with hard risk limits, `/plan-bot` and `/verify` commands, and two subagents (`verify-bot`, `risk-guard`). Built on the workflow the creator of Claude Code shared publicly: plan first, never "done" without proof.

It also lists the most-starred Claude repos worth adding, from obra/superpowers (345k ⭐) to anthropics/skills (213k ⭐).

```bash
cp -r free-market-data/claude-setup/.claude your-bot/ && cp free-market-data/claude-setup/CLAUDE.md your-bot/
```

## Squeeze radar

`node market.mjs squeeze` scans every liquid Binance perp and shows where one side of the market is stuck paying:

```
SQUEEZE RADAR  Binance perps with $20M+ volume

  SHORTS PAYING (negative funding)
  coin      funding/8h  OI 24h   OI      top L/S price   read
  TIA       -0.0560%   +19.2%   $238M   1.66   -5.2%   ▲ SHORT SQUEEZE RISK
  APT       -0.0480%   +19.2%   $238M   1.66   +6.5%   ▲ SHORT SQUEEZE RISK

  LONGS PAYING (highest funding)
  WIF       +0.0960%   +19.2%   $238M   1.66   +3.9%   ▼ LONG FLUSH RISK
```
*(example output format, numbers are illustrative)*

For the coins with the most negative and the most positive funding it pulls 24h open interest change and the long/short position ratio of Binance top traders. Shorts paying funding while open interest keeps climbing is the classic squeeze setup: if price turns up, they are forced to buy back. `squeeze 12` shows 12 coins per side.

It is a positioning read, not a buy or sell signal.

## Market sentiment in one command

`node market.mjs sentiment` (or `sentiment ETH`, `sentiment SOL`) pulls 8 free sources at once and turns them into one 0-100 crowd mood score:

```
BTC MARKET SENTIMENT  8 free sources · no keys
  fear & greed     38/100                             bearish
  long/short       1.36 longs per short               bullish
  taker buy/sell   1.04 last hour                     neutral
  open interest    +4.80% in 24h                      bullish
  funding          +0.0060% per 8h                    neutral
  put/call         0.67 puts per call (OI)            bullish
  implied vol      DVOL 44.7                          info
  stablecoins 7d   $290.0B, +0.69% 7d                 bullish

  crowd mood  █████████████░░░░░░░  65/100 GREED
```

Sources: Alternative.me, Binance futures data (long/short accounts, taker volume, open interest, funding), Deribit (options put/call open interest, DVOL), DefiLlama (stablecoin supply). Options data exists only for BTC and ETH.

It shows how the crowd is positioned right now. It is not a price prediction. Extreme readings on either side are where squeezes tend to start, so many traders read it as a contrarian gauge.

## Funding spread scanner

The same coin often pays different funding on different exchanges.
`node market.mjs arb` pulls every perp from Binance, Bybit and Hyperliquid in 4 requests, normalizes funding to 1 hour and ranks the biggest gaps:

```
  coin        long here (pays less)        short here (gets paid)        spread/yr
  WIF         Binance -0.0100%             Hyperliquid +0.0100%          175.2%
  SOL         Hyperliquid -0.0030%         Bybit +0.0037%                59.1%
```
*(example output format, numbers are illustrative)*

Annualized spread is before fees, slippage and price moves, and funding changes every hour. It's a scanner, not a signal.

## What's inside

| File | What it does |
|---|---|
| `catalog.json` | 41 keyless endpoints from 20 providers: URL, method, what it returns. Feed it to your bot or AI agent |
| `market.mjs` | Zero-dependency CLI: price spread across venues, funding scan, **squeeze radar**, market sentiment score, funding spread scanner, 24h movers, endpoint checker |
| `examples/btc_price.py` | BTC on 3 exchanges + spread, plain Python |
| `examples/funding_scan.py` | Highest and lowest funding on every Hyperliquid perp in one call |
| `examples/es_futures.py` | S&P 500, Nasdaq and oil futures from CME (delayed) |
| `examples/new_pairs.mjs` | Search DEX pairs on every chain with liquidity filter |

> All crypto APIs below have public market-data endpoints that work **without an API key**.
> Stocks & futures are split into "no key" and "free key".
> Rate limits apply, and providers change their terms, so check the docs before you build on one.

---

## Prices & market caps

| API | Good for | Docs |
|---|---|---|
| CoinGecko (keyless public API) | Prices, markets, coin metadata, historical charts | [docs](https://docs.coingecko.com/docs/keyless-public-api) |
| Coinlore | Coins, tickers, markets, global metrics | [coinlore.com/cryptocurrency-data-api](https://www.coinlore.com/cryptocurrency-data-api) |
| Coinpaprika | Tickers, exchanges, events, asset history | [api.coinpaprika.com](https://api.coinpaprika.com) |

## Exchanges (public market data)

Order books, trades, candles and tickers are public. Only trading and account routes need keys.

| API | Good for | Docs |
|---|---|---|
| Binance Spot | Order books, klines, 24h tickers | [developers.binance.com](https://developers.binance.com) |
| Binance USD-M Futures | Funding, open interest history, long/short ratio, taker buy/sell volume | [developers.binance.com](https://developers.binance.com) |
| Bybit v5 | Spot and perp tickers, order books, funding | [bybit-exchange.github.io/docs](https://bybit-exchange.github.io/docs/) |
| OKX | Tickers, candles, funding, open interest | [okx.com/docs-v5](https://www.okx.com/docs-v5/en/) |
| Kraken | Spot tickers, OHLC, order books | [docs.kraken.com](https://docs.kraken.com) |
| Coinbase Exchange | Spot tickers, candles, order books | [docs.cdp.coinbase.com](https://docs.cdp.coinbase.com/exchange/docs/welcome) |
| KuCoin | Spot tickers, order books | [kucoin.com/docs](https://www.kucoin.com/docs-new) |
| Bitfinex | Spot, derivatives, funding, order books | [docs.bitfinex.com](https://docs.bitfinex.com) |
| Hyperliquid | Perp mids, order books, funding, wallet positions | [hyperliquid.gitbook.io](https://hyperliquid.gitbook.io/hyperliquid-docs) |
| Deribit | BTC/ETH index, every option's OI and IV, DVOL volatility index | [docs.deribit.com](https://docs.deribit.com) |

## DEX & memecoins

| API | Good for | Docs |
|---|---|---|
| DexScreener | Pairs, liquidity, volume, new tokens on every chain | [docs.dexscreener.com](https://docs.dexscreener.com) |
| GeckoTerminal | DEX pools, OHLCV, trending pools | [geckoterminal.com](https://www.geckoterminal.com) |
| Jupiter | Solana token prices | [dev.jup.ag](https://dev.jup.ag) |

## DeFi & on-chain

| API | Good for | Docs |
|---|---|---|
| DefiLlama | TVL, yields, stablecoins, DEX volumes | [defillama.com/docs/api](https://defillama.com/docs/api) |
| Chainlink Data Feeds | Oracle price feeds, read on-chain | [docs.chain.link](https://docs.chain.link/data-feeds) |
| mempool.space | Bitcoin fees, blocks, mempool | [mempool.space/docs/api](https://mempool.space/docs/api) |

## Sentiment

| API | Good for | Docs |
|---|---|---|
| Alternative.me | Crypto Fear & Greed Index | [alternative.me/crypto/fear-and-greed-index](https://alternative.me/crypto/fear-and-greed-index/) |
| Binance futures data | Long/short ratio (all accounts and top traders), taker buy/sell ratio | [developers.binance.com](https://developers.binance.com) |
| Deribit | Put/call open interest, DVOL implied volatility | [docs.deribit.com](https://docs.deribit.com) |
| DefiLlama Stablecoins | Stablecoin supply growth (fresh money coming in) | [defillama.com/docs/api](https://defillama.com/docs/api) |

---

## Stocks & futures (NYSE / NASDAQ / CME)

Heads up: real-time data straight from NYSE, NASDAQ and CME is licensed and paid.
What's free is **delayed, end-of-day or historical** data. More than enough for backtests, screeners and swing bots.

**No key:**

| API | Good for | Docs |
|---|---|---|
| Yahoo Finance (via `yfinance`) | Stocks, ETFs, indices, futures like `ES=F` / `NQ=F` / `CL=F`. Unofficial, can break | [github.com/ranaroussi/yfinance](https://github.com/ranaroussi/yfinance) |
| Stooq | Free daily OHLCV CSVs for US stocks, indices, futures | [stooq.com](https://stooq.com) |
| SEC EDGAR | Filings, fundamentals, insider trades for every US-listed company (send a User-Agent header) | [sec.gov/edgar](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) |
| CFTC Commitments of Traders | Weekly positioning of big players in CME futures | [cftc.gov](https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm) |

**Free key (signup, no card):**

| API | Good for | Docs |
|---|---|---|
| Alpha Vantage | Stocks, forex, intraday and daily candles | [alphavantage.co](https://www.alphavantage.co/documentation/) |
| Finnhub | US stock quotes, company news, earnings | [finnhub.io/docs/api](https://finnhub.io/docs/api) |
| Twelve Data | Stocks, ETFs, indices, forex, crypto in one API | [twelvedata.com/docs](https://twelvedata.com/docs) |
| Polygon.io | US stocks and options, delayed on the free plan | [polygon.io/docs](https://polygon.io/docs) |
| Nasdaq Data Link | Free datasets, incl. historical futures | [data.nasdaq.com](https://data.nasdaq.com) |
| FRED | Macro: rates, CPI, yields, everything the Fed tracks | [fred.stlouisfed.org/docs/api](https://fred.stlouisfed.org/docs/api/fred/) |

---

## Quick test

Paste into a terminal. No signup, no key:

```bash
# BTC price from Binance
curl "https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT"

# Fear & Greed Index
curl "https://api.alternative.me/fng/"
```

```python
# S&P 500 futures (CME) daily candles, pip install yfinance
import yfinance as yf
print(yf.download("ES=F", period="1mo"))
```

## Want more?

The bigger catalog (100+ free and free-tier crypto APIs, keyed ones included) is
[narekgevorgyan/free-crypto-apis](https://github.com/narekgevorgyan/free-crypto-apis).

Found a dead link or a keyless API that should be here? Open an issue.

---

Not financial advice. Data is provided by each API's owner under their own terms.
