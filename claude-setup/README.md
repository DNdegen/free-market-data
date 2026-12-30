# Claude Opus 5.6 setup for trading bots

A drop-in Claude Code setup for building trading bots that don't blow up.
Built on the workflow the creator of Claude Code shared publicly (Jan 2026): plan first, one shared CLAUDE.md, slash commands, subagents, and never "done" without proof.

## ⚡ Install (1 minute)

```bash
git clone https://github.com/DNdegen/free-market-data.git
cp -r free-market-data/claude-setup/.claude your-bot/
cp free-market-data/claude-setup/CLAUDE.md your-bot/
cd your-bot && claude
```

Then in Claude Code:

```
/plan-bot     # Plan mode: 5 questions, writes PLAN.md, edits nothing
/verify       # tests → backtest with fees → replay yesterday, stops at the first failure
```

## What's inside

| File | What it does |
|---|---|
| `CLAUDE.md` | The bot's rulebook. Hard limits (leverage, order size, fees), how to test, paper by default |
| `.claude/commands/plan-bot.md` | `/plan-bot` asks the 5 questions every bot needs before any code |
| `.claude/commands/verify.md` | `/verify` runs the full check ladder and shows proof |
| `.claude/agents/verify-bot.md` | Subagent that tests every change before Claude says "done" |
| `.claude/agents/risk-guard.md` | Subagent that reviews every order path against the hard limits |

Market data for your bot: the 41 free endpoints in this repo (`node market.mjs list`).

## The 10 rules this setup enforces

1. Plan before code
2. CLAUDE.md is the rulebook
3. Paper and live never share a file
4. Give Claude a way to check its work
5. Replay yesterday
6. Model every fee
7. Heartbeat and alerts
8. Order sanity checks
9. Version every strategy
10. Weekly post-mortem

## ⭐ The most-starred Claude repos worth adding

Stars checked on Dec 30, 2026.

| Repo | Stars | Why it helps |
|---|---|---|
| [obra/superpowers](https://github.com/obra/superpowers) | 345k | Agentic skills framework: a full dev methodology for Claude Code |
| [anthropics/skills](https://github.com/anthropics/skills) | 213k | Official Agent Skills from Anthropic |
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | 160k | Claude Code itself |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | 124k | Keeps context across sessions: captures, compresses and re-injects what the agent did |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | 93k | Reference MCP servers to plug tools and data into Claude |
| [hesreallyhim/awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) | 61k | Curated list of commands, hooks and workflows |
| [anthropics/claude-cookbooks](https://github.com/anthropics/claude-cookbooks) | 57k | Official recipes for the Claude API |
| [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | 51k | Official Claude Code plugins |
| [wshobson/agents](https://github.com/wshobson/agents) | 44k | Ready-made subagents, skills and commands |

## Safety

This setup never trades live by default. `LIVE_TRADING=false` until you change it yourself, API keys only from environment variables, and every order goes through plain-code checks. Not financial advice.
