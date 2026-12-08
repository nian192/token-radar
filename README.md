# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/nian192/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/nian192/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar: a ranked board of 178 protocols from a sealed DefiLlama snapshot, each row carrying its own implied value and six concrete farm steps. Implied value = TVL × category multiple (median mcap/TVL of traded protocols in the same category) × growth factor × age factor, with the basis stated on every row. Board, per-protocol detail view, and filter; fully offline, no network requests.

## Run it

```sh
node main.ts
```

It reads the snapshot at `/input/snapshot.json` and writes the ranked board to `/output/board.json`, the dashboard data beside the page, and `/output/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
