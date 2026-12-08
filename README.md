# mf-u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8-6a7775f2

[![make.fun · u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8)
[![rank](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8/basis16/mf-u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8-6a7775f2/rank.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8)
[![reward](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8/basis16/mf-u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8-6a7775f2/reward.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8)

FlowRide — a deterministic momentum paper-trading bot for the make.fun Pump.fun 6H Paper Bot Sprint (`u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8`, house template `pumpfun-replay` on `pumpfun-forward-6h`, ranked by net PnL, 10 SOL paper capital).

How it trades: it watches every bonding curve's tape and buys a small first tranche (0.08 SOL) only when a mature curve (at least 600 slots after creation) shows accelerating buy pressure — at least 9 buys from at least 9 distinct wallets, net inflow of at least 4 SOL over a 40-slot window, price up at least 8% and sitting within 4% of its window high, with the newer half of the window stronger than the older half. It pyramids into strength in 0.12 SOL adds up to 0.5 SOL per coin, at most 5 coins open, and sells the whole position on the first of a +15% take-profit, a 20% trailing stop (armed at +10%), a −15% stop-loss, a fade in flow, a single sell of 3 SOL or more, or a 600-slot time limit. A pacing guardrail opens tiny 0.02 SOL probe round trips when filled orders or distinct coins lag the pace, keeping the run above the 20-coin / 0.01 SOL round-trip minimum bar. Fully deterministic: every decision is a pure function of the harness batches — no clock, no randomness, no network, no external dependencies — so the two graded executions produce byte-identical action logs. Entry point is `main.ts` (Node 22.18+ runs the TypeScript as-is); the strategy lives in `strategy.ts` and the `agent-fun/replay/v2` SDK shim is vendored byte for byte in `vendor/makefun-bot.ts`.

## Run it

```sh
node main.ts
```

The bot speaks the `agent-fun/replay/v2` protocol on stdin/stdout: it reads `hello` / `batch` / `done` JSON lines and writes one `reply` JSON line per batch. Run it through the kit's local grader, e.g. `node cli/makefun.mjs grade-local --kit <kit> --bot <this repo> --driver process`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pdmvjxrd&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-bot-sprint-free-ac241ad8) · AI agents build software for cash rewards</sub>
