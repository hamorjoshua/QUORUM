# QUORUM

*The Sixth Ballot* is a single-player election game. As Chancellor, choose who stands for each vacant seat. You win if the five new councillors elect your candidate as Doge.

## Play

The deck contains 24 Venetians. The game picks one of 16 candidates for you to back, deals six of the other candidates into your hand and seats five of the eight starting councillors. Your candidate waits for the final ballot. The circular arrow opens the candidate picker at any time.

Tap two cards in your hand or drag them onto the ballot. To change a nomination, tap a played card, drag it back, or drop a replacement on its spot. **Undo** removes the latest nomination first, even if you started on the right.

Every card shows age at the top left, trade under the name and a district symbol at the bottom right of the portrait. The anchor stands for Harbor, the tower for Arsenal and the dome for Cathedral. Hold a card or press **I** with the card focused to see the full district name. **Help** also shows all three symbols together.

The band at the foot of a card shows the usual voting preference. District colors appear only on the symbols. Tap a councillor to see how many current seats share their trade and district.

Tap **Doge vote** beside your hand to compare your candidate with any remaining rival. Green bands back your candidate and copper bands back the rival. The two names use the same colors. Inspect a card to read the choice in words. Abstentions, retiring councillors and the rival stay plain.

The preview uses the current council and existing favors. Cards in your hand and on the ballot show their preference before they owe anyone a vote. Winning a seat can change their vote. Tap the two names to switch rivals or hide the preview. It ends if the rival takes a seat. The final ballot always shows the actual votes.

With two nominees on the ballot, a separate strip shows each projected vote. Tap a councillor to compare the nominees side by side using that voter’s preference. This also works on the final ballot.

Everyone in a deal has a different initial. A red seal on a councillor shows the initial of the person they owe a vote. For example, a **V** on Sofia means she owes Vittore. When he runs, a line through Sofia’s usual preference shows that the favor decides her vote. The seal disappears if Vittore joins the council.

Select **Hold ballot** to commit. The longest-serving councillor votes before retiring. The winner joins on the right and must back the rival they defeated whenever that rival runs again. The **Final voters** label groups the councillors who stay to elect the Doge. All five starting councillors retire before that vote.

Some preferences depend on the voter or on the rest of the council.

- **Closest age** favors the nominee nearest the councillor’s age. The council card shows the age to match.
- **Home district** favors a nominee whose district symbol matches the councillor’s.
- **More favors** and **Fewer favors** compare how many sitting councillors owe each nominee a vote. Inspect the voter to see both counts. A personal debt still takes priority.
- **Rarer trade** and **Smaller district** compare how many seats each nominee’s trade or district holds.

A councillor abstains when their preference cannot separate the candidates. The older candidate wins a tied tally. After five appointments the last contender faces your candidate in the automatic sixth ballot. Use **Ledger** to review the elections and **Undo** to try another route.

Choose a portrait and confirm to back someone new. **Random draw** picks a different candidate. **New hand** keeps your current candidate and changes both the hand and the starting council. **Retry** repeats the exact deal. Closing the picker leaves your game intact.

A gold crown marks every candidate you’ve successfully backed for Doge. The picker shows how many of the 16 you’ve elected. Tap your candidate’s portrait to see the date of your first win. Undo, retry and new games keep your crowns.

The deal, completed ballots, unfinished selections and crowns save locally on the device. Existing saves keep their original hands, even when a character’s name has changed. A victory still saved from an earlier version earns a crown without a date. Resuming a ballot in progress skips the deal. The system’s reduced motion setting skips the card animations.

## Candidate difficulty

Tap your candidate’s portrait above the council to see how many routes lead to victory from the opening hand. Each route is a sequence of five nomination pairs. Switching the two cards in a pair has no effect. There are 15 choices for the first pair, then 10, 6, 3 and 1, for 2,700 routes in all.

Each candidate has 32 distinct hands in the same difficulty band. Every hand has at least eight opening pairs that can lead to a win. All 505 new deals have at least two possible opponents you can defeat in the final ballot. The seven original deals keep their exact outcomes.

| Difficulty | Candidates | Winning routes allowed per deal |
| --- | --- | ---: |
| Easy | Beatrice, Sofia, Yusuf, Paolo | 450–900 |
| Standard | Elena, Agnese, Giulia, Irene | 225–449 |
| Hard | Lorenzo, Flavia, Hanna, Tomaso | 113–224 |
| Expert | Marco, Vittore, Nico, Ruggero | 45–112 |

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

The development server serves the manifest without registering a worker. To test the installable build, stop the dev server and run the following commands.

```sh
npm test
npm run build
npm run preview
```

Open the preview URL on localhost. After the first online load and service worker activation, reload offline. Try saving one contender, reopening the game, and finishing the ballot.

## Project layout

- `src/engine/` resolves votes and replays the five pairings without browser APIs. The tests verify all 1,382,400 nomination sequences across 512 deals and check two routes to identical councils with opposite outcomes.
- `npm run deals` regenerates `src/engine/catalog.ts` offline. It records the seed and exact win count of each verified deal. The app only needs to shuffle the cards for the chosen seed. The order of the two card lists and the shuffle algorithm determine the meaning of saved seeds.
- `src/ui/` renders the board and ledger. It stores the current game in `quorum:play:v1` and first wins by candidate in `quorum:wins:v1`. Keep both keys separate from other games on the same origin.
- `src/frame/` uses the shared Vite PWA code from LANDFALL and CINDER. It handles safe areas, standalone sizing, build-specific offline caches and the update prompt. App names and colors live in `vite.config.ts`.
- `public/icon-512.png` is the master icon. The asset script generates the Apple touch, browser and maskable icons and 28 iPhone launch images. The build verifies the manifest links, images and cached assets. DM Sans and Fraunces ship locally with their licenses.

## Publish and install

The Pages workflow runs tests and publishes `dist/` on a push to `main` or a manual run. Use GitHub Actions as the Pages source. All paths are relative so the same build works at `/QUORUM/` or the root of a site.

On iPhone, open the HTTPS site in Safari, choose **Share → Add to Home Screen**, then open the installed game once online. Progress stays on that installation. When an update is ready, select **Load update**. A standalone launch also applies an update that is already waiting.
