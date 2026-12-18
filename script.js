// Marks in a row needed to win, by board size
const WIN_LENGTHS = { 3: 3, 4: 4, 6: 4, 8: 5 };
const TURN_TIME = 20;   // seconds
const REACTION_TIME = 900;   // ms a reaction stays before the computer starts thinking
const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]];
const SVG_NS = 'http://www.w3.org/2000/svg';

const $ = (id) => document.getElementById(id);

const lobbyScreen = $('lobby');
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
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(0.09, start + 0.02);     // gentle attack
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

// Warm wooden knock (buttons and marks)
function playSoftWoodClick(pitch = 1) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!soundOn || !AudioCtx) return;
  audioContext = audioContext || new AudioCtx();
  if (audioContext.state === 'suspended') audioContext.resume();

  const now = audioContext.currentTime;

  const osc = audioContext.createOscillator();
  const oscGain = audioContext.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340 * pitch, now);
  osc.frequency.exponentialRampToValueAtTime(155 * pitch, now + 0.045);
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.linearRampToValueAtTime(0.14, now + 0.004);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  osc.connect(oscGain).connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.06);

  knock(now, 920 * pitch, 2.6, 0.09, 0.025, 0.35);
}

// Wooden peg for the card reel, rising as it nears the winning card
function playWoodPegTick(progress = 0) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!soundOn || !AudioCtx) return;
  audioContext = audioContext || new AudioCtx();
  if (audioContext.state === 'suspended') audioContext.resume();

  const now = audioContext.currentTime;
  const clamped = Math.max(0, Math.min(1, progress));

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const baseFreq = 390 + clamped * 230;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, now + 0.055);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.13, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.065);

  knock(now, 1150 + clamped * 450, 2.8, 0.085, 0.022, 0.3);
}

// Short filtered noise: the "tap" part of a wooden sound
function knock(now, frequency, q, volume, seconds, decay) {
  const length = Math.max(1, Math.floor(audioContext.sampleRate * seconds));
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * decay));
  }
  const noise = audioContext.createBufferSource();
  noise.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(frequency, now);
  filter.Q.setValueAtTime(q, now);
  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  noise.connect(filter).connect(gain).connect(audioContext.destination);
  noise.start(now);
  noise.stop(now + seconds + 0.003);
}

const sounds = {
  click: () => playSoftWoodClick(),
  reelTick: (progress) => playWoodPegTick(progress),
  X: () => playSoftWoodClick(),
  O: () => playSoftWoodClick(0.78),
  tick: () => playTone(520, 0.09),
  win: () => [392, 494, 587, 784].forEach((f, i) => playTone(f, 0.28, i * 0.12)),
  lose: () => [330, 294, 247].forEach((f, i) => playTone(f, 0.3, i * 0.18)),
  draw: () => [349, 349].forEach((f, i) => playTone(f, 0.22, i * 0.22))
};

// ---------- Pausable delays (frozen while Settings is open) ----------
let paused = false;

function later(fn, ms) {
  let left = ms;
  const id = setInterval(() => {
    if (paused) return;
    left -= 100;
    if (left <= 0) {
      clearInterval(id);
      fn();
    }
  }, 100);
  return id;
}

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
  angry: `<path fill="none" d="M76 98 L92 106"/><path fill="none" d="M124 98 L108 106"/>
    <circle cx="84" cy="111" r="3"/><circle cx="116" cy="111" r="3"/>
    <path fill="none" d="M90 129 L95 124 L100 129 L105 124 L110 129"/>`,
  proud: `<path fill="none" d="M77 106 Q84 100 91 106"/><path fill="none" d="M109 106 Q116 100 123 106"/>
    <path fill="#fff" d="M86 119 Q100 138 114 119 Z"/>`,
  surprised: `<circle cx="84" cy="108" r="5"/><circle cx="116" cy="108" r="5"/>
    <ellipse cx="100" cy="127" rx="4" ry="5" fill="none"/>`,
  cry: `<path fill="none" d="M77 110 Q84 116 91 110"/><path fill="none" d="M109 110 Q116 116 123 110"/>
    <path fill="#6ab7ff" stroke="none" d="M84 116 q-5 9 0 12 q5 -3 0 -12z"/><path fill="#6ab7ff" stroke="none" d="M116 116 q-5 9 0 12 q5 -3 0 -12z"/>
    <path fill="none" d="M91 131 Q100 122 109 131"/>`,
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

function showThinking() {
  bubble.innerHTML = '<i></i><i></i><i></i>';
  bubble.classList.add('dots');
  bubble.classList.remove('hidden');
  setMood('thinking');
}

// remove the dots once the computer has moved
function hideThinking() {
  if (!bubble.classList.contains('dots')) return;
  bubble.classList.remove('dots');
  bubble.classList.add('hidden');
}

function say(lines, mood = 'neutral') {
  bubble.classList.remove('dots');
  const text = Array.isArray(lines) ? randomItem(lines) : lines;
  bubble.innerText = text;
  bubble.classList.remove('hidden');
  // restart the pop animation
  bubble.style.animation = 'none';
  void bubble.offsetWidth;
  bubble.style.animation = '';
  setMood(mood);
}

// ---------- Score (tally marks: four lines, the fifth strikes through) ----------
const SCORE_KEY = 'ticTacToeScore';
const TALLY_IDS = { win: 'scoreWin', draw: 'scoreDraw', lose: 'scoreLose' };
let score = loadScore();

function loadScore() {
  const result = { win: 0, draw: 0, lose: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(SCORE_KEY));
    Object.keys(result).forEach((key) => {
      if (Number.isInteger(saved?.[key]) && saved[key] > 0) result[key] = saved[key];
    });
  } catch (error) { /* storage unavailable or damaged: start from zero */ }
  return result;
}

function saveScore() {
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(score));
  } catch (error) { /* keep the score for this visit only */ }
}

function drawTally(key, animateLast = false) {
  tallyInto($(TALLY_IDS[key]), score[key], animateLast);
}

function tallyInto(container, count, animateLast) {
  container.innerHTML = '';
  container.setAttribute('aria-label', String(count));

  for (let start = 0; start < count; start += 5) {
    const group = svgEl('svg', { viewBox: '0 0 40 32', width: 40, height: 32 });
    for (let i = 0; i < Math.min(5, count - start); i++) {
      const n = start + i;
      const lean = ((n * 7) % 5) - 2;    // fixed wobble, so old strokes don't move
      const d = i < 4
        ? `M ${8 + i * 8 + lean * 0.5} 5 Q ${8 + i * 8 - lean} 16 ${8 + i * 8} 27`
        : 'M 2 7 Q 19 14 38 25';         // the fifth: top to bottom, across the four
      const stroke = inkPath(d, 'tally-line', 2.6);
      if (!animateLast || n !== count - 1) stroke.classList.add('done');
      group.appendChild(stroke);
    }
    container.appendChild(group);
  }
}

function addScore(key) {
  score[key]++;
  saveScore();
  drawTally(key, true);
}

$('resetScore').addEventListener('click', () => {
  score = { win: 0, draw: 0, lose: 0 };
  saveScore();
  resetStreak();
  Object.keys(TALLY_IDS).forEach((key) => drawTally(key));
  sounds.click();
});

// ---------- Navigation ----------
$('startButton').addEventListener('click', () => { newMatch(); startGame(); });
$('rematchButton').addEventListener('click', () => {
  if (!isSuper() || match.over) newMatch();
  startGame();
});
backHomeButton.addEventListener('click', goHome);
$('homeButton').addEventListener('click', goHome);
boardSizeSelect.addEventListener('change', updateRuleText);
function updateRuleText() {
  ruleText.innerText = `Get ${WIN_LENGTHS[boardSizeSelect.value]} in a row to win.`;
}

function stopTimers() {
  clearInterval(timer);
  clearTimeout(pending);
  clearTimeout(reactTimer);
}

function goHome() {
  stopTimers();
  playerTurn = false;
  $('banner').classList.add('hidden');
  $('victory').classList.add('hidden');
  $('pick').classList.add('hidden');
  victoryToken++;
  sounds.click();
  showScreen(lobbyScreen);
}

function showScreen(screen) {
  [lobbyScreen, homeScreen, gameScreen].forEach(s => s.classList.add('hidden'));
  screen.classList.remove('hidden');
}

// ---------- Game ----------
function startGame() {
  stopTimers();
  sounds.click();
  boardSize = currentSize();
  resetRound();
  winLength = WIN_LENGTHS[boardSize];
  board = Array.from({ length: boardSize }, () => Array(boardSize).fill(''));
  endButtons.classList.add('hidden');
  backHomeButton.classList.remove('hidden');
  timeLeft = TURN_TIME;
  updateTimerUI();
  buildBoard();
  showScreen(gameScreen);

  const playerStarts = firstPlayerSelect.value === 'player';
  if (isSuper()) {
    bubble.classList.add('hidden');
    setMood(restingMood());
  } else if (playerStarts) {
    sayStreak(LINES.startPlayer);
  } else {
    sayStreak(LINES.startComputer, 'smug');
  }
  if (isSuper()) playRps();                  // rock paper scissors decides
  else if (playerStarts) beginPlayerTurn();
  else beginComputerTurn();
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

  const group = svgEl('g', { id: `mark-${row}-${col}` });

  if (mark === 'X') {
    group.appendChild(inkPath(
      `M ${cx - m + jitter()} ${cy - m + jitter()} L ${cx + m + jitter()} ${cy + m + jitter()}`, 'x', width));
    group.appendChild(inkPath(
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
    group.appendChild(inkPath(`M ${points.join(' L ')}`, 'o', width));
  }
  boardSvg.appendChild(group);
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
  botWindow = false;
  turnInfo.innerText = 'Your Turn';
  cardUsed = false;
  turnMarks = [];
  if (isSuper()) {
    snaps.X.push(snapshot());
    if (snaps.X.length > 6) snaps.X.shift();
    scheduleBotReaction();
  }
  renderCards();
  startTimer();
}

function beginComputerTurn() {
  playerTurn = false;
  clearInterval(timer);
  turnInfo.innerText = "Computer's Turn...";
  cardUsed = false;
  targeting = null;
  turnMarks = [];
  if (isSuper()) {
    snaps.O.push(snapshot());
    if (snaps.O.length > 6) snaps.O.shift();
  }
  botWindow = isSuper();                 // the player may still interrupt in Ultimate
  renderCards();
  // random thinking time, longest when you are one move from winning
  const total = findWinningMove('X') ? 3000 : 1500 + Math.random() * 1500;
  startBotTimer(total);
  pending = later(() => {
    showThinking();
    pending = later(computerMove, total - REACTION_TIME);
  }, REACTION_TIME);
}

// The computer's clock counts down while it thinks
function startBotTimer(total) {
  clearInterval(timer);
  let left = total;
  const show = () => {
    const seconds = Math.max(left, 0);
    timerElement.innerText = `Bot thinking: ${(seconds / 1000).toFixed(1)}s`;
    timerBar.style.width = `${(seconds / total) * 100}%`;
  };
  $('game').classList.add('botTurn');
  $('game').classList.remove('urgent');
  show();
  timer = setInterval(() => {
    if (paused) return;
    left -= 100;
    show();
    if (left <= 0) clearInterval(timer);
  }, 100);
}

function playerMove(row, col) {
  if (!playerTurn || useCardOnCell(row, col) || board[row][col] !== '') return;
  placeMark(row, col, 'X');
}

function computerMove() {
  botWindow = false;                     // too late to interrupt now
  clearInterval(timer);
  timerElement.innerText = 'Bot is moving...';
  const level = difficultySelect.value;
  if (isSuper()) renderCards();
  if (isSuper() && !cardUsed) {
    if (computerCard(level)) return;           // the card was the whole turn
    if (cardUsed) {                            // let the announcement be read first
      pending = later(computerMove, 1800);
      return;
    }
  }
  const [row, col] = chooseMove(level);
  placeMark(row, col, 'O');
}

function placeMark(row, col, mark, timedOut = false) {
  playerTurn = false;
  clearInterval(timer);
  const blockedThreat = mark === 'X' && wouldWin(row, col, 'O');
  const sabotaged = isSuper() && armed[other(mark)];   // a trapped mark is judged after it flips

  board[row][col] = mark;
  turnMarks.push([row, col]);
  if (mark === 'X' && LINES.hurry.includes(bubble.innerText)) bubble.classList.add('hidden');
  hideThinking();
  drawMark(row, col, mark);
  const cell = $(`cell-${row}-${col}`);
  cell.classList.add('filled');
  cell.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}, ${mark}`);
  sounds[mark]();
  setMood(restingMood());
  if (mark === 'X') lookAt(cell.getBoundingClientRect().left + 40, cell.getBoundingClientRect().top + 40);

  if (!sabotaged) {
    const line = findWin(row, col, mark);
    if (line) {
      winRound(mark, line);
      return;
    }
    if (emptyCells().length === 0) {
      endGame('Draw!', 'draw', LINES.draw, 'happy');
      return;
    }
  }

  // Double card: the same side places one more mark
  if (extraMoves > 0 && !timedOut) {
    extraMoves--;
    if (mark === 'X') {
      playerTurn = true;
      turnInfo.innerText = 'Your Turn: one more mark';
      renderCards();
      resumeTimer();
    } else {
      showThinking();
      pending = later(computerMove, 1000);
    }
    return;
  }
  extraMoves = 0;
  targeting = null;

  if (sabotaged) {
    resolveSabotage(mark, () => afterTurn(mark));
    return;
  }
  turnMarks = [];

  if (mark === 'X') {
    if (timedOut) say(LINES.timeout, 'smug');
    else if (blockedThreat) say(LINES.blocked, 'surprised');
    else if (findWinningMove('X')) say(LINES.playerThreat, 'surprised');
  } else if (cardUsed) { /* keep the card announcement on screen */ }
  else if (findWinningMove('O') && Math.random() < 0.7) say(LINES.threat, 'smug');
  else if (Math.random() < 0.3) say(LINES.chatter, restingMood());
  afterTurn(mark);
}

function winRound(mark, line) {
  drawWinLine(line);
  if (mark === 'X') endGame('You Win! 🎉', 'win', LINES.playerWin, 'sad');
  else endGame('Computer Wins!', 'lose', LINES.computerWin, 'happy');
}

function endGame(message, sound, lines, mood) {
  turnInfo.innerText = message;
  botWindow = false;
  playerTurn = false;
  stopTimers();
  extraMoves = 0;
  targeting = null;
  addScore(sound);
  updateStreak(sound);
  sounds[sound]();
  sayStreak(lines, mood);
  finishRound(sound);
  backHomeButton.classList.add('hidden');
  if (!isSuper()) endButtons.classList.remove('hidden');   // Ultimate shows them via finishRound
}

// ---------- Timer ----------
function startTimer() {
  clearInterval(timer);
  timeLeft = TURN_TIME;
  updateTimerUI();
  resumeTimer();
}

function resumeTimer() {
  clearInterval(timer);
  timer = setInterval(() => {
    if (paused) return;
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
  $('game').classList.remove('botTurn');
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

  // Hard: look several moves ahead on larger boards
  return searchMove();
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

// ---------- Smarter AI for big boards (alpha-beta search) ----------
const THINK_TIME = 700;      // ms
const WIN_SCORE = 1e9;
const OUT_OF_TIME = Symbol('out of time');
let deadline = 0;

const other = (mark) => (mark === 'O' ? 'X' : 'O');

// Value of the whole board for `mark`: every window that only one side occupies
function evaluate(mark) {
  let total = 0;
  for (let r = 0; r < boardSize; r++) {
    for (let c = 0; c < boardSize; c++) {
      for (const [dr, dc] of DIRECTIONS) {
        const endR = r + dr * (winLength - 1);
        const endC = c + dc * (winLength - 1);
        if (endR >= boardSize || endC < 0 || endC >= boardSize) continue;
        let own = 0;
        let enemy = 0;
        for (let k = 0; k < winLength; k++) {
          const value = board[r + dr * k][c + dc * k];
          if (value === mark) own++;
          else if (value === '#') { own = 0; enemy = 0; break; }
          else if (value !== '') enemy++;
        }
        if (own && !enemy) total += 12 ** own;
        else if (enemy && !own) total -= 12 ** enemy;
      }
    }
  }
  return total;
}

function isNearMark(r, c) {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (board[r + dr]?.[c + dc]) return true;
    }
  }
  return false;
}

// The most promising cells first, so the search can skip the rest sooner
function candidateMoves(mark) {
  const empty = emptyCells();
  const near = empty.filter(([r, c]) => isNearMark(r, c));
  return (near.length ? near : empty)
    .map(([r, c]) => ({
      cell: [r, c],
      value: scoreCell(r, c, mark) + scoreCell(r, c, other(mark)) * 0.9
        - (Math.abs(r - (boardSize - 1) / 2) + Math.abs(c - (boardSize - 1) / 2)) * 0.1
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 12)
    .map((item) => item.cell);
}

function tryMove([r, c], mark, depth, alpha, beta, ply) {
  board[r][c] = mark;
  try {
    return -search(other(mark), depth, -beta, -alpha, ply + 1);
  } finally {
    board[r][c] = '';
  }
}

function search(mark, depth, alpha, beta, ply) {
  if (performance.now() > deadline) throw OUT_OF_TIME;
  if (findWinningMove(mark)) return WIN_SCORE - ply;

  const threats = emptyCells().filter(([r, c]) => wouldWin(r, c, other(mark)));
  if (emptyCells().length === 0) return 0;
  if (threats.length === 0 && depth <= 0) return evaluate(mark);

  // A forced block doesn't use up depth, so chains of threats are followed to the end
  const moves = threats.length ? threats : candidateMoves(mark);
  const nextDepth = threats.length === 1 ? depth : depth - 1;

  for (const move of moves) {
    alpha = Math.max(alpha, tryMove(move, mark, nextDepth, alpha, beta, ply));
    if (alpha >= beta) break;
  }
  return alpha;
}

function searchMove() {
  const forced = findWinningMove('O') || findWinningMove('X');
  if (forced) return forced;

  let moves = candidateMoves('O');
  let best = moves[0];
  deadline = performance.now() + THINK_TIME;

  // Search one level deeper each round until time runs out
  try {
    for (let depth = 1; depth <= 10; depth++) {
      let alpha = -Infinity;
      let roundBest = moves[0];
      for (const move of moves) {
        const value = tryMove(move, 'O', depth - 1, alpha, Infinity, 0);
        if (value > alpha) {
          alpha = value;
          roundBest = move;
        }
      }
      best = roundBest;
      moves = [best, ...moves.filter((move) => move !== best)];
      if (Math.abs(alpha) > WIN_SCORE / 2) break;    // result already decided
    }
  } catch (error) {
    if (error !== OUT_OF_TIME) throw error;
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
Object.keys(TALLY_IDS).forEach((key) => drawTally(key));

// ---------- The character feels alive: blinking, looking, reacting ----------
(function blinkLoop() {
  setTimeout(() => {
    if (!document.hidden) {
      face.classList.add('blink');
      setTimeout(() => face.classList.remove('blink'), 140);
    }
    blinkLoop();
  }, 2500 + Math.random() * 3500);
})();

function lookAt(x, y) {
  const box = $('character').getBoundingClientRect();
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  const length = Math.hypot(dx, dy) || 1;
  const reach = Math.min(1, length / 200) * 3.5;
  face.style.setProperty('--lx', `${((dx / length) * reach).toFixed(1)}px`);
  face.style.setProperty('--ly', `${((dy / length) * reach).toFixed(1)}px`);
}

boardSvg.addEventListener('pointermove', (event) => lookAt(event.clientX, event.clientY));
boardSvg.addEventListener('pointerleave', () => {
  face.style.setProperty('--lx', '0px');
  face.style.setProperty('--ly', '0px');
});

function charAct(kind) {
  const character = $('character');
  character.classList.remove('hop', 'wiggle');
  void character.getBoundingClientRect();
  character.classList.add(kind);
  setTimeout(() => character.classList.remove(kind), 700);
}
