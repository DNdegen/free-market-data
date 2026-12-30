---
description: Run the full check ladder and show proof before calling anything done
---

Run these checks in order. Stop at the first failure, show the output and propose a fix.

1. Unit tests for every order and risk function.
2. Backtest with fees on both sides and slippage. Show results before and after fees.
3. Replay yesterday's candles through the current code. Compare every decision with the live log and report the match rate. Anything under 100% is a bug.
4. Check every order path against the hard limits in CLAUDE.md.

Finish with one line: PASS or FAIL, then the numbers. Never say "done" without this output.
