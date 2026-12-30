# CLAUDE.md — trading bot rulebook

Read this file before every task. Follow it over anything else in the conversation.

## Hard limits (never change without the owner's explicit yes)
- LIVE_TRADING=false by default. Never set it to true yourself.
- API keys come only from environment variables (.env). Never print, log or commit them.
- Max leverage: 3x.
- Max order size: 10% of equity.
- Limit price must be within ±2% of the mid price.
- Daily loss limit: -6%. At the limit, cancel pending orders and stop new entries until 00:00 UTC.
- Never place, cancel or modify a real order without the owner's yes.

## How we work
- Start every new feature in Plan mode. Write the plan to PLAN.md and wait for approval.
- Never say "done" without proof: run /verify and show the output.
- Every backtest charges fees on both sides (taker 0.1% unless fees.yaml says otherwise) plus slippage.
- Log every backtest in trials.csv (version, change, Sharpe after fees, kept or not). Never delete rows.
- Paper and live use separate config files: config.paper and config.live.

## Commands
- Tests: `npm test` (change to your project's command)
- Backtest: `npm run backtest` (change to your project's command)
- Market data: see free-market-data, `node market.mjs list`

## Past mistakes (add one line each time Claude gets something wrong)
- Never assume maker fees for market orders.
- Never use today's close to decide a trade at today's open (look-ahead).
