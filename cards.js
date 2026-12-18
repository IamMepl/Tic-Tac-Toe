// ---------- SuperCard mode, cards and streak reactions ----------
const ROUNDS = 3;
const GACHA_EVERY = 3;   // turns each player takes before drawing a card
const SLOTS = 2;
const ICONS = {"remove": "<path class=\"fg\" d=\"M9 31 L27 9 L41 21 L25 41 H15 Z\"/><path d=\"M18 21 L32 34\"/><path class=\"sr\" d=\"M26 41 H43\" stroke-dasharray=\"3 4\"/>", "double": "<path class=\"sb\" d=\"M7 9 L21 25 M21 9 L7 25\"/><path class=\"sb\" d=\"M27 23 L41 39 M41 23 L27 39\"/><path class=\"sg\" d=\"M30 8 H40 M35 3 V13\"/>", "block": "<path class=\"fp\" d=\"M7 35 C5 24 12 14 22 12 C32 8 43 16 42 28 C42 37 34 42 24 42 C15 43 8 41 7 35 Z\"/><path class=\"sr\" d=\"M14 16 L35 38 M35 16 L14 38\"/>", "replace": "<path class=\"fg\" d=\"M10 38 L12 31 L32 11 L38 17 L18 37 Z\"/><path d=\"M12 31 L18 37 M28 15 L34 21\"/><path class=\"fbl sm\" d=\"M40 30 L41.5 34 L45.5 35.5 L41.5 37 L40 41 L38.5 37 L34.5 35.5 L38.5 34 Z\"/><path class=\"frd sm\" d=\"M12 7 L13 10 L16 11 L13 12 L12 15 L11 12 L8 11 L11 10 Z\"/>", "sabotage": "<path class=\"fd\" d=\"M14 22 Q15 9 24 10 Q33 9 34 22 Z\"/><path class=\"fd\" d=\"M6 25 Q24 19 42 25 Q24 29 6 25 Z\"/><path class=\"sr\" d=\"M16 18 Q24 15 32 18\"/><circle class=\"fp\" cx=\"17\" cy=\"35\" r=\"5\"/><circle class=\"fp\" cx=\"31\" cy=\"35\" r=\"5\"/><path d=\"M22 35 Q24 33 26 35\"/><circle class=\"s\" cx=\"18\" cy=\"35\" r=\"1.5\"/><circle class=\"s\" cx=\"32\" cy=\"35\" r=\"1.5\"/>", "myturn": "<path class=\"fbl\" d=\"M7 12 L21 24 L7 36 Z\"/><path class=\"fg\" d=\"M21 12 L35 24 L21 36 Z\"/><path d=\"M41 11 V37\"/>", "reset": "<path class=\"sb\" d=\"M36 17 A14 14 0 1 0 38 28\"/><path class=\"fbl sm\" d=\"M29 9 L38 18 L27 22 Z\"/><circle class=\"frd sm\" cx=\"24\" cy=\"24\" r=\"3.5\"/>", "undo": "<path class=\"sr\" d=\"M15 9 L7 17 L15 25\"/><path d=\"M8 17 H29 C40 17 42 34 29 36 H17\"/><path class=\"sg\" d=\"M20 44 H36\" stroke-dasharray=\"2 4\"/>", "stealcard": "<rect class=\"fbl\" x=\"8\" y=\"12\" width=\"19\" height=\"26\" rx=\"3\" transform=\"rotate(-10 17 25)\"/><rect class=\"fp\" x=\"19\" y=\"9\" width=\"19\" height=\"26\" rx=\"3\" transform=\"rotate(8 28 22)\"/><path class=\"sr\" d=\"M25 17 L32 26 M32 17 L25 26\" transform=\"rotate(8 28 22)\"/>", "rock": "<path class=\"fst\" d=\"M8 33 C6 22 14 12 25 11 C36 9 44 18 42 30 C41 39 32 43 23 43 C14 43 9 40 8 33 Z\"/><path d=\"M14 27 C15 22 18 19 22 17\"/><path d=\"M29 13 L25 23 L32 28 L29 39\"/>", "paper": "<path class=\"fp\" d=\"M10 6 H32 L40 14 V42 H10 Z\"/><path d=\"M32 6 V14 H40\"/><path class=\"sr\" d=\"M17 6 V42\"/><path class=\"sb\" d=\"M22 22 H35 M22 28 H35 M22 34 H31\"/>", "scissors": "<circle class=\"fp sr\" cx=\"13\" cy=\"37\" r=\"6\"/><circle class=\"fp sr\" cx=\"35\" cy=\"37\" r=\"6\"/><path d=\"M17 32 L40 5 M31 32 L8 5\"/><circle class=\"fg sm\" cx=\"24\" cy=\"25\" r=\"2.5\"/>", "trophy": "<path d=\"M14 7 H34 V19 C34 28 14 28 14 19 Z\"/><path d=\"M14 11 H8 C8 19 11 22 15 22 M34 11 H40 C40 19 37 22 33 22\"/><path d=\"M24 27 V35 M17 41 H31 M19 35 H29\"/>", "cards": "<path d=\"M9 12 L25 8 L31 33 L15 37 Z\"/><path d=\"M25 8 L40 12 L33 37 L31 33\"/><path d=\"M19 20 L21 28\"/>", "spark": "<path d=\"M24 4 L28 20 L44 24 L28 28 L24 44 L20 28 L4 24 L20 20 Z\"/>", "gear": "<circle cx=\"24\" cy=\"24\" r=\"8\"/><circle cx=\"24\" cy=\"24\" r=\"3\"/><path d=\"M36.0 24.0 L41.0 24.0 M32.5 32.5 L36.0 36.0 M24.0 36.0 L24.0 41.0 M15.5 32.5 L12.0 36.0 M12.0 24.0 L7.0 24.0 M15.5 15.5 L12.0 12.0 M24.0 12.0 L24.0 7.0 M32.5 15.5 L36.0 12.0 \"/>"};

const ico = (name) => `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${ICONS[name]}</svg>`;

const CARDS = {
  remove:    { icon: ico('remove'), name: 'Erase', text: 'Remove one opponent mark. Uses your turn.' },
  double:    { icon: ico('double'), name: 'Double', text: 'Place two marks this turn.' },
  block:     { icon: ico('block'), name: 'Block', text: 'Cross out an empty cell for this round. Uses your turn.' },
  replace:   { icon: ico('replace'), name: 'Replace', text: 'Turn an opponent mark into yours. Uses your turn.' },
  sabotage:  { icon: ico('sabotage'), name: 'Sabotage', text: 'Armed in secret. The next mark your opponent places becomes yours.' },
  myturn:    { icon: ico('myturn'), name: 'My Turn', text: 'Use while the opponent is thinking: take their turn.' },
  reset:     { icon: ico('reset'), name: 'Reset All', text: 'Wipe every mark from the board. Uses your turn.' },
  undo:      { icon: ico('undo'), name: 'Undo Move', text: 'Rewind the board to before your last turn. You keep your turn.' },
  stealcard: { icon: ico('stealcard'), name: 'Steal Card', text: 'Take a card from your opponent. Uses your turn.' }
};

// How often each card shows up in the gacha
const WEIGHTS = { remove: 4, block: 4, replace: 4, sabotage: 2, undo: 2, stealcard: 2, double: 1, myturn: 1, reset: 1 };

// Rarity
function cardRarity(name) {
  const weight = WEIGHTS[name] || 4;
  if (weight <= 1) return { cls: 'epic', label: 'Epic' };
  if (weight <= 2) return { cls: 'rare', label: 'Rare' };
  return { cls: 'common', label: 'Common' };
}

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
  if (match.over) turnInfo.innerText = X > O ? 'You Win the Match!' : 'Computer Wins the Match!';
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
      button.classList.add(cardRarity(name).cls);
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
  const unit = Number(boardSvg.dataset.unit);
  const group = svgEl('g', { id: `mark-${r}-${c}`, class: 'stone' });
  group.appendChild(svgEl('ellipse', { cx: x + 52, cy: y + 79, rx: 31, ry: 6, class: 'stone-shadow' }));
  group.appendChild(svgEl('path', { class: 'stone-body', 'stroke-width': 3.2 * unit,
    d: `M ${x + 20} ${y + 66} C ${x + 15} ${y + 48} ${x + 26} ${y + 30} ${x + 44} ${y + 26} C ${x + 62} ${y + 21} ${x + 83} ${y + 32} ${x + 81} ${y + 52} C ${x + 81} ${y + 67} ${x + 68} ${y + 77} ${x + 50} ${y + 77} C ${x + 34} ${y + 78} ${x + 22} ${y + 75} ${x + 20} ${y + 66} Z` }));
  group.appendChild(svgEl('path', { class: 'stone-line', 'stroke-width': 2.4 * unit, d: `M ${x + 29} ${y + 49} C ${x + 31} ${y + 41} ${x + 38} ${y + 35} ${x + 46} ${y + 33}` }));
  group.appendChild(svgEl('path', { class: 'stone-line', 'stroke-width': 2.2 * unit, d: `M ${x + 56} ${y + 30} L ${x + 51} ${y + 45} L ${x + 62} ${y + 54}` }));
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
  say(`I use ${CARDS[pick.card].name}!`, 'smug');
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
  // Draws one of our hand-drawn icons at a spot on the board
  const glyph = (name, x, y, cls, s = 56) => {
    const wrap = svgEl('g', { class: `fxi ${cls}` });
    const inner = svgEl('g', { transform: `translate(${x - s / 2} ${y - s / 2}) scale(${s / 48})` });
    inner.innerHTML = ICONS[name];
    wrap.appendChild(inner);
    group.appendChild(wrap);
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
    glyph('double', size / 2, size / 2, 'fx-pop', size * 0.2);
  } else if (card === 'myturn' || card === 'stealcard') {
    ring(size / 2, size / 2, size * 0.32, 'fx-ink pulse', 0);
    glyph(card, size / 2, size / 2, 'fx-pop', size * 0.2);
  } else if (card === 'reset') {
    // the board cracks and falls apart
    const s = size;
    [[0.05, 0.1, 0.3, 0.32, 0.5, 0.5, 0.7, 0.68, 0.95, 0.9], [0.95, 0.08, 0.7, 0.3, 0.5, 0.5, 0.3, 0.7, 0.06, 0.92], [0.5, 0.02, 0.45, 0.3, 0.55, 0.5, 0.46, 0.72, 0.5, 0.98]].forEach((p, k) => {
      const d = p.reduce((acc, v, n) => acc + (n % 2 ? `${v * s} ` : `${n ? 'L ' : 'M '}${v * s} `), '');
      group.appendChild(inkPath(d, 'fx-ink crack', 4 * unit, k * 0.12));
    });
    for (let k = 0; k < 16; k++) {
      const px = (0.1 + 0.8 * ((k * 37) % 100) / 100) * s;
      const py = (0.1 + 0.8 * ((k * 53) % 100) / 100) * s;
      const q = 7 + (k % 4) * 3;
      const shard = svgEl('path', { class: 'fx-shard', d: `M ${px} ${py} l ${q} ${q * 0.4} l ${-q * 0.5} ${q} Z` });
      shard.style.setProperty('--dx', `${((k % 5) - 2) * 9}px`);
      shard.style.animationDelay = `${0.25 + (k % 6) * 0.07}s`;
      group.appendChild(shard);
    }
    glyph('reset', s / 2, s / 2, 'fx-pop', s * 0.22);
    fadeMarks();
  } else if (card === 'undo') {
    cells.forEach(([cr, cc]) => ring(cc * 100 + 50, cr * 100 + 50, 46, 'fx-ink pulse', 0));
    glyph('undo', size / 2, size / 2, 'fx-back', size * 0.2);
    cells.forEach(([cr, cc]) => $(`mark-${cr}-${cc}`)?.classList.add('fading'));
  } else {
    const x = c * 100 + 50;
    const y = r * 100 + 50;
    ring(x, y, 46, 'fx-ink', 0);
    if (card === 'remove') {
      glyph('remove', x, y, 'fx-scrub');
      $(`mark-${r}-${c}`)?.classList.add('fading');
    }
    if (card === 'replace') {
      // a pencil traces the new mark right on top of the old one
      const toX = board[r][c] === 'O';
      const d = toX ? `M ${x - 22} ${y - 22} L ${x + 22} ${y + 22} M ${x + 22} ${y - 22} L ${x - 22} ${y + 22}`
        : `M ${x} ${y - 24} C ${x + 30} ${y - 24} ${x + 30} ${y + 24} ${x} ${y + 24} C ${x - 30} ${y + 24} ${x - 30} ${y - 24} ${x} ${y - 24}`;
      group.appendChild(inkPath(d, toX ? 'fx-ink pulse' : 'fx-ink red', 6 * unit, 0.1));
      glyph('replace', x + 22, y - 10, 'fx-trace', 52);
      $(`mark-${r}-${c}`)?.classList.add('fading');
    }
    if (card === 'sabotage') {
      glyph('sabotage', x + 14, y - 12, 'fx-pop', 52);
      [[-32, -30], [30, 28], [-28, 30]].forEach(([dx, dy]) => glyph('spark', x + dx, y + dy, 'fx-spark', 14));
      $(`mark-${r}-${c}`)?.classList.add('fading');
    }
    if (card === 'block') {
      drawBlock(r, c);                              // the stone itself is the effect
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
  const { cls, label } = cardRarity(name);
  $('gachaCard').innerHTML = `<div class="gacha-art">${card.icon}</div><b>${card.name}</b>`
    + `<span class="rarity-pill ${cls}">${label}</span><p>${card.text}</p>`;
  $('gacha').querySelector('.gacha-box').dataset.rarity = '';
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
    $('gacha').querySelector('.gacha-box').dataset.rarity = cls;
    sounds.win();
    actions.firstChild.focus();
    const word = hands.X.length < SLOTS ? 'Taking it' : 'Skipping';
    countDown(5, (n) => { $('gachaTimer').innerText = `${word} in ${n}...`; }, autoPick);
  });
  actions.classList.add('waiting');
}

// Gacha Reel
const REEL_STEP = 96;
const REEL_WINNER = 24;     // position of the winning card in the strip
const REEL_TIME = 3200;     // ms

function spinReel(winner, done) {
  const strip = $('reelStrip');
  const names = Object.keys(CARDS);
  strip.innerHTML = Array.from({ length: REEL_WINNER + 5 }, (_, i) => {
    const key = i === REEL_WINNER ? winner : randomItem(names);
    const card = CARDS[key];
    const { cls, label } = cardRarity(key);
    return `<div class="reel-card ${cls}" data-index="${i}"><span class="rarity">${label}</span>`
      + `<div class="art">${card.icon}</div><span class="card-name">${card.name}</span></div>`;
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
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      strip.querySelector(`[data-index="${REEL_WINNER}"]`)?.classList.add('winner');
      done();
    }
  }
  strip.style.transform = 'translateX(0)';
  requestAnimationFrame(frame);
}

// ----- Rock paper scissors: the winner moves first -----
const HANDS = {
  rock: { icon: ico('rock'), beats: 'scissors' },
  paper: { icon: ico('paper'), beats: 'rock' },
  scissors: { icon: ico('scissors'), beats: 'paper' }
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
  $('rpsYou').innerHTML = $('rpsBot').innerHTML = HANDS.rock.icon;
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
  $('rpsYou').innerHTML = $('rpsBot').innerHTML = HANDS.rock.icon;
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
    $('rpsYou').innerHTML = HANDS[mine].icon;
    $('rpsBot').innerHTML = HANDS[theirs].icon;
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
  $('victoryTitle').innerHTML = playerWon ? `You Win the Match! ${ico('trophy')}` : 'Bot Wins the Match!';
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

// Fill the static icon slots in the page
document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ico(el.dataset.icon); });
