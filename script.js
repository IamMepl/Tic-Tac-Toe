// Marks in a row needed to win, by board size
const WIN_LENGTHS = { 3: 3, 4: 4, 6: 4, 8: 5 };
const TURN_TIME = 20;   // seconds
const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]];
const SVG_NS = 'http://www.w3.org/2000/svg';

const $ = (id) => document.getElementById(id);

const homeScreen = $('home');
const gameScreen = $('game');
const boardSvg = $('board');
const boardSizeSelect = $('boardSize');
const firstPlayerSelect = $('firstPlayer');
const difficultySelect = $('difficulty');
const ruleText = $('ruleText');
const turnInfo = $('turnInfo');
const timerElement = $('timer');
const timerBar = $('timerBar');
const soundButton = $('soundButton');
const backHomeButton = $('backHome');
const endButtons = $('endButtons');
const bubble = $('bubble');
const face = $('face');

let board = [];
let boardSize = 3;
let winLength = 3;
let playerTurn = false;
let timer = null;
let pending = null;     // pending setTimeout
let timeLeft = TURN_TIME;

// ---------- Sound (Web Audio, no extra files) ----------
let audioContext = null;
let soundOn = true;

function playTone(frequency, duration = 0.12, delay = 0, type = 'sine') {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!soundOn || !AudioCtx) return;
  audioContext = audioContext || new AudioCtx();
  if (audioContext.state === 'suspended') audioContext.resume();

  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.15, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

const sounds = {
  click: () => playTone(440, 0.08),
  X: () => playTone(660),
  O: () => playTone(330),
  tick: () => playTone(900, 0.05, 0, 'square'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => playTone(f, 0.2, i * 0.12)),
  lose: () => [392, 330, 262].forEach((f, i) => playTone(f, 0.25, i * 0.18, 'triangle')),
  draw: () => [440, 440].forEach((f, i) => playTone(f, 0.18, i * 0.22, 'triangle'))
};

// ---------- Opponent character ----------
const MOODS = {
  neutral: `<circle cx="84" cy="108" r="3"/><circle cx="116" cy="108" r="3"/>
    <path fill="none" d="M92 126 H108"/>`,
  happy: `<path fill="none" d="M78 110 Q84 102 90 110"/><path fill="none" d="M110 110 Q116 102 122 110"/>
    <path fill="none" d="M90 120 Q100 133 110 120"/>
    <circle cx="72" cy="120" r="6" fill="#f4a6b0" stroke="none" opacity=".7"/>
    <circle cx="128" cy="120" r="6" fill="#f4a6b0" stroke="none" opacity=".7"/>`,
  smug: `<path fill="none" d="M77 105 H91"/><path fill="none" d="M109 105 H123"/>
    <circle cx="84" cy="109" r="2.5"/><circle cx="116" cy="109" r="2.5"/>
    <path fill="none" d="M92 125 Q103 130 111 120"/>`,
  sad: `<circle cx="84" cy="109" r="3"/><circle cx="116" cy="109" r="3"/>
    <path fill="none" d="M77 98 L91 102"/><path fill="none" d="M123 98 L109 102"/>
    <path fill="none" d="M92 129 Q100 121 108 129"/>`,
  surprised: `<circle cx="84" cy="108" r="5"/><circle cx="116" cy="108" r="5"/>
    <ellipse cx="100" cy="127" rx="4" ry="5" fill="none"/>`,
  thinking: `<circle cx="87" cy="104" r="3"/><circle cx="119" cy="104" r="3"/>
    <path fill="none" d="M94 126 Q100 122 106 127"/>`
};

const LINES = {
  startPlayer: ['Your turn.', 'Go ahead.', 'You can start. Take your time.'],
  startComputer: ["I'll start.", 'Let me go first.'],
  chatter: ['Hmm.', 'There.', 'Your move.', '...', 'Let me think... done.'],
  threat: ["I'm one step away.", 'Careful now.', 'You should look at the board.'],
  blocked: ['...you blocked it.', 'Hmm. Not bad.', 'You noticed that?'],
  playerThreat: ["Hey, that's a threat.", 'Oh no.', "That's one move from winning!"],
  hurry: ['Hurry up.', 'Five seconds left.', 'Tick tock.'],
  timeout: ['Too slow. I picked for you.', 'Time is up.'],
  computerWin: ['I won.', "That's a win for me.", 'Better luck next time.'],
  playerWin: ['...you won.', 'Fine. You win this one.', 'Not fair. Again?'],
  draw: ["It's a draw.", 'Then we both did well.', 'Nobody wins. Again?']
};

function setMood(mood) {
  face.innerHTML = MOODS[mood] || MOODS.neutral;
}

function say(lines, mood = 'neutral') {
  const text = Array.isArray(lines) ? randomItem(lines) : lines;
  bubble.innerText = text;
  bubble.classList.remove('hidden');
  // restart the pop animation
  bubble.style.animation = 'none';
  void bubble.offsetWidth;
  bubble.style.animation = '';
  setMood(mood);
}

// ---------- Navigation ----------
$('startButton').addEventListener('click', startGame);
$('rematchButton').addEventListener('click', startGame);
backHomeButton.addEventListener('click', goHome);
$('homeButton').addEventListener('click', goHome);
boardSizeSelect.addEventListener('change', updateRuleText);
soundButton.addEventListener('click', () => {
  soundOn = !soundOn;
  soundButton.innerText = soundOn ? '🔊 Sound: On' : '🔇 Sound: Off';
  sounds.click();
});

function updateRuleText() {
  ruleText.innerText = `Get ${WIN_LENGTHS[boardSizeSelect.value]} in a row to win.`;
}

function stopTimers() {
  clearInterval(timer);
  clearTimeout(pending);
}

function goHome() {
  stopTimers();
  playerTurn = false;
  sounds.click();
  showScreen(homeScreen);
}

function showScreen(screen) {
  [homeScreen, gameScreen].forEach(s => s.classList.add('hidden'));
  screen.classList.remove('hidden');
}

// ---------- Game ----------
function startGame() {
  stopTimers();
  sounds.click();
  boardSize = Number(boardSizeSelect.value);
  winLength = WIN_LENGTHS[boardSize];
  board = Array.from({ length: boardSize }, () => Array(boardSize).fill(''));
  endButtons.classList.add('hidden');
  backHomeButton.classList.remove('hidden');
  timeLeft = TURN_TIME;
  updateTimerUI();
  buildBoard();
  showScreen(gameScreen);

  if (firstPlayerSelect.value === 'player') {
    say(LINES.startPlayer);
    beginPlayerTurn();
  } else {
    say(LINES.startComputer, 'smug');
    beginComputerTurn();
  }
}

// ---------- Hand-drawn board (SVG) ----------
const jitter = (amount = 3) => (Math.random() - 0.5) * 2 * amount;

function svgEl(name, attrs = {}) {
  const el = document.createElementNS(SVG_NS, name);
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
}

function inkPath(d, cls, width, delay = 0) {
  const path = svgEl('path', { d, class: `ink ${cls}`, pathLength: 1, 'stroke-width': width });
  if (delay) path.style.animationDelay = `${delay}s`;
  return path;
}

function buildBoard() {
  const size = boardSize * 100;
  const unit = size / 480;         // viewBox units per screen pixel
  boardSvg.innerHTML = '';
  boardSvg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  boardSvg.dataset.unit = unit;

  for (let i = 1; i < boardSize; i++) {
    const p = i * 100;
    const wobble = jitter(4);
    boardSvg.appendChild(inkPath(
      `M ${p + jitter()} ${6 + jitter()} Q ${p + wobble} ${size / 2} ${p + jitter()} ${size - 6 + jitter()}`,
      'grid', 3 * unit, i * 0.05));
    boardSvg.appendChild(inkPath(
      `M ${6 + jitter()} ${p + jitter()} Q ${size / 2} ${p + wobble} ${size - 6 + jitter()} ${p + jitter()}`,
      'grid', 3 * unit, 0.3 + i * 0.05));
  }

  for (let row = 0; row < boardSize; row++) {
    for (let col = 0; col < boardSize; col++) {
      const hit = svgEl('rect', { x: col * 100, y: row * 100, width: 100, height: 100, class: 'hit' });
      hit.id = `cell-${row}-${col}`;
      hit.setAttribute('tabindex', '0');
      hit.setAttribute('role', 'button');
      hit.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}, empty`);
      hit.addEventListener('click', () => playerMove(row, col));
      hit.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        playerMove(row, col);
      });
      boardSvg.appendChild(hit);
    }
  }
}

function drawMark(row, col, mark) {
  const unit = Number(boardSvg.dataset.unit);
  const cx = col * 100 + 50;
  const cy = row * 100 + 50;
  const m = 26 + jitter(3);
  const width = 4.5 * unit;

  if (mark === 'X') {
    boardSvg.appendChild(inkPath(
      `M ${cx - m + jitter()} ${cy - m + jitter()} L ${cx + m + jitter()} ${cy + m + jitter()}`, 'x', width));
    boardSvg.appendChild(inkPath(
      `M ${cx + m + jitter()} ${cy - m + jitter()} L ${cx - m + jitter()} ${cy + m + jitter()}`, 'x', width, 0.15));
  } else {
    const start = Math.random() * Math.PI * 2;
    const sweep = Math.PI * 2 + 0.5;       // slight overshoot, like a real pen
    const steps = 28;
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const angle = start + (sweep * i) / steps;
      const radius = m + 2 * Math.sin(i / 4) + jitter(0.8);
      points.push(`${(cx + Math.cos(angle) * radius).toFixed(1)} ${(cy + Math.sin(angle) * radius).toFixed(1)}`);
    }
    boardSvg.appendChild(inkPath(`M ${points.join(' L ')}`, 'o', width));
  }
}

function drawWinLine(cells) {
  const unit = Number(boardSvg.dataset.unit);
  const center = ([r, c]) => [c * 100 + 50, r * 100 + 50];
  const [x1, y1] = center(cells[0]);
  const [x2, y2] = center(cells[cells.length - 1]);
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const dx = ((x2 - x1) / length) * 30;   // extend past the end marks
  const dy = ((y2 - y1) / length) * 30;
  boardSvg.appendChild(inkPath(
    `M ${x1 - dx + jitter(2)} ${y1 - dy + jitter(2)} L ${x2 + dx + jitter(2)} ${y2 + dy + jitter(2)}`,
    'win', 7 * unit));
}

// ---------- Turns ----------
function beginPlayerTurn() {
  playerTurn = true;
  turnInfo.innerText = 'Your Turn';
  startTimer();
}

function beginComputerTurn() {
  playerTurn = false;
  clearInterval(timer);
  timeLeft = TURN_TIME;
  updateTimerUI();
  turnInfo.innerText = "Computer's Turn...";
  // tunggu sebentar supaya ekspresi reaksi sempat terlihat
  pending = setTimeout(() => {
    setMood('thinking');
    pending = setTimeout(computerMove, 600);
  }, 700);
}

function playerMove(row, col) {
  if (!playerTurn || board[row][col] !== '') return;
  placeMark(row, col, 'X');
}

function computerMove() {
  const [row, col] = chooseMove(difficultySelect.value);
  placeMark(row, col, 'O');
}

function placeMark(row, col, mark, timedOut = false) {
  playerTurn = false;
  clearInterval(timer);
  const blockedThreat = mark === 'X' && wouldWin(row, col, 'O');

  board[row][col] = mark;
  drawMark(row, col, mark);
  const cell = $(`cell-${row}-${col}`);
  cell.classList.add('filled');
  cell.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}, ${mark}`);
  sounds[mark]();
  setMood('neutral');

  const line = findWin(row, col, mark);
  if (line) {
    drawWinLine(line);
    if (mark === 'X') {
      endGame('You Win! 🎉', 'win', LINES.playerWin, 'sad');
    } else {
      endGame('Computer Wins!', 'lose', LINES.computerWin, 'happy');
    }
    return;
  }
  if (emptyCells().length === 0) {
    endGame('Draw!', 'draw', LINES.draw, 'happy');
    return;
  }

  if (mark === 'X') {
    if (timedOut) say(LINES.timeout, 'smug');
    else if (blockedThreat) say(LINES.blocked, 'surprised');
    else if (findWinningMove('X')) say(LINES.playerThreat, 'surprised');
    beginComputerTurn();
  } else {
    if (findWinningMove('O') && Math.random() < 0.7) say(LINES.threat, 'smug');
    else if (Math.random() < 0.3) say(LINES.chatter);
    beginPlayerTurn();
  }
}

function endGame(message, sound, lines, mood) {
  turnInfo.innerText = message;
  sounds[sound]();
  say(lines, mood);
  backHomeButton.classList.add('hidden');
  endButtons.classList.remove('hidden');
}

// ---------- Timer ----------
function startTimer() {
  clearInterval(timer);
  timeLeft = TURN_TIME;
  updateTimerUI();

  timer = setInterval(() => {
    timeLeft--;
    updateTimerUI();

    if (timeLeft <= 0) {
      const [row, col] = randomItem(emptyCells());
      placeMark(row, col, 'X', true);
    } else if (timeLeft <= 5) {
      sounds.tick();
      if (timeLeft === 5) say(LINES.hurry, 'smug');
    }
  }, 1000);
}

function updateTimerUI() {
  timerElement.innerText = `Time Left: ${timeLeft}s`;
  $('game').classList.toggle('urgent', timeLeft <= 5);
  timerBar.style.width = `${(timeLeft / TURN_TIME) * 100}%`;
}

// ---------- Win check ----------
// Returns the connected cells if the move at (row, col) wins.
function findWin(row, col, mark) {
  for (const [dr, dc] of DIRECTIONS) {
    const cells = [[row, col]];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (board[r]?.[c] === mark) {
        if (sign === 1) cells.push([r, c]);
        else cells.unshift([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (cells.length >= winLength) return cells;
  }
  return null;
}

// ---------- AI ----------
function emptyCells() {
  const cells = [];
  board.forEach((rowData, r) => rowData.forEach((value, c) => {
    if (value === '') cells.push([r, c]);
  }));
  return cells;
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function wouldWin(r, c, mark) {
  if (board[r][c] !== '') return false;
  board[r][c] = mark;
  const wins = findWin(r, c, mark) !== null;
  board[r][c] = '';
  return wins;
}

function findWinningMove(mark) {
  return emptyCells().find(([r, c]) => wouldWin(r, c, mark));
}

function chooseMove(level) {
  const empty = emptyCells();

  // Easy: random
  if (level === 'easy') return randomItem(empty);

  // Medium: take a win, usually block, otherwise random
  if (level === 'medium') {
    return findWinningMove('O')
      || (Math.random() < 0.7 && findWinningMove('X'))
      || randomItem(empty);
  }

  // Hard: minimax on 3x3 (unbeatable)
  if (boardSize === 3) {
    return bestByScore(empty, ([r, c]) => {
      board[r][c] = 'O';
      const score = findWin(r, c, 'O') ? 10 : minimax('X', 1);
      board[r][c] = '';
      return score;
    });
  }

  // Hard: heuristic on larger boards
  const mid = (boardSize - 1) / 2;
  return findWinningMove('O')
    || findWinningMove('X')
    || bestByScore(empty, ([r, c]) =>
      scoreCell(r, c, 'O') + scoreCell(r, c, 'X') * 0.9
      - (Math.abs(r - mid) + Math.abs(c - mid)) * 0.1);
}

function bestByScore(moves, scoreOf) {
  let best = -Infinity;
  let choices = [];
  for (const move of moves) {
    const score = scoreOf(move);
    if (score > best) {
      best = score;
      choices = [move];
    } else if (score === best) {
      choices.push(move);
    }
  }
  return randomItem(choices);
}

function minimax(mark, depth) {
  const empty = emptyCells();
  if (empty.length === 0) return 0;

  const isAI = mark === 'O';
  let best = isAI ? -Infinity : Infinity;

  for (const [r, c] of empty) {
    board[r][c] = mark;
    const score = findWin(r, c, mark)
      ? (isAI ? 10 - depth : depth - 10)
      : minimax(isAI ? 'X' : 'O', depth + 1);
    board[r][c] = '';
    best = isAI ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

// Scores the chances of making a line through cell (r, c)
function scoreCell(r, c, mark) {
  let total = 0;
  for (const [dr, dc] of DIRECTIONS) {
    // Every winLength window that passes through this cell
    for (let start = 1 - winLength; start <= 0; start++) {
      let own = 0;
      let valid = true;
      for (let k = start; k < start + winLength; k++) {
        const value = board[r + dr * k]?.[c + dc * k];
        if (value === mark) own++;
        else if (value !== '') { valid = false; break; }
      }
      if (valid) total += 10 ** own;
    }
  }
  return total;
}

setMood('neutral');
updateRuleText();
    
