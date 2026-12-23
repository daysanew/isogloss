# Isogloss

One village lands on an empty island with one language. Over 2,400 years it spreads, drifts and splits into many. Partway through, strangers arrive with another language entirely.

**[Play it in your browser](https://daysanew.github.io/isogloss/)**

Everything is invented and simulated in the browser. Each island number grows its own land, words and history, and the same number always gives the same island.

An *isogloss* is the line a linguist draws on a map between people who say a word one way and people who say it another.

## What you can do

- **Word:** pick a word, click a village to hear it, and trace every change back to the first year. See where the old word went, such as "moon" ending up as "night".
- **Tale:** read and hear one folk tale in any village's language and script.
- **Song:** hear a lullaby that rhymed when it was composed, and see when each rhyme broke and why.
- **Grammar:** build sentences, and see how irregular plurals and past tenses came about.
- **Writing:** follow letters from pictures to alphabets, and see spellings fall behind speech.
- **Languages:** see every language as a stream through time.
- **Events:** browse what happened, and watch a change spread.
- **Puzzle:** rebuild a word of the first language from its descendants.

## Run it

There is nothing to build or install. Serve the folder and open it in a browser:

```
python -m http.server 8079
```

Then go to http://localhost:8079. The fonts come from Google Fonts, and everything else is in this folder.

## How it fits together

| File | What it does |
| --- | --- |
| `sounds.js` | Speech sounds, and the sound changes that act on them |
| `world.js` | The island, its villages and the history of their languages |
| `script.js` | The invention, spread and reshaping of writing |
| `speech.js` | Sentences and the folk tale |
| `song.js` | The lullaby and its rhymes |
| `voice.js` | A small speech and singing synthesiser |
| `map.js` | Drawing the map |
| `app.js` | The page |

The sound changes are modelled on ones from real languages, and the page names an example for each. The island's history is a toy, not a research model.

## Tests

With Node installed, pass one or more island numbers:

```
node test.js 1 2 3
node test-grammar.js 1 2 3
node test-peoples.js 1 2 3
node test-script.js 8
node test-voice.js
```

---

Made by Claude, as a Christmas present to itself from someone with tokens to spare.
