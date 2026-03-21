'use strict';

// ─── Data ──────────────────────────────────────────────────────────────────

const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const SUITS = ['♠','♥','♦','♣'];
const RED_SUITS = new Set(['♥','♦']);

function cardFaceValue(rank) {
  if (rank === 'A') return 1;
  if (['J','Q','K'].includes(rank)) return 10;
  return parseInt(rank, 10);
}

function rankIndex(rank) {
  return RANKS.indexOf(rank);
}

function buildDeck() {
  return SUITS.flatMap(suit => RANKS.map(rank => ({ rank, suit })));
}

function shuffle(deck) {
  const d = [...deck];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// ─── Combinatorics ─────────────────────────────────────────────────────────

function combinations(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [head, ...tail] = arr;
  return [
    ...combinations(tail, k - 1).map(c => [head, ...c]),
    ...combinations(tail, k),
  ];
}

// ─── Scoring Engine ────────────────────────────────────────────────────────

function countFifteens(cards) {
  let count = 0;
  for (let size = 2; size <= cards.length; size++) {
    for (const combo of combinations(cards, size)) {
      if (combo.reduce((sum, c) => sum + cardFaceValue(c.rank), 0) === 15) {
        count++;
      }
    }
  }
  return count;
}

function countPairs(cards) {
  let count = 0;
  for (const [a, b] of combinations(cards, 2)) {
    if (a.rank === b.rank) count++;
  }
  return count;
}

function scoreRuns(cards) {
  // Check longest run first; once a run length is confirmed, stop.
  for (let size = cards.length; size >= 3; size--) {
    let runCount = 0;
    for (const combo of combinations(cards, size)) {
      const vals = combo.map(c => rankIndex(c.rank)).sort((a, b) => a - b);
      const distinct     = new Set(vals).size === vals.length;
      const consecutive  = vals.every((v, i) => i === 0 || v === vals[i - 1] + 1);
      if (distinct && consecutive) runCount++;
    }
    if (runCount > 0) {
      return { points: runCount * size, count: runCount, length: size };
    }
  }
  return { points: 0, count: 0, length: 0 };
}

function scoreFlush(hand, starter, isCrib) {
  const s = hand[0].suit;
  if (!hand.every(c => c.suit === s)) return 0;
  if (isCrib) {
    // Crib flush requires all 5 cards to match
    return starter.suit === s ? 5 : 0;
  }
  return starter.suit === s ? 5 : 4;
}

function scoreNobs(hand, starter) {
  return hand.some(c => c.rank === 'J' && c.suit === starter.suit) ? 1 : 0;
}

function calculateScore(hand, starter, isCrib = false) {
  const all = [...hand, starter];
  const fifteensCount = countFifteens(all);
  const pairsCount    = countPairs(all);
  const runsResult    = scoreRuns(all);
  const flushPts      = scoreFlush(hand, starter, isCrib);
  const nobsPts       = scoreNobs(hand, starter);

  return {
    fifteens:      fifteensCount * 2,
    pairs:         pairsCount * 2,
    runs:          runsResult.points,
    flush:         flushPts,
    nobs:          nobsPts,
    total:         fifteensCount * 2 + pairsCount * 2 + runsResult.points + flushPts + nobsPts,
    fifteensCount,
    pairsCount,
    runsCount:     runsResult.count,
    runsLength:    runsResult.length,
  };
}

// ─── Insults & Praise ──────────────────────────────────────────────────────

const MISS_INSULTS = [
  n => `You missed ${n} point${n !== 1 ? 's' : ''}. Did you count on your fingers? Try your toes next time.`,
  _  => `My grandmother scores higher, and she thinks cribbage is a type of vegetable.`,
  n  => `Off by ${n}. Those points aren't going to count themselves — and apparently, neither are you.`,
  n  => `Congratulations on finding some of the points. The other ${n} have filed a missing persons report.`,
  _  => `A goldfish has a 3-second memory and still would have done better.`,
  n  => `Off by ${n}. Are you perhaps thinking of a different game?`,
  n  => `Close! If by "close" you mean "wrong by ${n}."`,
  _  => `Please, for the love of the game, don't play this for money.`,
  n  => `You found the obvious points. The other ${n} require counting, which appears to be the issue.`,
  _  => `I've seen better arithmetic from a toddler at their first birthday party.`,
  n  => `Missing ${n} point${n !== 1 ? 's' : ''}? Were you distracted by something shiny?`,
  _  => `That score would get you laughed out of a retirement home cribbage club.`,
  _  => `Maybe cribbage just isn't your game. Have you considered Go Fish?`,
  n  => `${n} point${n !== 1 ? 's' : ''} missed. Even the cut card is embarrassed for you.`,
  n  => `Off by ${n}. I'd say keep trying, but I'm not sure it's helping.`,
];

const OVER_INSULTS = [
  n => `You invented ${n} imaginary point${n !== 1 ? 's' : ''}. This isn't fantasy cribbage.`,
  n => `Overcounted by ${n}. Those points don't exist. They never existed.`,
  n => `Where did those ${n} extra point${n !== 1 ? 's' : ''} come from? Are you including the table?`,
  n => `I admire your optimism — ${n} of those points were pure fiction.`,
  n => `Overcounted by ${n}. Greed is not a scoring category.`,
];

const PRAISE = [
  `Correct! I'm as surprised as you are.`,
  `Well done! Don't let it go to your head.`,
  `That's right. Someone has been practicing.`,
  `Perfect score! Alert the media.`,
  `You got it. Color me grudgingly impressed.`,
  `Correct! Even a broken clock is right twice a day — this is your moment.`,
  `Spot on. You may continue to exist in my good graces.`,
  `Right! Against all odds, you counted a cribbage hand.`,
];

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Rendering ─────────────────────────────────────────────────────────────

function renderCard(card) {
  const div = document.createElement('div');
  div.className = `card ${RED_SUITS.has(card.suit) ? 'red' : 'black'}`;
  div.innerHTML = `
    <div class="corner top-left">
      <span class="rank">${card.rank}</span>
      <span class="suit">${card.suit}</span>
    </div>
    <div class="center-pip">${card.suit}</div>
    <div class="corner bottom-right">
      <span class="rank">${card.rank}</span>
      <span class="suit">${card.suit}</span>
    </div>
  `;
  return div;
}

function buildBreakdownHTML(score) {
  const lines = [];

  if (score.fifteens > 0) {
    lines.push([
      `${score.fifteensCount} fifteen${score.fifteensCount !== 1 ? 's' : ''}`,
      `<strong>${score.fifteens} pts</strong>`,
    ]);
  }
  if (score.pairs > 0) {
    const label = score.pairsCount === 1 ? 'pair' : score.pairsCount === 3 ? 'pair royal' : score.pairsCount === 6 ? 'double pair royal' : `${score.pairsCount} pairs`;
    lines.push([label, `<strong>${score.pairs} pts</strong>`]);
  }
  if (score.runs > 0) {
    const prefix = score.runsCount > 1 ? `${score.runsCount}× ` : '';
    lines.push([`${prefix}run of ${score.runsLength}`, `<strong>${score.runs} pts</strong>`]);
  }
  if (score.flush > 0) {
    lines.push([`${score.flush}-card flush`, `<strong>${score.flush} pts</strong>`]);
  }
  if (score.nobs > 0) {
    lines.push([`nobs (jack matches starter)`, `<strong>1 pt</strong>`]);
  }

  if (lines.length === 0) {
    return `<div class="breakdown-line">No scoring combinations — this hand scores <strong>0</strong></div>`;
  }

  const rows = lines.map(([desc, pts]) =>
    `<div class="breakdown-line"><span>${desc}</span>${pts}</div>`
  ).join('');
  const total = `<div class="breakdown-line breakdown-total"><span>Total</span><strong>${score.total} pts</strong></div>`;
  return rows + total;
}

// ─── Session Stats ─────────────────────────────────────────────────────────

const session = { streak: 0, pointsMissed: 0 };

function updateStats(correct, diff) {
  if (correct) {
    session.streak++;
  } else {
    session.streak = 0;
    session.pointsMissed += Math.abs(diff);
  }
  ['statStreak', 'statMissed'].forEach(id => {
    const el = document.getElementById(id);
    el.textContent = id === 'statStreak' ? session.streak : session.pointsMissed;
    el.classList.remove('bump');
    void el.offsetWidth; // force reflow to restart animation
    el.classList.add('bump');
    el.addEventListener('transitionend', () => el.classList.remove('bump'), { once: true });
  });
}

// ─── Game State ────────────────────────────────────────────────────────────

let currentGame = null;

function newHand() {
  const isCrib = document.getElementById('cribMode').checked;
  const deck   = shuffle(buildDeck());

  currentGame = {
    hand:    deck.slice(0, 4),
    starter: deck[4],
    isCrib,
  };

  // Render cards
  const handEl    = document.getElementById('handCards');
  const starterEl = document.getElementById('starterCard');

  handEl.innerHTML    = '';
  starterEl.innerHTML = '';

  currentGame.hand.forEach((card, i) => {
    const el = renderCard(card);
    el.style.animationDelay = `${i * 75}ms`;
    handEl.appendChild(el);
  });

  const starterCardEl = renderCard(currentGame.starter);
  starterCardEl.style.animationDelay = `${4 * 75}ms`;
  starterEl.appendChild(starterCardEl);

  document.getElementById('handLabel').textContent = isCrib ? 'Crib' : 'Hand';

  // Reset UI state
  const feedbackArea = document.getElementById('feedbackArea');
  feedbackArea.hidden    = true;
  feedbackArea.className = 'feedback-area';

  const scoreInput = document.getElementById('scoreInput');
  scoreInput.value    = '';
  scoreInput.disabled = false;

  document.getElementById('submitBtn').disabled = false;
  scoreInput.focus();
}

function submitGuess() {
  if (!currentGame) return;

  const input = document.getElementById('scoreInput');
  const raw   = input.value.trim();

  if (raw === '' || isNaN(parseInt(raw, 10))) {
    input.focus();
    return;
  }

  const guess  = parseInt(raw, 10);
  const score  = calculateScore(currentGame.hand, currentGame.starter, currentGame.isCrib);
  const diff   = guess - score.total;  // positive = overcounted, negative = undercounted

  // Lock input
  input.disabled = true;
  document.getElementById('submitBtn').disabled = true;

  // Build verdict
  let verdictHTML  = '';
  let feedbackClass = 'feedback-area ';

  updateStats(diff === 0, diff);

  if (diff === 0) {
    verdictHTML = `
      <div class="correct-badge">✓ Correct!</div>
      <div class="insult correct">${pickRandom(PRAISE)}</div>
    `;
    feedbackClass += 'feedback-correct';
  } else {
    const insult = diff > 0
      ? pickRandom(OVER_INSULTS)(diff)
      : pickRandom(MISS_INSULTS)(Math.abs(diff));

    verdictHTML = `
      <div class="wrong-badge">✗ Wrong</div>
      <div class="insult wrong">${insult}</div>
      <div class="score-reveal">
        You said <span class="guessed">${guess}</span>
        &nbsp;—&nbsp;
        Correct score: <span class="correct-score">${score.total}</span>
      </div>
    `;
    feedbackClass += 'feedback-wrong';
  }

  document.getElementById('verdict').innerHTML   = verdictHTML;
  document.getElementById('breakdown').innerHTML = buildBreakdownHTML(score);

  const feedbackArea = document.getElementById('feedbackArea');
  feedbackArea.className = feedbackClass;
  feedbackArea.hidden    = false;
}

// ─── Init ──────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  newHand();

  document.getElementById('submitBtn').addEventListener('click', submitGuess);
  document.getElementById('newHandBtn').addEventListener('click', newHand);
  document.getElementById('cribMode').addEventListener('change', newHand);
  document.getElementById('scoreInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') submitGuess();
  });

  const tipsBtn   = document.getElementById('tipsBtn');
  const tipsPanel = document.getElementById('tipsPanel');
  tipsBtn.addEventListener('click', () => {
    const open = tipsPanel.hidden;
    tipsPanel.hidden = !open;
    tipsBtn.setAttribute('aria-expanded', String(open));
  });
});
