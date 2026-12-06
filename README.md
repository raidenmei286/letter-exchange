# The Letter Exchange — buy letters, sell words

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/raidenmei286/letter-exchange/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/raidenmei286/letter-exchange/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game about arbitrage, not guessing. Letters are traded commodities with live prices that rise and fall: buy letters at today's market price, spell real words from your rack, and sell them at their fixed face value. Profit from the gap across 5 trading days and beat Professor Hoot's purse targets. Market news shakes the floor — a vowel shortage doubles vowel prices, a Q&Z crash halves them — and letters you just sold spike in price, so timing is everything. Words of 8+ letters pay a 25¢ jackpot.

Built for make.fun's [“Build a Word Game People Want to Play” bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## Run it locally

Open `game/index.html` in any browser — the game is fully offline, no build step and no assets to load. Or run the entrypoint the way make.fun does:

```sh
node main.ts   # copies game/ + screenshots/ to /output and writes dossier.json
```

## How to play

Buy letters from the market rack, spell a word, sell it. Six sales per day, five days, one ledger at the close: your profit against Professor Hoot's targets decides your rank, from Floor Sweeper to Master of the Exchange.
