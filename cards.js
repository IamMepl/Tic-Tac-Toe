// ---------- SuperCard mode, cards and streak reactions ----------
const ROUNDS = 3;
const GACHA_EVERY = 3;   // turns each player takes before drawing a card
const SLOTS = 2;
const CARDS = {
  remove: { icon: '🧽', name: 'Erase', text: 'Remove one opponent mark. Uses your turn.' },
  double: { icon: '✌️', name: 'Double', text: 'Place two marks this turn.' },
  block:  { icon: '🚧', name: 'Block', text: 'Cross out an empty cell for this round. Uses your turn.' },
  steal:  { icon: '🪄', name: 'Steal', text: 'Turn an opponent mark into yours. Uses your turn.' }
};

let gameMode = 'classic';
let match = null;              // null in Classic mode
let hands = { X: [], O: [] };
let turns = { X: 0, O: 0 };
let gachaDone = 0;
let cardUsed = false;          // one card per turn
let targeting = null;          // index of the card waiting for a cell
let extraMoves = 0;

const isSuper = () => match !== null;

// ----- Match -----
function newMatch() {
  if (gameMode !== 'ultimate') { match = null; return; }
  const sizes = Object.keys(WIN_LENGTHS).map(Number).sort(() => Math.random() - 0.5);
  match = { sizes: sizes.slice(0, ROUNDS), round: 0, wins: { X: 0, O: 0 }, over: false };
  hands = { X: [], O: [] };    // cards carry over between rounds, not between matches
}

function resetRound() {
  turns = { X: 0, O: 0 };
  gachaDone = 0;
  cardUsed = false;
  targeting = null;
  extraMoves = 0;
  $('gacha').classList.add('hidden');
  $('rps').classList.add('hidden');
  $('banner').classList.add('hidden');
  $('notice').classList.add('hidden');
  document.querySelectorAll('.flying').forEach((card) => card.remove());
}

function currentSize() {
  if (!isSuper()) return Number(boardSizeSelect.value);
  return match.sizes[match.round] ?? randomItem(Object.keys(WIN_LENGTHS).map(Number));
}

function finishRound(result) {
  if (!isSuper()) return;
  if (result === 'win') match.wins.X++;
  if (result === 'lose') match.wins.O++;
  match.round++;
  const { X, O } = match.wins;
  // after the last round, a tie goes to extra rounds
  match.over = (match.round >= ROUNDS && X !== O) || Math.max(X, O) > ROUNDS / 2;
  if (match.over) turnInfo.innerText = X > O ? 'You Win the Match! 🏆' : 'Computer Wins the Match!';
  commentOnMatch(result);
  renderCards();

  // give the player a moment to read before the button shows up
  endButtons.classList.add('hidden');
  pending = later(() => endButtons.classList.remove('hidden'), 1500);
}

const MATCH_LINES = {
  botWins: ['The match is mine. {s}.', 'I take the match, {s}. Good game.'],
  playerWins: ['You take the match, {s}. Well played.', '{s}... the match is yours. Rematch?'],
  botAhead: ['I lead {s}.', '{s} to me. Catch up if you can.'],
  playerAhead: ['You lead {s}. Not for long.', '{s} to you. I am not done.'],
  level: ['{s}. Still anyone\'s match.', 'We are level at {s}.']
};

function commentOnMatch(result) {
  const { X, O } = match.wins;
  let key = X === O ? 'level' : X > O ? 'playerAhead' : 'botAhead';
  if (match.over) key = X > O ? 'playerWins' : 'botWins';
  // a winning streak keeps its own line between rounds
  else if (result !== 'draw' && streakReaction()) return;
  const moods = { botWins: 'happy', playerWins: 'sad', botAhead: 'smug', playerAhead: 'sad', level: 'neutral' };
  const score = `${Math.max(X, O)}-${Math.min(X, O)}`;
  say(randomItem(MATCH_LINES[key]).replace('{s}', score), streakReaction()?.mood ?? moods[key]);
}

// ----- Display -----
const CARD_BACK = `<svg viewBox="0 0 30 42" width="28" height="39" aria-hidden="true">
  <path d="M4 2 Q16 1 27 3 Q29 20 27 39 Q15 41 3 39 Q1 22 4 2 Z" fill="#2e3a8c" stroke="#222" stroke-width="2" stroke-linejoin="round"/>
  <path d="M9 14 L21 28 M21 14 L9 28" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

function showHint(name) {
  $('cardHint').innerText = CARDS[name].text;
  $('cardHint').classList.remove('hidden');
}

function renderCards() {
  ['scoreboard', 'resetScore'].forEach((id) => $(id).classList.toggle('hidden', isSuper()));
  ['matchInfo', 'hand', 'botCards'].forEach((id) => $(id).classList.toggle('hidden', !isSuper()));
  if (!isSuper() || targeting === null && !extraMoves) $('cardHint').classList.add('hidden');
  $('rematchButton').innerText = !isSuper() ? 'Rematch' : match.over ? 'New Match' : 'Next Round';
  if (!isSuper()) return;

  const number = match.over ? match.round : match.round + 1;
  const label = number > ROUNDS ? 'Tie-breaker' : `Round ${number}/${ROUNDS}`;
  $('matchRound').innerText = label;
  $('matchGoal').innerText = `${winLength} in a row`;
  for (const [id, wins] of [['matchYou', match.wins.X], ['matchBot', match.wins.O]]) {
    const box = $(id);
    const before = Number(box.getAttribute('aria-label')) || 0;
    if (before !== wins || !box.hasAttribute('aria-label')) tallyInto(box, wins, wins > before);
  }

  $('botCards').innerHTML = hands.O.map(() => CARD_BACK).join('');
  $('botCards').setAttribute('aria-label', `Computer has ${hands.O.length} cards`);

  const hand = $('hand');
  hand.innerHTML = '';
  for (let i = 0; i < SLOTS; i++) {
    const card = CARDS[hands.X[i]];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    if (card) {
      button.innerHTML = `<b>${card.icon} ${card.name}</b>`;
      button.title = card.text;
      button.disabled = !playerTurn || cardUsed || !targetsFor(hands.X[i], 'X').length;
      button.classList.toggle('selected', targeting === i);
      button.addEventListener('click', () => chooseCard(i));
    } else {
      button.innerHTML = '<small>Empty</small>';
      button.disabled = true;
    }
    hand.appendChild(button);
  }

  const targets = targeting === null ? [] : targetsFor(hands.X[targeting], 'X');
  boardSvg.querySelectorAll('.hit').forEach((hit) => {
    hit.classList.toggle('target', targets.some(([r, c]) => hit.id === `cell-${r}-${c}`));
  });
}

// ----- Using cards -----
function targetsFor(card, mark) {
  const cells = [];
  board.forEach((row, r) => row.forEach((value, c) => {
    const wantsEmpty = card === 'block' || card === 'double';
    if (wantsEmpty ? value === '' : value === other(mark)) cells.push([r, c]);
  }));
  // don't allow blocking the very last free cell, or doubling with only one left
  if ((card === 'block' || card === 'double') && cells.length < 2) return [];
  return cells;
}

function chooseCard(index) {
  if (!playerTurn || cardUsed) return;
  sounds.click();
  const name = hands.X[index];
  if (name === 'double') {
    hands.X.splice(index, 1);
    cardUsed = true;
    extraMoves = 1;
    targeting = null;
    turnInfo.innerText = 'Your Turn: place 2 marks';
    say(['Two moves? Really?', 'Hey, that is a lot.'], 'surprised');
    playerTurn = false;                 // short pause while the card is shown
    clearInterval(timer);
    announce('You', 'double');
    drawEffect('double');
    pending = later(() => {
      playerTurn = true;
      renderCards();
      resumeTimer();
    }, 1500);
  } else {
    targeting = targeting === index ? null : index;
    turnInfo.innerText = targeting === null ? 'Your Turn' : 'Pick a cell (tap the card again to cancel)';
  }
  renderCards();
  if (name === 'double' || targeting !== null) showHint(name);
}

function setCell(r, c, value) {
  $(`mark-${r}-${c}`)?.remove();
  const cell = $(`cell-${r}-${c}`);
  board[r][c] = value;
  cell.classList.toggle('filled', value !== '');
  const name = value === '#' ? 'blocked' : value || 'empty';
  cell.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, ${name}`);
  if (value === 'X' || value === 'O') drawMark(r, c, value);
  if (value === '#') drawBlock(r, c);
}

function drawBlock(r, c) {
  const x = c * 100;
  const y = r * 100;
  const group = svgEl('g', { id: `mark-${r}-${c}` });
  const d = `M ${x + 18} ${y + 30} L ${x + 45} ${y + 20} L ${x + 25} ${y + 62} L ${x + 75} ${y + 25} `
    + `L ${x + 35} ${y + 80} L ${x + 82} ${y + 45} L ${x + 62} ${y + 80} L ${x + 82} ${y + 72}`;
  group.appendChild(inkPath(d, 'blocked', 4 * Number(boardSvg.dataset.unit)));
  boardSvg.appendChild(group);
}

// Applies a card to a cell. Returns true if that ended the round.
function applyCard(card, r, c, mark) {
  setCell(r, c, card === 'block' ? '#' : card === 'steal' ? mark : '');
  sounds.click();
  if (card === 'steal') {
    const line = findWin(r, c, mark);
    if (line) { winRound(mark, line); return true; }
  }
  if (!emptyCells().length) { endGame('Draw!', 'draw', LINES.draw, 'happy'); return true; }
  return false;
}

// Returns true if the click was used by a card
function useCardOnCell(r, c) {
  if (targeting === null) return false;
  const card = hands.X[targeting];
  if (!targetsFor(card, 'X').some(([tr, tc]) => tr === r && tc === c)) return true;
  hands.X.splice(targeting, 1);
  targeting = null;
  cardUsed = true;
  playerTurn = false;
  clearInterval(timer);
  say(card === 'block' ? ['Blocking cells now?', 'Hmm, a wall.'] : ['Hey! That was mine.', 'Rude.'], 'surprised');
  renderCards();
  playCard(card, 'You', r, c, 'X', () => afterTurn('X'));
  return true;
}

// ----- Computer's cards -----
// Plays at most one card. Returns true if that was the computer's whole turn.
function computerCard(level) {
  if (!isSuper() || !hands.O.length || findWinningMove('O')) return false;
  const threats = () => emptyCells().filter(([r, c]) => wouldWin(r, c, 'X')).length;
  const trial = (cell, value, test) => {
    const [r, c] = cell;
    const before = board[r][c];
    board[r][c] = value;
    const result = test();
    board[r][c] = before;
    return result;
  };
  const worth = ([r, c]) => scoreCell(r, c, 'X') + scoreCell(r, c, 'O');
  let pick = null;

  // 1. a card that wins right now or with two marks
  for (const card of hands.O) {
    if (card === 'steal') {
      const cell = targetsFor(card, 'O').find(([r, c]) => {
        board[r][c] = 'O';
        const wins = findWin(r, c, 'O') !== null;
        board[r][c] = 'X';
        return wins;
      });
      if (cell) pick = { card, cell };
    }
    if (card === 'double' && targetsFor(card, 'O').some((cell) =>
      trial(cell, 'O', () => Boolean(findWinningMove('O'))))) pick = { card };
    if (pick) break;
  }

  // 2. two threats can't be stopped with one mark: use a card that stops them all
  if (!pick && threats() >= 2) {
    if (hands.O.includes('double')) pick = { card: 'double' };
    for (const card of hands.O.filter((name) => name !== 'double')) {
      if (pick) break;
      const value = card === 'block' ? '#' : card === 'steal' ? 'O' : '';
      const cell = targetsFor(card, 'O').find((target) => trial(target, value, () => threats() === 0));
      if (cell) pick = { card, cell };
    }
  }

  // 3. otherwise, only now and then, and never while you are about to win
  if (!pick && threats() === 0 && Math.random() < (hands.O.length === SLOTS ? 0.25 : 0.1)) {
    const card = hands.O.find((name) => name !== 'double' && targetsFor(name, 'O').length);
    if (card) {
      const targets = targetsFor(card, 'O');
      const cell = level === 'easy'
        ? randomItem(targets)
        : targets.reduce((best, target) => (worth(target) > worth(best) ? target : best));
      pick = { card, cell };
    }
  }
  if (!pick) return false;

  hands.O.splice(hands.O.indexOf(pick.card), 1);
  cardUsed = true;
  say(`I use ${CARDS[pick.card].icon} ${CARDS[pick.card].name}!`, 'smug');
  if (pick.card === 'double') {
    extraMoves = 1;
    renderCards();
    announce('Bot', 'double');
    drawEffect('double');
    return false;
  }
  renderCards();
  playCard(pick.card, 'Bot', ...pick.cell, 'O', () => {
    pending = later(() => afterTurn('O'), 500);
  });
  return true;
}

// Calls show(seconds left) every second, then done()
function countDown(seconds, show, done) {
  show(seconds);
  pending = later(() => {
    if (seconds > 1) countDown(seconds - 1, show, done);
    else done();
  }, 1000);
}

// ----- Dealing and card effects -----
let dealtSlot = null;     // where the player's new card goes (null = skipped)
let noticeTimer = null;

function flyingCard(html, kind, offset) {
  const card = document.createElement('div');
  card.className = `flying ${kind}`;
  card.innerHTML = html;
  card.style.setProperty('--x', `${offset}px`);
  document.body.appendChild(card);
  return card;
}

// Both new cards appear in the middle of the screen, then fly to their owners together
function dealCards(botGotOne, done) {
  const deals = [];
  if (dealtSlot !== null) {
    const info = CARDS[hands.X[dealtSlot]];
    deals.push([flyingCard(`<span>${info.icon}</span>${info.name}<small>You</small>`, 'mine', -55),
      $('hand').children[dealtSlot]]);
  }
  if (botGotOne) deals.push([flyingCard(`${CARD_BACK}<small>Bot</small>`, 'theirs', 55), $('botCards')]);
  if (!deals.length) { done(); return; }

  sounds.click();
  pending = later(() => {
    deals.forEach(([card, target]) => {
      const box = target.getBoundingClientRect();
      card.style.left = `${box.left + box.width / 2}px`;
      card.style.top = `${box.top + box.height / 2}px`;
      card.style.setProperty('--x', '0px');
      card.classList.add('away');
    });
    pending = later(() => {
      deals.forEach(([card]) => card.remove());
      sounds.click();
      done();
    }, 700);
  }, 900);
}

function announce(who, card) {
  clearTimeout(noticeTimer);
  $('notice').innerHTML = `<span>${CARDS[card].icon}</span>${who} used <b>${CARDS[card].name}</b>!`;
  $('notice').classList.remove('hidden');
  noticeTimer = later(() => {
    $('notice').classList.add('hidden');
    clearEffects();
  }, 1500);
}

const clearEffects = () => boardSvg.querySelectorAll('.fx').forEach((node) => node.remove());

// Doodle drawn on the board so the other side sees what the card does
function drawEffect(card, r, c) {
  const size = boardSize * 100;
  const unit = Number(boardSvg.dataset.unit);
  const group = svgEl('g', { class: 'fx' });
  const emoji = (text, x, y, cls) => {
    const node = svgEl('text', { x, y, class: cls, 'font-size': 56, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    node.textContent = text;
    group.appendChild(node);
  };
  const ring = (cx, cy, radius, cls, delay) => {
    const d = `M ${cx - radius} ${cy} C ${cx - radius} ${cy - radius * 1.3} ${cx + radius} ${cy - radius * 1.2} ${cx + radius} ${cy} `
      + `C ${cx + radius} ${cy + radius * 1.25} ${cx - radius * 0.9} ${cy + radius * 1.3} ${cx - radius * 1.05} ${cy - radius * 0.2}`;
    group.appendChild(inkPath(d, cls, 5 * unit, delay));
  };

  if (card === 'double') {
    ring(size / 2, size / 2, size * 0.3, 'fx-ink pulse', 0);
    ring(size / 2, size / 2, size * 0.4, 'fx-ink pulse', 0.25);
    emoji('✌️', size / 2, size / 2, 'fx-pop');
  } else {
    const x = c * 100 + 50;
    const y = r * 100 + 50;
    ring(x, y, 46, 'fx-ink', 0);
    if (card === 'remove') {
      emoji('🧽', x, y, 'fx-scrub');
      $(`mark-${r}-${c}`)?.classList.add('fading');
    }
    if (card === 'steal') {
      emoji('🪄', x + 18, y - 14, 'fx-wave');
      [[-32, -30], [30, 28], [-28, 30]].forEach(([dx, dy]) => emoji('✨', x + dx, y + dy, 'fx-spark'));
      $(`mark-${r}-${c}`)?.classList.add('fading');
    }
    if (card === 'block') {
      drawBlock(r, c);                              // the scribble is the effect itself
      group.appendChild($(`mark-${r}-${c}`));
    }
  }
  boardSvg.appendChild(group);
}

// Show the card, then change the board once the animation has been seen
function playCard(card, who, r, c, mark, done) {
  announce(who, card);
  drawEffect(card, r, c);
  sounds.reelTick(0.8);
  pending = later(() => {
    clearEffects();
    if (applyCard(card, r, c, mark)) return;
    if (card === 'block') $(`mark-${r}-${c}`).querySelector('.ink').classList.add('done');
    renderCards();
    done();
  }, 1500);
}

// ----- Gacha -----
function afterTurn(mark) {
  turns[mark]++;
  const due = Math.floor(Math.min(turns.X, turns.O) / GACHA_EVERY);
  const next = mark === 'X' ? beginComputerTurn : beginPlayerTurn;
  if (!isSuper() || due <= gachaDone) { next(); return; }

  gachaDone = due;
  playerTurn = false;
  clearInterval(timer);            // no time pressure while choosing
  renderCards();
  // let the last mark land, announce, then fade the gacha in
  pending = later(() => {
    $('banner').classList.remove('hidden');
    sounds.draw();
    pending = later(() => {
      $('banner').classList.add('hidden');
      showGacha(randomItem(Object.keys(CARDS)), () => {
        dealCards(computerDraw(), () => { renderCards(); next(); });
      });
    }, 1100);
  }, 600);
}

function computerDraw() {
  const card = randomItem(Object.keys(CARDS));
  let slot = null;
  if (hands.O.length < SLOTS) slot = hands.O.push(card) - 1;
  else if (!hands.O.includes(card) && Math.random() < 0.5) {
    slot = Math.floor(Math.random() * SLOTS);
    hands.O[slot] = card;
  }
  return slot !== null;
}

function showGacha(name, done) {
  const card = CARDS[name];
  $('gachaCard').innerHTML = `<b>${card.name}</b><p>${card.text}</p>`;
  const actions = $('gachaActions');
  actions.innerHTML = '';
  $('gachaCard').classList.add('waiting');
  let finished = false;
  dealtSlot = null;
  let autoPick = () => {};
  $('gachaTimer').innerText = '';
  const add = (label, action) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.innerText = label;
    const choose = () => {
      if (finished) return;
      finished = true;
      clearTimeout(pending);
      action();
      sounds.click();
      $('gacha').classList.add('hidden');
      done();
    };
    button.addEventListener('click', choose);
    actions.appendChild(button);
    return choose;
  };
  if (hands.X.length < SLOTS) {
    autoPick = add('Take it', () => { dealtSlot = hands.X.push(name) - 1; });
  } else {
    hands.X.forEach((old, i) => add(`Replace ${CARDS[old].name}`, () => { hands.X[i] = name; dealtSlot = i; }));
    autoPick = add('Skip', () => {});       // never throws away a card by itself
  }
  $('gacha').classList.remove('hidden');
  spinReel(name, () => {
    $('gachaCard').classList.remove('waiting');
    actions.classList.remove('waiting');
    sounds.win();
    actions.firstChild.focus();
    const word = hands.X.length < SLOTS ? 'Taking it' : 'Skipping';
    countDown(3, (n) => { $('gachaTimer').innerText = `${word} in ${n}...`; }, autoPick);
  });
  actions.classList.add('waiting');
}

// Cards slide from right to left and slow down until the winner sits in the white box
const REEL_STEP = 84;       // card width + gap, matches style.css
const REEL_WINNER = 24;     // position of the winning card in the strip
const REEL_TIME = 3200;     // ms

function spinReel(winner, done) {
  const strip = $('reelStrip');
  const names = Object.keys(CARDS);
  strip.innerHTML = Array.from({ length: REEL_WINNER + 4 }, (_, i) => {
    const card = CARDS[i === REEL_WINNER ? winner : randomItem(names)];
    return `<div class="reel-card"><span>${card.icon}</span>${card.name}</div>`;
  }).join('');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = reduced ? 1 : REEL_TIME;
  const start = performance.now();
  let lastIndex = 0;

  function frame(now) {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const position = REEL_WINNER * REEL_STEP * (1 - (1 - t) ** 3);
    strip.style.transform = `translateX(${-position}px)`;
    const index = Math.round(position / REEL_STEP);
    if (index !== lastIndex) {
      lastIndex = index;
      sounds.reelTick(index / REEL_WINNER);
    }
    if (t < 1) requestAnimationFrame(frame);
    else done();
  }
  strip.style.transform = 'translateX(0)';
  requestAnimationFrame(frame);
}

// ----- Rock paper scissors: the winner moves first -----
const HANDS = {
  rock: { icon: '✊', beats: 'scissors' },
  paper: { icon: '✋', beats: 'rock' },
  scissors: { icon: '✌️', beats: 'paper' }
};
const rpsButtons = () => [...$('rpsChoices').querySelectorAll('button')];

function playRps() {
  playerTurn = false;
  turnInfo.innerText = 'Rock, paper, scissors!';
  renderCards();
  askHand('Pick your hand');
  $('rps').classList.remove('hidden');
  rpsButtons()[0].focus();
}

function askHand(message) {
  $('rpsYou').innerText = $('rpsBot').innerText = HANDS.rock.icon;
  $('rpsResult').innerText = message;
  rpsButtons().forEach((button) => { button.disabled = false; });
  countDown(10, (n) => { $('rpsTimer').innerText = `${n}s to choose`; },
    () => throwHand(randomItem(Object.keys(HANDS))));
}

function throwHand(mine) {
  clearTimeout(pending);
  $('rpsTimer').innerText = '';
  rpsButtons().forEach((button) => { button.disabled = true; });
  const theirs = randomItem(Object.keys(HANDS));    // picked without looking at yours
  $('rpsYou').innerText = $('rpsBot').innerText = HANDS.rock.icon;
  let count = 3;

  (function countdown() {
    if (count > 0) {
      $('rpsResult').innerText = `${count--}...`;
      $('rpsHands').classList.remove('shake');
      void $('rpsHands').offsetWidth;             // restart the shake
      $('rpsHands').classList.add('shake');
      sounds.tick();
      pending = later(countdown, 450);
      return;
    }
    $('rpsHands').classList.remove('shake');
    $('rpsYou').innerText = HANDS[mine].icon;
    $('rpsBot').innerText = HANDS[theirs].icon;
    playTone(440, 0.15);                         // pop
    pending = later(() => settleRps(mine, theirs), 500);
  })();
}

function settleRps(mine, theirs) {
  if (mine === theirs) {
    $('rpsResult').innerText = 'Tie! Again...';
    sounds.draw();
    pending = later(() => askHand('Pick your hand'), 1200);
    return;
  }
  const playerWins = HANDS[mine].beats === theirs;
  $('rpsResult').innerText = playerWins ? 'You go first!' : 'Bot goes first!';
  sounds[playerWins ? 'win' : 'lose']();
  pending = later(() => {
    $('rps').classList.add('hidden');
    if (playerWins) {
      say(['Fine, you start.', 'Lucky hand. Go ahead.'], 'sad');
      beginPlayerTurn();
    } else {
      say(['I go first.', 'My hand wins. My move.'], 'smug');
      beginComputerTurn();
    }
  }, 1400);
}

rpsButtons().forEach((button) => button.addEventListener('click', () => throwHand(button.dataset.hand)));

// ----- Streak reactions -----
const STREAK_KEY = 'ticTacToeStreak';
let streak = 0;   // above 0: computer is winning in a row, below 0: you are
try { streak = Number(localStorage.getItem(STREAK_KEY)) || 0; } catch (error) { /* no storage */ }

const STREAKS = {
  computer2: { mood: 'smug', lines: ['Two in a row. Easy.', 'Again? I am good at this.'] },
  computer3: { mood: 'proud', lines: ['{n} wins in a row! Bow to me.', '{n} straight. Do you want a tip?'] },
  player2: { mood: 'sad', lines: ['Twice in a row...', 'Hey, stop that.'] },
  player3: { mood: 'angry', lines: ['{n} in a row?! Now I am serious.', 'This is not happening. {n} losses!'] }
};

function streakReaction() {
  const n = Math.abs(streak);
  if (n < 2) return null;
  return STREAKS[`${streak > 0 ? 'computer' : 'player'}${Math.min(n, 3)}`];
}

const restingMood = () => streakReaction()?.mood ?? 'neutral';

function updateStreak(result) {
  if (result === 'win') streak = Math.min(streak, 0) - 1;
  else if (result === 'lose') streak = Math.max(streak, 0) + 1;
  else streak = 0;
  try { localStorage.setItem(STREAK_KEY, String(streak)); } catch (error) { /* no storage */ }
}

function sayStreak(fallbackLines, fallbackMood) {
  const reaction = streakReaction();
  if (!reaction) say(fallbackLines, fallbackMood);
  else say(randomItem(reaction.lines).replace('{n}', Math.abs(streak)), reaction.mood);
}

function resetStreak() {
  streak = 0;
  try { localStorage.removeItem(STREAK_KEY); } catch (error) { /* no storage */ }
  setMood('neutral');
}

// ----- Lobby -----
function openSetup(mode) {
  gameMode = mode;
  const ultimate = mode === 'ultimate';
  $('modeTitle').innerText = ultimate ? 'Ultimate' : 'Classic';
  [boardSizeSelect, firstPlayerSelect].forEach((select) => {
    select.classList.toggle('hidden', ultimate);
    document.querySelector(`label[for="${select.id}"]`).classList.toggle('hidden', ultimate);
  });
  if (ultimate) ruleText.innerText = '3 rounds, random boards. A card every 3 turns.';
  else updateRuleText();
  sounds.click();
  showScreen(homeScreen);
}

$('classicButton').addEventListener('click', () => openSetup('classic'));
$('ultimateButton').addEventListener('click', () => openSetup('ultimate'));
$('backLobby').addEventListener('click', goHome);
