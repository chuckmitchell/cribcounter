# AGENTS.md

Guidance for AI coding agents working in the `cribcounter` repository.

## Project Overview

A browser-based web app to practice counting cribbage hand scores, hosted at `https://cribcounter.squall.ca` on Squall Lab. Built with plain HTML, CSS, and vanilla JavaScript — no build tools, frameworks, or runtime dependencies.

## Running Locally

Open `index.html` directly in a browser, or run a local static server for live reload:

```sh
npx serve .
```

## Architecture

Single-page static app served by `nginx:alpine`:

- `index.html` — App shell markup (includes Google Tag Manager `GTM-WSK6S5JZ`)
- `style.css` — Card game aesthetic (dark felt, vintage casino, Playfair Display font)
- `script.js` — All game logic: deck, scoring engine, session stats, insults/praise, DOM rendering
- `nginx.conf` — Nginx server config serving `/usr/share/nginx/html` on `:80` and exposing `GET /up` (`200 OK`, `access_log off`)
- `Dockerfile` — Builds minimal `nginx:alpine` image with `curl` for healthchecks and copies only static assets + `nginx.conf`
- `docker-compose.yml` — Squall Lab Portainer GitOps stack definition (`cribcounter` on `proxy_network`)
- `.dockerignore` — Keeps repo metadata, docs, and `memory/` out of the container image

### `script.js` Structure
1. **Data** — `buildDeck()`, `shuffle()`, card value helpers
2. **Scoring engine** — `countFifteens()`, `countPairs()`, `scoreRuns()`, `scoreFlush()`, `scoreNobs()`, `calculateScore()`
3. **Insults & Praise** — `MISS_INSULTS[]`, `OVER_INSULTS[]`, `PRAISE[]`
4. **Rendering** — `renderCard()`, `buildBreakdownHTML()`
5. **Game state & stats** — `newHand()`, `submitGuess()`, session stats bar, `DOMContentLoaded` init

### Key Algorithm: Run Detection (`scoreRuns`)
Iterates combination sizes from 5 down to 3. For each combo, checks that ranks are both distinct (no pairs) and consecutive. Stops at the first size that yields any runs. Score = `runCount × runLength`. This handles double runs (e.g., `A-2-2-3` → two runs of 3 = 6 pts).

## Cribbage Scoring Rules (Reference)

A hand is 4 cards + 1 starter card (cut card). Score all 5 cards together except:
- **Flushes**: 4-card flush counts only the hand (not starter); 5-card flush counts all 5
- **Nobs**: Jack in hand matching starter suit = 1 point

Scoring combinations:
- **Fifteens**: Any subset summing to 15 = 2 pts each (Ace = 1, face cards = 10)
- **Pairs**: Two cards of same rank = 2 pts (pair royal = 6, double pair royal = 12)
- **Runs**: 3+ consecutive ranks = 1 pt per card
- **Flush**: 4 cards same suit = 4 pts; 5 cards = 5 pts
- **Nobs**: Jack in hand matching starter suit = 1 pt

## Deployment (Squall Lab)

- **Repository:** `git@github.com:chuckmitchell/cribcounter.git` (`main`)
- **Host:** `ubuntu-docker` (`192.168.10.251`, Proxmox CT `105`)
- **Portainer Stack:** `cribcounter` (GitOps webhook on push to `main`)
- **Container:** `cribcounter` on external Docker network `proxy_network`
- **Ingress:** `https://cribcounter.squall.ca` → Nginx Proxy Manager (`cribcounter:80`, `*.squall.ca` wildcard SSL) and Cloudflare Tunnel (`squall-ingress`)
- **Healthcheck:** `GET http://localhost/up` (`curl -fsS`, 30s interval)
- **Guardrails:** `mem_limit: 128m`, `json-file` log rotation (`10m` × 3 files), stateless (no host volume mounts or backups required)

Pushing to `main` triggers the Portainer GitOps webhook to rebuild and redeploy the container automatically.
