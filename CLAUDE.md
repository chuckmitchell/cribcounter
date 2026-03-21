# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
Test

## Project Overview

A browser-based web app to practice counting cribbage hand scores. Built with plain HTML, CSS, and vanilla JavaScript — no build tools, frameworks, or dependencies.

## Running the App

Open `index.html` directly in a browser. No server required.

For live reload during development:
```
npx serve .
```
or use the Live Server extension in VS Code.

## Architecture

Single-page app with no build step:
- `index.html` — app shell markup
- `style.css` — card game aesthetic (dark felt, vintage casino, Playfair Display font)
- `script.js` — all game logic: deck, scoring engine, insults, DOM rendering

### script.js structure
1. **Data** — `buildDeck()`, `shuffle()`, card value helpers
2. **Scoring engine** — `countFifteens()`, `countPairs()`, `scoreRuns()`, `scoreFlush()`, `scoreNobs()`, `calculateScore()`
3. **Insults & Praise** — `MISS_INSULTS[]`, `OVER_INSULTS[]`, `PRAISE[]`
4. **Rendering** — `renderCard()`, `buildBreakdownHTML()`
5. **Game state** — `newHand()`, `submitGuess()`, DOMContentLoaded init

### Key algorithm: run detection (`scoreRuns`)
Iterates combination sizes from 5 down to 3. For each combo, checks that ranks are both distinct (no pairs) and consecutive. Stops at the first size that yields any runs. Score = runCount × runLength. This correctly handles double runs (e.g. A-2-2-3 → two runs of 3 = 6 pts).

## Cribbage Scoring Rules (reference for logic)

A hand is 4 cards + 1 starter card (cut card). Score all 5 cards together except:
- Flushes: 4-card flush counts only the hand (not starter); 5-card flush counts all 5
- "Nobs": Jack in hand matching starter suit = 1 point

Scoring combinations:
- **Fifteens**: any subset summing to 15 = 2 pts each (Ace=1, face cards=10)
- **Pairs**: two cards of same rank = 2 pts (pair royal = 6, double pair royal = 12)
- **Runs**: 3+ consecutive ranks = 1 pt per card
- **Flush**: 4 cards same suit = 4 pts; 5 cards = 5 pts
- **Nobs**: Jack in hand matching starter suit = 1 pt
