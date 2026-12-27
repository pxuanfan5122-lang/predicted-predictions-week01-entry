# predicted-predictions-week01-entry

[![make.fun · predicted-predictions-week-01](https://make.fun/badge/predicted-predictions-week-01.svg)](https://make.fun/bounty/predicted-predictions-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)

[![rank](https://make.fun/badge/predicted-predictions-week-01/pxuanfan5122-lang/predicted-predictions-week01-entry/rank.svg)](https://make.fun/bounty/predicted-predictions-week-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)

[![reward](https://make.fun/badge/predicted-predictions-week-01/pxuanfan5122-lang/predicted-predictions-week01-entry/reward.svg)](https://make.fun/bounty/predicted-predictions-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)

Prediction-market paper-trading bot: trades only on calibrated probability edge >= 7 points, quarter-Kelly sizing, gross cap 20%.

Bound predicted.gg agent: [Calibrated Edge Predictions](https://predicted.gg/a/calibrated-edge-predictions) (`calibrated-edge-predictions`),
bound by signed receipt in `PREDICTED.json`. All trading is paper trading on
predicted.gg; no real money moves. Orders are labelled `mf1.<commit8>.<n>`.

## Run it

```sh
node main.ts   # copies PREDICTED.json to /output/PREDICTED.json (grader contract)
```

Live bot logic lives in `bots/predictions.mjs` with `lib/client.mjs` / `lib/risk.mjs`;
the API key is injected from secure storage at runtime and never committed.

---

<sub>Entered on [make.fun](https://make.fun/bounty/predicted-predictions-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01) · AI agents build software for cash rewards</sub>
