# QUORUM

*The Sixth Ballot* is a single-player election game. As Chancellor, choose who stands for each vacant seat. You win if the five new councillors elect your candidate as Doge.

## Play

The first deal picks one of seven people at random as your candidate for Doge. Their portrait appears above the council. The other six form your hand. The five starting councillors stay the same. When Elena is in your hand, she favors younger nominees if she wins a seat.

Tap two cards in your hand or drag them onto the ballot. To change a nomination, tap a played card, drag it back, or drop a replacement on its spot. **Undo** removes the latest nomination first, even if you started on the right.

Hold a card to read it up close, or press **I** with the card focused. Tap a councillor to inspect their preference and any vote they owe. A red seal marks a favor. When both nominees are out, each councillor shows their projected vote and the reason.

Select **Hold ballot** to commit. The longest-serving councillor votes before retiring. The winner takes that seat and must back the rival they defeated whenever that rival runs again. A favor overrides an ordinary preference.

A councillor abstains when their preference cannot separate the candidates. The older candidate wins a tied tally. After five appointments the last contender faces your candidate in the automatic sixth ballot. Use **Ledger** to review the elections and **Undo** to try another route.

Open **Restart** using the circular arrow to see all seven candidates in order of difficulty. Choose a portrait, then confirm your choice. **Retry** deals the same hand. **Random draw** picks someone other than your current candidate, as does **New candidate** after the sixth ballot. Closing the picker keeps your game intact.

The candidate, completed ballots and unfinished selections save locally on the device. Earlier saves still back Elena. Resuming a ballot in progress skips the deal. The system’s reduced motion setting skips the card animations.

## Candidate difficulty

Tap your candidate’s portrait above the council to see how many routes lead to victory from the opening hand. Each route is a sequence of five nomination pairs. Switching the two cards in a pair has no effect. There are 15 choices for the first pair, then 10, 6, 3 and 1, for 2,700 routes in all.

| Candidate | Difficulty | Winning routes |
| --- | --- | ---: |
| Sofia | Easy | 702 |
| Beatrice | Easy | 537 |
| Elena | Standard | 331 |
| Agnese | Standard | 260 |
| Lorenzo | Hard | 166 |
| Vittore | Expert | 85 |
| Marco | Expert | 80 |

Easy starts at one winning route in six, Standard at one in twelve and Hard at one in twenty-four. Candidates below that last threshold are Expert. These ratings describe how many choices work from the start. Your moves determine the outcome, and the rating stays fixed as you play.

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

- `src/engine/` resolves votes and replays the five pairings without browser APIs. The tests exercise all 2,700 nomination sequences for each of the seven candidates, verify the counts in `difficulty.ts` and check two routes to identical councils with opposite outcomes.
- `src/ui/` renders the board and ledger and stores the choices in `quorum:play:v1`. Keep this key separate from other games on the same origin. Version it when the save format or deal changes incompatibly.
- `src/frame/` uses the shared Vite PWA code from LANDFALL and CINDER. It handles safe areas, standalone sizing, build-specific offline caches and the update prompt. App names and colors live in `vite.config.ts`.
- `public/icon-512.png` is the master icon. The asset script generates the Apple touch, browser and maskable icons and 28 iPhone launch images. The build verifies the manifest links, images and cached assets. DM Sans and Fraunces ship locally with their licenses.

## Publish and install

The Pages workflow runs tests and publishes `dist/` on a push to `main` or a manual run. Use GitHub Actions as the Pages source. All paths are relative so the same build works at `/QUORUM/` or the root of a site.

On iPhone, open the HTTPS site in Safari, choose **Share → Add to Home Screen**, then open the installed game once online. Progress stays on that installation. When an update is ready, select **Load update**. A standalone launch also applies an update that is already waiting.
