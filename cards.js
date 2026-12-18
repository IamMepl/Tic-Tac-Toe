// ---------- SuperCard mode, cards and streak reactions ----------
const ROUNDS = 3;
const GACHA_EVERY = 3;   // turns each player takes before drawing a card
const SLOTS = 2;
const CARDS = {
  remove:    { icon: '🧽', name: 'Erase', text: 'Remove one opponent mark. Uses your turn.' },
  double:    { icon: '✌️', name: 'Double', text: 'Place two marks this turn.' },
  block:     { icon: '🚧', name: 'Block', text: 'Cross out an empty cell for this round. Uses your turn.' },
  replace:   { icon: '🪄', name: 'Replace', text: 'Turn an opponent mark into yours. Uses your turn.' },
  sabotage:  { icon: '🕵️', name: 'Sabotage', text: 'Armed in secret. The next mark your opponent places becomes yours.' },
  myturn:    { icon: '⏩', name: 'My Turn', text: 'Use while the opponent is thinking: take their turn.' },
  reset:     { icon: '🔄', name: 'Reset All', text: 'Wipe every mark from the board. Uses your turn.' },
  undo:      { icon: '⏪', name: 'Undo Move', text: 'Rewind the board to before your last turn. You keep your turn.' },
  stealcard: { icon: '🃏', name: 'Steal Card', text: 'Take a card from your opponent. Uses your turn.' }
};

// How often each card shows up in the gacha
const WEIGHTS = { remove: 4, block: 4, replace: 4, sabotage: 2, undo: 2, stealcard: 2, double: 1, myturn: 1, reset: 1 };

function drawCard() {
  const names = Object.keys(WEIGHTS);
  let roll = Math.random() * names.reduce((sum, name) => sum + WEIGHTS[name], 0);
  for (const name of names) {
    roll -= WEIGHTS[name];
    if (roll < 0) return name;
  }
  return names[0];
}

let gameMode = 'classic';
let match = null;              // null in Classic mode
let hands = { X: [], O: [] };
let turns = { X: 0, O: 0 };
let gachaDone = 0;
let cardUsed = false;          // one card per turn
let targeting = null;          // index of the card waiting for a cell
let extraMoves = 0;
let armed = { X: false, O: false };    // Sabotage waiting for the opponent's next mark
let snaps = { X: [], O: [] };          // the board at the start of each of a side's turns
let turnMarks = [];                    // marks placed during the current turn
let botWindow = false;                 // the computer is thinking and can still be interrupted
let reactToken = 0;
let reactTimer = null;
let victoryToken = 0;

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
  armed = { X: false, O: false };
  snaps = { X: [], O: [] };
  turnMarks = [];
  botWindow = false;
  reactToken++;
  victoryToken++;
  clearTimeout(reactTimer);
  $('pick').classList.add('hidden');
  $('victory').classList.add('hidden');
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
  if (match.over) scheduleVictory();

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
    const name = hands.X[i];
    const card = CARDS[name];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    if (card && i === armedIndex('X')) {
      button.innerHTML = `<b>${card.icon} Armed</b>`;
      button.title = 'Waiting for the opponent to place a mark';
      button.classList.add('armed');
      button.disabled = true;
    } else if (card) {
      button.innerHTML = `<b>${card.icon} ${card.name}</b>`;
      button.title = card.text;
      button.disabled = !playable(name);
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
const TARGETED = ['remove', 'block', 'replace'];
const windowOpen = () => isSuper() && botWindow && !playerTurn;     // the computer is still thinking
const armedIndex = (side) => (armed[side] ? hands[side].indexOf('sabotage') : -1);
const snapshot = () => board.map((row) => row.slice());
const differs = (snap) => board.some((row, r) => row.some((value, c) => value !== snap[r][c]));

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

// Could `side` use this card right now, whatever the timing?
function canUse(card, side) {
  switch (card) {
    case 'remove': case 'replace': case 'block': case 'double':
      return targetsFor(card, side).length > 0;
    case 'reset': return board.some((row) => row.some((value) => value === 'X' || value === 'O'));
    case 'undo': return snaps[side].length >= 2 && differs(snaps[side][snaps[side].length - 2]);
    case 'stealcard': return hands[other(side)].length > 0;
    case 'sabotage': return !armed[side];
    default: return false;
  }
}

// Can the player use this card at this moment?
function playable(card) {
  if (card === 'myturn') return windowOpen();
  if (card === 'sabotage') return !armed.X && (windowOpen() || (playerTurn && !cardUsed));
  return playerTurn && !cardUsed && canUse(card, 'X');
}

function chooseCard(index) {
  const name = hands.X[index];
  if (!name || !playable(name)) return;
  sounds.click();

  if (TARGETED.includes(name)) {
    targeting = targeting === index ? null : index;
    turnInfo.innerText = targeting === null ? 'Your Turn' : 'Pick a cell (tap the card again to cancel)';
    renderCards();
    if (targeting !== null) showHint(name);
    return;
  }
  targeting = null;

  if (name === 'sabotage') {
    armed.X = true;
    if (playerTurn) cardUsed = true;          // costs the card for this turn, not the mark
    renderCards();
    showHint('sabotage');
    return;
  }
  hands.X.splice(index, 1);

  if (name === 'myturn') {                    // cancel the computer's turn and take it
    stopTimers();
    hideThinking();
    botWindow = false;
    playerTurn = false;
    say(['Hey! That was my turn!', 'Wait... that was mine.'], 'surprised');
    announce('You', 'myturn');
    drawEffect('myturn');
    renderCards();
    pending = later(() => { clearEffects(); beginPlayerTurn(); }, 1500);
    return;
  }

  cardUsed = true;
  playerTurn = false;
  clearInterval(timer);
  renderCards();
  if (name === 'double') {
    extraMoves = 1;
    turnInfo.innerText = 'Your Turn: place 2 marks';
    say(['Two moves? Really?', 'Hey, that is a lot.'], 'surprised');
    announce('You', 'double');
    drawEffect('double');
    pending = later(() => {
      playerTurn = true;
      renderCards();
      resumeTimer();
    }, 1500);
    showHint('double');
  } else if (name === 'undo') {
    say(['Rewinding?', 'Hey, put that back!'], 'surprised');
    playUndo('X', () => { playerTurn = true; renderCards(); resumeTimer(); });
  } else if (name === 'reset') {
    say(['My board!', 'All of it?!'], 'surprised');
    playReset('X', () => afterTurn('X'));
  } else {
    say(['You took my card?', 'Hey, that is mine!'], 'surprised');
    playStealCard('X', () => afterTurn('X'));
  }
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
  setCell(r, c, card === 'block' ? '#' : card === 'replace' ? mark : '');
  sounds.click();
  if (card === 'replace') {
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

// ----- Cards that act on the whole board or the hands -----
function playReset(side, done) {
  announce(side === 'X' ? 'You' : 'Bot', 'reset');
  drawEffect('reset');
  sounds.reelTick(0.8);
  pending = later(() => {
    clearEffects();
    board.forEach((row, r) => row.forEach((value, c) => {
      if (value === 'X' || value === 'O') setCell(r, c, '');
    }));
    sounds.click();
    renderCards();
    done();
  }, 1500);
}

function playUndo(side, done) {
  const target = snaps[side][snaps[side].length - 2];
  const changed = [];
  board.forEach((row, r) => row.forEach((value, c) => { if (value !== target[r][c]) changed.push([r, c]); }));
  announce(side === 'X' ? 'You' : 'Bot', 'undo');
  drawEffect('undo', 0, 0, changed);
  sounds.reelTick(0.8);
  pending = later(() => {
    clearEffects();
    changed.forEach(([r, c]) => setCell(r, c, target[r][c]));
    snaps[side].pop();                   // the current turn now starts from the rewound board
    turnMarks = [];
    sounds.click();
    renderCards();
    done();
  }, 1500);
}

function flyRects(html, kind, from, to, done) {
  const card = flyingCard(html, kind, 0);
  card.style.left = `${from.left + from.width / 2}px`;
  card.style.top = `${from.top + from.height / 2}px`;
  pending = later(() => {
    card.style.left = `${to.left + to.width / 2}px`;
    card.style.top = `${to.top + to.height / 2}px`;
    card.classList.add('away');
    pending = later(() => { card.remove(); done(); }, 700);
  }, 300);
}

function chooseStolenCard(done) {
  const box = $('pickCards');
  box.innerHTML = '';
  let finished = false;
  const pick = (index) => {
    if (finished) return;
    finished = true;
    clearTimeout(pending);
    $('pick').classList.add('hidden');
    done(index);
  };
  hands.O.forEach((_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'back';
    button.setAttribute('aria-label', `Card ${index + 1}`);
    button.innerHTML = CARD_BACK.replace('width="28" height="39"', 'width="56" height="78"');
    button.addEventListener('click', () => pick(index));
    box.appendChild(button);
  });
  $('pick').classList.remove('hidden');
  box.firstChild.focus();
  countDown(10, (n) => { $('pickTimer').innerText = `${n}s to choose`; },
    () => pick(Math.floor(Math.random() * hands.O.length)));
}

function playStealCard(side, done) {
  const mine = side === 'X';
  const foe = other(side);
  announce(mine ? 'You' : 'Bot', 'stealcard');
  drawEffect('stealcard');
  pending = later(() => {
    clearEffects();
    const finish = (index) => {
      const slot = mine ? $('botCards') : $('hand').children[index];
      const from = slot.getBoundingClientRect();
      const to = (mine ? $('hand').children[Math.min(hands.X.length, SLOTS - 1)] : $('botCards')).getBoundingClientRect();
      const card = hands[foe].splice(index, 1)[0];
      if (card === 'sabotage' && !hands[foe].includes('sabotage')) armed[foe] = false;
      renderCards();
      const info = CARDS[card];
      flyRects(`<span>${info.icon}</span>${info.name}<small>${mine ? 'Stolen' : 'Taken'}</small>`, 'mine', from, to, () => {
        hands[side].push(card);
        renderCards();
        done();
      });
    };
    if (hands[foe].length === 1) finish(0);
    else if (mine) chooseStolenCard(finish);
    else finish(Math.floor(Math.random() * hands[foe].length));
  }, 1500);
}

// ----- Sabotage: the mark that was just placed changes sides -----
function resolveSabotage(mover, done) {
  const owner = other(mover);
  const cells = turnMarks.slice();
  turnMarks = [];
  armed[owner] = false;
  const slot = hands[owner].indexOf('sabotage');
  if (slot >= 0) hands[owner].splice(slot, 1);
  pending = later(() => {                       // let the mark land first
    announce(owner === 'X' ? 'You' : 'Bot', 'sabotage');
    cells.forEach(([r, c]) => drawEffect('sabotage', r, c));
    sounds.reelTick(0.9);
    pending = later(() => {
      clearEffects();
      cells.forEach(([r, c]) => setCell(r, c, owner));
      sounds.click();
      for (const [r, c] of cells) {
        const line = findWin(r, c, owner);
        if (line) { winRound(owner, line); return; }
      }
      if (!emptyCells().length) { endGame('Draw!', 'draw', LINES.draw, 'happy'); return; }
      renderCards();
      done();
    }, 1500);
  }, 700);
}

// ----- The computer reacting while you play: Sabotage and My Turn -----
function scheduleBotReaction() {
  if (!isSuper() || !(hands.O.includes('sabotage') || hands.O.includes('myturn'))) return;
  const token = ++reactToken;
  clearTimeout(reactTimer);
  reactTimer = later(() => {
    if (token !== reactToken || !playerTurn) return;
    const smart = difficultySelect.value !== 'easy';
    if (hands.O.includes('sabotage') && !armed.O && Math.random() < (smart ? 0.5 : 0.2)) {
      armed.O = true;                            // silent: you only find out when it triggers
      renderCards();
    }
    const urgent = Boolean(findWinningMove('O'));
    if (hands.O.includes('myturn') && Math.random() < (urgent ? 0.7 : smart ? 0.12 : 0.04)) botTakesTurn();
  }, 1500 + Math.random() * 6000);
}

function botTakesTurn() {
  hands.O.splice(hands.O.indexOf('myturn'), 1);
  clearInterval(timer);
  playerTurn = false;
  targeting = null;
  extraMoves = 0;
  say(['My turn now.', 'Excuse me, I will take it.'], 'smug');
  announce('Bot', 'myturn');
  drawEffect('myturn');
  renderCards();
  pending = later(() => { clearEffects(); beginComputerTurn(); }, 1500);
}

// ----- Computer's cards -----
// Plays at most one card. Returns true if that was the computer's whole turn.
function withBoard(snap, fn) {
  const saved = board;
  board = snap.map((row) => row.slice());
  try { return fn(); } finally { board = saved; }
}

function computerCard(level) {
  if (!isSuper() || !hands.O.length || findWinningMove('O')) return false;
  const smart = level !== 'easy';
  const has = (name) => hands.O.includes(name) && canUse(name, 'O');
  const threats = () => emptyCells().filter(([r, c]) => wouldWin(r, c, 'X')).length;
  const trial = (cell, value, test) => {
    const [r, c] = cell;
    const before = board[r][c];
    board[r][c] = value;
    const result = test();
    board[r][c] = before;
    return result;
  };
  const valueOf = (card) => (card === 'block' ? '#' : card === 'replace' ? 'O' : '');
  const worth = ([r, c]) => scoreCell(r, c, 'X') + scoreCell(r, c, 'O');
  let pick = null;

  // 1. a card that wins right now
  if (has('replace')) {
    const cell = targetsFor('replace', 'O').find(([r, c]) => {
      board[r][c] = 'O';
      const wins = findWin(r, c, 'O') !== null;
      board[r][c] = 'X';
      return wins;
    });
    if (cell) pick = { card: 'replace', cell };
  }
  if (!pick && has('double') && targetsFor('double', 'O').some((cell) =>
    trial(cell, 'O', () => Boolean(findWinningMove('O'))))) pick = { card: 'double' };

  // 2. rewind when the last two turns went badly
  if (!pick && smart && has('undo')) {
    const before = snaps.O[snaps.O.length - 2];
    const gain = withBoard(before, () => evaluate('O')) - evaluate('O');
    if (gain > 150 && Math.random() < 0.7) pick = { card: 'undo' };
  }

  // 3. two threats can't be stopped with one mark: use a card that stops them all
  if (!pick && threats() >= 2) {
    for (const card of ['replace', 'block', 'remove']) {
      if (!has(card)) continue;
      const cell = targetsFor(card, 'O').find((target) => trial(target, valueOf(card), () => threats() === 0));
      if (cell) { pick = { card, cell }; break; }
    }
    if (!pick && has('double')) pick = { card: 'double' };
    if (!pick && has('reset')) pick = { card: 'reset' };
  }

  // 4. otherwise, only now and then, and never while you are about to win
  if (!pick && threats() === 0 && Math.random() < (hands.O.length === SLOTS ? 0.25 : 0.12)) {
    const options = ['remove', 'block', 'replace', 'stealcard'].filter(has);
    const card = options.length ? randomItem(options) : null;
    if (card === 'stealcard') pick = { card };
    else if (card) {
      const targets = targetsFor(card, 'O');
      const cell = smart
        ? targets.reduce((best, target) => (worth(target) > worth(best) ? target : best))
        : randomItem(targets);
      pick = { card, cell };
    }
  }
  if (!pick) return false;

  hands.O.splice(hands.O.indexOf(pick.card), 1);
  cardUsed = true;
  say(`I use ${CARDS[pick.card].icon} ${CARDS[pick.card].name}!`, 'smug');
  renderCards();
  if (pick.card === 'double') {
    extraMoves = 1;
    announce('Bot', 'double');
    drawEffect('double');
    return false;
  }
  if (pick.card === 'undo') {
    playUndo('O', () => {});
    return false;                               // the computer still moves afterwards
  }
  const finishTurn = () => { pending = later(() => afterTurn('O'), 500); };
  if (pick.card === 'reset') playReset('O', finishTurn);
  else if (pick.card === 'stealcard') playStealCard('O', finishTurn);
  else playCard(pick.card, 'Bot', ...pick.cell, 'O', finishTurn);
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
  charAct(who === 'Bot' ? 'hop' : 'wiggle');
  noticeTimer = later(() => {
    $('notice').classList.add('hidden');
    clearEffects();
  }, 1500);
}

const clearEffects = () => boardSvg.querySelectorAll('.fx').forEach((node) => node.remove());

// Doodle drawn on the board so the other side sees what the card does
function drawEffect(card, r = 0, c = 0, cells = []) {
  const size = boardSize * 100;
  const unit = Number(boardSvg.dataset.unit);
  const group = svgEl('g', { class: 'fx' });
  const emoji = (text, x, y, cls, fontSize = 56) => {
    const node = svgEl('text', { x, y, class: cls, 'font-size': fontSize, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    node.textContent = text;
    group.appendChild(node);
  };
  const ring = (cx, cy, radius, cls, delay) => {
    const d = `M ${cx - radius} ${cy} C ${cx - radius} ${cy - radius * 1.3} ${cx + radius} ${cy - radius * 1.2} ${cx + radius} ${cy} `
      + `C ${cx + radius} ${cy + radius * 1.25} ${cx - radius * 0.9} ${cy + radius * 1.3} ${cx - radius * 1.05} ${cy - radius * 0.2}`;
    group.appendChild(inkPath(d, cls, 5 * unit, delay));
  };
  const fadeMarks = () => boardSvg.querySelectorAll('[id^="mark-"]').forEach((node) => {
    if (node.querySelector('.x, .o')) node.classList.add('fading');
  });

  if (card === 'double') {
    ring(size / 2, size / 2, size * 0.3, 'fx-ink pulse', 0);
    ring(size / 2, size / 2, size * 0.4, 'fx-ink pulse', 0.25);
    emoji('✌️', size / 2, size / 2, 'fx-pop');
  } else if (card === 'myturn' || card === 'stealcard') {
    ring(size / 2, size / 2, size * 0.32, 'fx-ink pulse', 0);
    emoji(CARDS[card].icon, size / 2, size / 2, 'fx-pop', size * 0.2);
  } else if (card === 'reset') {
    ring(size / 2, size / 2, size * 0.36, 'fx-ink pulse', 0);
    emoji('🔄', size / 2, size / 2, 'fx-spin', size * 0.2);
    fadeMarks();
  } else if (card === 'undo') {
    cells.forEach(([cr, cc]) => ring(cc * 100 + 50, cr * 100 + 50, 46, 'fx-ink pulse', 0));
    emoji('⏪', size / 2, size / 2, 'fx-back', size * 0.2);
    cells.forEach(([cr, cc]) => $(`mark-${cr}-${cc}`)?.classList.add('fading'));
  } else {
    const x = c * 100 + 50;
    const y = r * 100 + 50;
    ring(x, y, 46, 'fx-ink', 0);
    if (card === 'remove') {
      emoji('🧽', x, y, 'fx-scrub');
      $(`mark-${r}-${c}`)?.classList.add('fading');
    }
    if (card === 'replace' || card === 'sabotage') {
      emoji(card === 'sabotage' ? '🕵️' : '🪄', x + 18, y - 14, 'fx-wave');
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
      showGacha(drawCard(), () => {
        dealCards(computerDraw(), () => { renderCards(); next(); });
      });
    }, 1100);
  }, 600);
}

function computerDraw() {
  const card = drawCard();
  let slot = null;
  if (hands.O.length < SLOTS) slot = hands.O.push(card) - 1;
  else if (!hands.O.includes(card) && Math.random() < 0.5) {
    const options = [...hands.O.keys()].filter((index) => index !== armedIndex('O'));
    if (options.length) {
      slot = randomItem(options);
      hands.O[slot] = card;
    }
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
    hands.X.forEach((old, i) => {
      if (i === armedIndex('X')) return;            // an armed Sabotage can't be swapped out
      add(`Replace ${CARDS[old].name}`, () => { hands.X[i] = name; dealtSlot = i; });
    });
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


// ----- Match victory screen -----
function scheduleVictory() {
  const token = ++victoryToken;
  later(() => {
    if (token === victoryToken && match?.over && !gameScreen.classList.contains('hidden')) showVictory();
  }, 1800);
}

function showVictory() {
  const playerWon = match.wins.X > match.wins.O;
  const mood = playerWon ? 'cry' : 'proud';
  $('victoryTitle').innerText = playerWon ? 'You Win the Match! 🏆' : 'Bot Wins the Match!';
  $('victoryScore').innerText = `${match.wins.X} - ${match.wins.O}`;
  $('victoryLine').innerText = randomItem(playerWon
    ? ['...I lost the match.', 'You are too good. I need to practice.', 'Fine. Rematch, right?']
    : ['Another match for me!', 'Good game. Mostly mine.', 'Want a rematch? I do not mind.']);
  const big = $('character').cloneNode(true);
  big.removeAttribute('id');
  big.removeAttribute('class');
  big.querySelector('#face').removeAttribute('id');
  big.querySelector('g[fill="#222"]').innerHTML = MOODS[mood];
  big.classList.add(playerWon ? 'sob' : 'dance');
  $('victoryBot').replaceChildren(big);
  setMood(mood);

  const colors = playerWon ? ['#2b3a9c', '#f2b705', '#222', '#4caf50'] : ['#c0392b', '#f2b705', '#222', '#6b2b6b'];
  $('confetti').innerHTML = Array.from({ length: 36 }, () => {
    const style = `left:${Math.random() * 100}%;background:${randomItem(colors)};`
      + `animation-delay:${(Math.random() * 1.8).toFixed(2)}s;animation-duration:${(2.4 + Math.random() * 1.8).toFixed(2)}s;`
      + `--spin:${Math.round(Math.random() * 720 - 360)}deg;width:${4 + Math.round(Math.random() * 4)}px;height:${12 + Math.round(Math.random() * 10)}px;`;
    return `<i style="${style}"></i>`;
  }).join('');
  $('victory').classList.remove('hidden');
  sounds[playerWon ? 'win' : 'lose']();
  $('victoryAgain').focus();
}

$('victoryAgain').addEventListener('click', () => {
  $('victory').classList.add('hidden');
  $('rematchButton').click();
});
$('victoryHome').addEventListener('click', () => {
  $('victory').classList.add('hidden');
  goHome();
});
