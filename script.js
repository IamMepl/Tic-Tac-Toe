const WIN_LENGTH = 3;   // marks in a row needed to win
const TURN_TIME = 20;   // seconds
const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]];

const $ = (id) => document.getElementById(id);

const homeScreen = $('home');
const gameScreen = $('game');
const resultScreen = $('result');
const boardElement = $('board');
const winLine = $('winLine');
const boardSizeSelect = $('boardSize');
const firstPlayerSelect = $('firstPlayer');
const difficultySelect = $('difficulty');
const turnInfo = $('turnInfo');
const timerElement = $('timer');
const timerBar = $('timerBar');
const resultText = $('resultText');
const soundButton = $('soundButton');

let board = [];
let boardSize = 3;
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

// ---------- Navigation ----------
$('startButton').addEventListener('click', startGame);
$('rematchButton').addEventListener('click', startGame);
$('backHome').addEventListener('click', goHome);
$('homeButton').addEventListener('click', goHome);
soundButton.addEventListener('click', () => {
  soundOn = !soundOn;
  soundButton.innerText = soundOn ? '🔊 Sound: On' : '🔇 Sound: Off';
  sounds.click();
});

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
  [homeScreen, gameScreen, resultScreen].forEach(s => s.classList.add('hidden'));
  screen.classList.remove('hidden');
}

// ---------- Game ----------
function startGame() {
  stopTimers();
  sounds.click();
  boardSize = Number(boardSizeSelect.value);
  board = Array.from({ length: boardSize }, () => Array(boardSize).fill(''));
  winLine.innerHTML = '';
  renderBoard();
  showScreen(gameScreen);

  if (firstPlayerSelect.value === 'player') {
    beginPlayerTurn();
  } else {
    beginComputerTurn();
  }
}

function renderBoard() {
  const maxWidth = Math.min(window.innerWidth - 32, 480);
  const cellSize = Math.min(60, Math.floor((maxWidth - (boardSize - 1) * 5) / boardSize));
  boardElement.style.setProperty('--cell-size', `${cellSize}px`);
  boardElement.style.gridTemplateColumns = `repeat(${boardSize}, ${cellSize}px)`;
  boardElement.innerHTML = '';

  for (let row = 0; row < boardSize; row++) {
    for (let col = 0; col < boardSize; col++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}`);
      cell.addEventListener('click', () => playerMove(row, col));
      boardElement.appendChild(cell);
    }
  }
}

function getCell(row, col) {
  return boardElement.children[row * boardSize + col];
}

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
  pending = setTimeout(computerMove, 700);
}

function playerMove(row, col) {
  if (!playerTurn || board[row][col] !== '') return;
  placeMark(row, col, 'X');
}

function computerMove() {
  const [row, col] = chooseMove(difficultySelect.value);
  placeMark(row, col, 'O');
}

function placeMark(row, col, mark) {
  playerTurn = false;
  clearInterval(timer);
  board[row][col] = mark;

  const cell = getCell(row, col);
  cell.innerText = mark;
  cell.classList.add(mark.toLowerCase());
  sounds[mark]();

  const line = findWin(row, col, mark);
  if (line) {
    drawWinLine(line);
    const playerWon = mark === 'X';
    endGame(playerWon ? 'You Win! 🎉' : 'Computer Wins!', playerWon ? 'win' : 'lose');
  } else if (emptyCells().length === 0) {
    endGame('Draw!', 'draw');
  } else if (mark === 'X') {
    beginComputerTurn();
  } else {
    beginPlayerTurn();
  }
}

function endGame(message, sound) {
  turnInfo.innerText = message;
  sounds[sound]();
  // Short delay so the winning line can be seen
  pending = setTimeout(() => {
    resultText.innerText = message;
    showScreen(resultScreen);
  }, 1500);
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
      placeMark(row, col, 'X');
    } else if (timeLeft <= 5) {
      sounds.tick();
    }
  }, 1000);
}

function updateTimerUI() {
  timerElement.innerText = `Time Left: ${timeLeft}s`;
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
    if (cells.length >= WIN_LENGTH) return cells;
  }
  return null;
}

function drawWinLine(cells) {
  cells.forEach(([r, c]) => getCell(r, c).classList.add('win'));

  const center = ([r, c]) => {
    const el = getCell(r, c);
    return [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2];
  };
  const [x1, y1] = center(cells[0]);
  const [x2, y2] = center(cells[cells.length - 1]);
  winLine.innerHTML =
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pathLength="1"/>`;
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

function findWinningMove(mark) {
  return emptyCells().find(([r, c]) => {
    board[r][c] = mark;
    const wins = findWin(r, c, mark) !== null;
    board[r][c] = '';
    return wins;
  });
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

  // Hard: minimax on 3x3
  if (boardSize === 3) {
    return bestByScore(empty, ([r, c]) => {
      board[r][c] = 'O';
      const score = findWin(r, c, 'O') ? 10 : minimax('X', 1);
      board[r][c] = '';
      return score;
    });
  }

  // Hard: heuristic on larger boards
  return findWinningMove('O')
    || findWinningMove('X')
    || bestByScore(empty, ([r, c]) => scoreCell(r, c, 'O') + scoreCell(r, c, 'X') * 0.9);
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
    // Every WIN_LENGTH window that passes through this cell
    for (let start = 1 - WIN_LENGTH; start <= 0; start++) {
      let own = 0;
      let valid = true;
      for (let k = start; k < start + WIN_LENGTH; k++) {
        const value = board[r + dr * k]?.[c + dc * k];
        if (value === mark) own++;
        else if (value !== '') { valid = false; break; }
      }
      if (valid) total += 10 ** own;
    }
  }
  return total;
}
  
