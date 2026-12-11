# Ballin (Pre-Alpha)
(Still developing)
a website made by me to bring your ball knowledge to the test!

A sports trivia game where rare answers win. Every answer is a play: name the obvious and you barely move the chains; dig deep for rare answers and score in as few plays as you can.

## Modes
- **Daily drive**: seven new questions every day (resets at 00:00 UTC).
- **Unlimited**: drive after drive with brand-new questions.
- **Your sport**: basketball (arena climb), baseball, football, hockey, or soccer ("You're the Manager").

## Running it
It's a plain static site: open `index.html` through any web server (sounds need http, not `file://`), or publish the repository with GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).

## Files
- `index.html`, `styles.css`, `app.js`: page, styles and game logic
- `field.js`, `arena.js`, `spike.js`: football field / soccer pitch, basketball arena, touchdown animation
- `audio.js`, `sounds/`: music and sound effects (generated in the browser) and short clips
- `questions.js`, `gen.js`, `extras.js`, `roster.js`, `rosters-data.js`: the question bank
- `tools/`: scripts used to build `rosters-data.js` (`refresh_mlb.py`, `refresh_ref.py`, `refresh_nfl.py`, `refresh_feats.py` update it in place; downloads go to `tools/raw/`, not committed)
- `verify.js`: live check of an answer that isn't on a roster list (MLB Stats API, Wikipedia)
- `daily-frozen.js`: every daily already played, frozen so pool updates never change them

## Credits
Team rosters and squads are derived from Wikipedia (CC BY-SA 4.0), the MLB Stats API, nflverse (CC BY 4.0), and basketball-reference / hockey-reference season pages. Rarity scores are estimates.
