* {
  box-sizing: border-box;
}

body {
  font-family: "Courier New", ui-monospace, monospace;
  text-align: center;
  background-color: #f6f4ef;
  color: #222;
  margin: 0;
  padding: 16px;
}

.screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 90vh;
}

.hidden {
  display: none !important;
}

label {
  margin-top: 12px;
  margin-bottom: 4px;
}

select {
  padding: 6px 10px;
  font-size: 16px;
  font-family: inherit;
  background: #fff;
  border: 2px solid #333;
  border-radius: 6px;
}

.rule,
.version {
  color: #777;
}

.version {
  margin-top: 16px;
}

button {
  margin-top: 20px;
  padding: 10px 20px;
  font-size: 16px;
  font-family: inherit;
  background: #fff;
  border: 2px solid #333;
  border-radius: 6px;
  cursor: pointer;
}

button:hover {
  background: #ece9e1;
}

button.small {
  margin-top: 10px;
  padding: 5px 10px;
  font-size: 14px;
}

#soundButton {
  display: block;
  margin: 0 0 0 auto;
}

#endButtons {
  display: flex;
  gap: 10px;
}

/* ---------- Opponent ---------- */
#cpuRow {
  display: flex;
  align-items: center;
  gap: 12px;
  width: min(92vw, 480px);
  min-height: 100px;
}

#character {
  width: 90px;
  height: auto;
  flex: none;
  animation: bob 3s ease-in-out infinite;
}

@keyframes bob {
  50% {
    transform: translateY(-3px);
  }
}

#bubble {
  position: relative;
  flex: 1;
  padding: 8px 12px;
  background: #fff;
  border: 2px solid #333;
  border-radius: 14px;
  font-size: 14px;
  text-align: left;
  animation: pop 0.2s ease;
}

#bubble::before {
  content: "";
  position: absolute;
  left: -9px;
  top: 50%;
  width: 14px;
  height: 14px;
  margin-top: -7px;
  background: #fff;
  border-left: 2px solid #333;
  border-bottom: 2px solid #333;
  transform: rotate(45deg);
}

@keyframes pop {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
}

/* ---------- Timer ---------- */
#turnInfo {
  margin: 8px 0 0;
}

#timer {
  margin-top: 6px;
  font-size: 18px;
  color: #ff3333;
}

#timerBarContainer {
  width: min(300px, 90vw);
  height: 10px;
  background-color: #ddd;
  margin-top: 5px;
  border-radius: 5px;
  overflow: hidden;
}

#timerBar {
  height: 100%;
  width: 100%;
  background-color: #4CAF50;
  transition: width 1s linear;
}

/* ---------- Board (hand-drawn look) ---------- */
#board {
  width: min(92vw, 480px);
  height: auto;
  aspect-ratio: 1;
  margin-top: 14px;
  touch-action: manipulation;
}

.hit {
  fill: transparent;
  cursor: pointer;
}

.hit:hover {
  fill: rgba(0, 0, 0, 0.06);
}

.ink {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: draw 0.45s ease forwards;
  pointer-events: none;
}

.ink.grid { stroke: #333; }
.ink.x { stroke: #2b3a9c; }
.ink.o { stroke: #c0392b; }
.ink.win { stroke: #111; opacity: 0.85; animation-duration: 0.6s; }

@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}

/* ---------- Polesan: buku catatan & goresan tangan ---------- */
:root {
  --ink: #222;
  --blue: #2b3a9c;
  --red: #c0392b;
  --wobble: 255px 15px 225px 15px / 15px 225px 15px 255px;
}

body {
  min-height: 100vh;
  background-image:
    linear-gradient(rgba(43, 58, 156, 0.07) 1px, transparent 1px),
    linear-gradient(90deg, rgba(43, 58, 156, 0.07) 1px, transparent 1px);
  background-size: 24px 24px;
}

h1 {
  margin: 0 0 20px;
  font-size: clamp(32px, 9vw, 48px);
  transform: rotate(-2deg);
}
.ink-x { color: var(--blue); }
.ink-o { color: var(--red); }

.paper {
  display: flex;
  flex-direction: column;
  width: min(92vw, 340px);
  padding: 16px 24px 24px;
  background: #fffdf8;
  border: 2px solid var(--ink);
  border-radius: var(--wobble);
  box-shadow: 5px 6px 0 rgba(34, 34, 34, 0.15);
}

button,
select {
  color: var(--ink);
  border-radius: var(--wobble);
}
select { width: 100%; padding: 8px 14px; cursor: pointer; }

button {
  box-shadow: 3px 3px 0 var(--ink);
  transition: transform 0.1s, box-shadow 0.1s;
}
button:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink); }
button:active { transform: translate(3px, 3px); box-shadow: 0 0 0 var(--ink); }

#startButton {
  background: var(--blue);
  color: #fff;
  font-weight: bold;
  font-size: 18px;
}

button:focus-visible,
select:focus-visible { outline: 3px dashed var(--blue); outline-offset: 3px; }

#bubble { box-shadow: 3px 3px 0 rgba(34, 34, 34, 0.15); }
#bubble::before { box-shadow: none; }

#turnInfo { transform: rotate(-1deg); }

#timer { color: var(--ink); }
#timerBarContainer {
  height: 14px;
  background: #fff;
  border: 2px solid var(--ink);
  border-radius: var(--wobble);
}
#timerBar { background: repeating-linear-gradient(-45deg, #4caf50 0 6px, #66bb6a 6px 12px); }
.urgent #timer { color: var(--red); font-weight: bold; }
.urgent #timerBar { background: var(--red); }

#board {
  padding: 8px;
  background: #fffdf8;
  border: 2px solid var(--ink);
  border-radius: 18px 6px 20px 8px;
  box-shadow: 5px 6px 0 rgba(34, 34, 34, 0.15);
}
.hit:focus { outline: none; }
.hit:focus-visible { fill: rgba(43, 58, 156, 0.14); }
.hit.filled { cursor: default; }
.hit.filled:hover { fill: transparent; }

@media (prefers-reduced-motion: reduce) {
  #character, #bubble { animation: none; }
  button { transition: none; }
}

/* ---------- Papan skor ---------- */
#scoreboard {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: min(92vw, 480px);
  padding: 6px 0;
  background: #fffdf8;
  border: 2px solid var(--ink);
  border-radius: var(--wobble);
}
.score + .score { border-left: 2px dashed #bbb; }
.tally { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; min-height: 32px; padding: 0 4px; }
.ink.tally-line { stroke: var(--ink); }
.ink.done { stroke-dashoffset: 0; animation: none; }
#scoreWin .ink { stroke: var(--blue); }
#scoreLose .ink { stroke: var(--red); }
#resetScore { margin: 8px 0 0; }

/* ---------- SuperCard ---------- */
#matchInfo { width: min(92vw, 480px); margin: 10px 0 0; font-size: 14px; }
select:disabled { opacity: 0.45; }
#hand { display: flex; gap: 10px; width: min(92vw, 480px); margin-top: 12px; }
button.card { flex: 1; display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 8px; background: #fffdf8; }
button.card small { font-size: 11px; }
button.card:disabled { opacity: 0.5; cursor: default; box-shadow: none; transform: none; }
button.card.selected { background: #fff3bf; }
.hit.target, .hit.filled.target:hover { fill: rgba(255, 193, 7, 0.3); cursor: pointer; }
.ink.blocked { stroke: #777; }
#gacha { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(34, 34, 34, 0.45); z-index: 10; }
.gacha-box { width: min(86vw, 300px); padding: 16px; background: #fffdf8; border: 2px solid var(--ink); border-radius: var(--wobble); animation: pop 0.25s ease; }
.gacha-box .big { display: block; font-size: 48px; }
#gachaActions { display: flex; flex-direction: column; }
#gachaActions button { margin-top: 10px; }

/* ---------- Lobby ---------- */
.mode-button { display: flex; flex-direction: column; gap: 6px; width: min(86vw, 300px); padding: 20px; background: #fffdf8; }
.mode-button b { font-size: 24px; }
#classicButton b { color: var(--blue); }
#ultimateButton b { color: var(--red); }
#modeTitle { margin: 0; }

/* ---------- Tampilan ringkas ---------- */
#matchInfo { display: flex; flex-direction: column; gap: 2px; font-size: 16px; }
#matchInfo small { color: #777; font-size: 12px; }
#botCards { display: flex; gap: 4px; flex: none; min-width: 60px; justify-content: center; }
#cardHint { margin: 0 0 4px; font-size: 13px; color: #555; }
button.card { min-height: 44px; justify-content: center; align-items: center; }

/* ---------- Reel gacha ---------- */
#reel { position: relative; height: 96px; overflow: hidden; background: #e6e2d8; border: 2px solid var(--ink); border-radius: 8px; }
#reelFrame { position: absolute; top: 4px; bottom: 4px; left: calc(50% - 42px); width: 84px; background: #fff; border: 3px solid var(--ink); border-radius: var(--wobble); }
#reelStrip { position: absolute; top: 12px; left: calc(50% - 38px); display: flex; gap: 8px; will-change: transform; }
.reel-card { flex: none; width: 76px; height: 72px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 13px; }
.reel-card span { font-size: 28px; }
#gachaCard b { display: block; margin-top: 10px; font-size: 18px; }
.waiting { visibility: hidden; }

/* ---------- Gunting batu kertas ---------- */
#rps { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(34, 34, 34, 0.45); z-index: 10; }
#rpsHands { display: flex; justify-content: space-around; }
#rpsHands span { display: block; font-size: 56px; }
#rpsHands small { color: #777; }
#rpsHands.shake span { animation: shake 0.4s ease; }
@keyframes shake { 30% { transform: translateY(-14px); } 70% { transform: translateY(4px); } }
#rpsChoices { display: flex; gap: 10px; }
#rpsChoices button { flex: 1; margin: 0; padding: 8px 0; display: flex; flex-direction: column; align-items: center; font-size: 28px; }
#rpsChoices small { font-size: 11px; }
#rpsChoices button:disabled { opacity: 0.4; cursor: default; }
@media (prefers-reduced-motion: reduce) { #rpsHands.shake span { animation: none; } }

/* ---------- Skor Ultimate & kartu bot ---------- */
#matchInfo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0; margin: 0; padding: 6px 0; background: #fffdf8; border: 2px solid var(--ink); border-radius: var(--wobble); }
#matchInfo.hidden { display: none; }
#matchInfo .score { display: flex; flex-direction: column; align-items: center; justify-content: center; }
#matchInfo b { font-size: 15px; }
#matchYou .ink { stroke: var(--blue); }
#matchBot .ink { stroke: var(--red); }
#botColumn { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: none; }
#botCards { min-height: 39px; }

/* ---------- Bot sedang berpikir ---------- */
#bubble.dots i { display: inline-block; width: 7px; height: 7px; margin: 0 3px; border-radius: 50%; background: #555; animation: think 1s ease-in-out infinite; }
#bubble.dots i:nth-child(2) { animation-delay: 0.15s; }
#bubble.dots i:nth-child(3) { animation-delay: 0.3s; }
@keyframes think { 30% { transform: translateY(-5px); } }
@media (prefers-reduced-motion: reduce) { #bubble.dots i { animation: none; } }

/* ---------- Settings ---------- */
#settingsButton { display: block; margin: 0 0 0 auto; font-size: 20px; }
#settings { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(34, 34, 34, 0.45); z-index: 9; }
.setting { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin: 14px 0 0; }
.setting input { accent-color: var(--blue); }
.setting input[type="checkbox"] { width: 22px; height: 22px; }

/* ---------- Gacha & suit: muncul halus ---------- */
#gacha, #rps { animation: fade 0.45s ease; }
@keyframes fade { from { opacity: 0; } }
#banner { position: fixed; top: 40%; left: 50%; translate: -50% 0; z-index: 10; padding: 14px 22px; white-space: nowrap; font-size: 22px; font-weight: bold; background: #fffdf8; border: 2px solid var(--ink); border-radius: var(--wobble); box-shadow: 5px 6px 0 rgba(34, 34, 34, 0.2); animation: pop 0.35s ease; }
#gachaTimer, #rpsTimer { margin: 10px 0 0; min-height: 18px; font-size: 13px; color: #777; }

/* ---------- Now playing ---------- */
#nowPlaying { position: absolute; top: 16px; left: 16px; max-width: 60vw; text-align: left; font-size: 13px; }
#nowPlaying.hidden { display: none; }
#nowPlaying small { display: block; color: #777; font-size: 11px; }
.setting select { width: auto; max-width: 190px; font-size: 14px; }

/* ---------- Notifikasi & animasi kartu ---------- */
#notice { position: fixed; top: 38%; left: 50%; translate: -50% 0; z-index: 8; min-width: 220px; padding: 14px 20px; font-size: 18px; background: #fffdf8; border: 2px solid var(--ink); border-radius: var(--wobble); box-shadow: 5px 6px 0 rgba(34, 34, 34, 0.2); animation: pop 0.3s ease; pointer-events: none; }
#notice span { display: block; font-size: 40px; }
.flying { position: fixed; top: 50%; left: 50%; z-index: 11; width: 90px; height: 118px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; background: #fffdf8; border: 2px solid var(--ink); border-radius: 10px; box-shadow: 4px 5px 0 rgba(34, 34, 34, 0.25); translate: calc(-50% + var(--x)) -50%; pointer-events: none; animation: pop 0.35s ease; transition: left 0.65s ease-in-out, top 0.65s ease-in-out, translate 0.65s ease-in-out, scale 0.65s ease-in-out; }
.flying span { font-size: 36px; }
.flying small { color: #777; font-size: 11px; }
.flying.away { scale: 0.45; }
.fx { pointer-events: none; }
.ink.fx-ink { stroke: #e0a100; }
.ink.fx-ink.pulse { stroke: var(--blue); }
.fx text { transform-box: fill-box; transform-origin: center; }
.fx-pop { animation: pop 0.4s ease; }
.fx-scrub { animation: scrub 0.35s ease-in-out 4 alternate; }
.fx-wave { animation: wave 0.4s ease-in-out 4 alternate; }
.fx-spark { animation: spark 0.6s ease-in-out infinite alternate; }
.fading { opacity: 0; transition: opacity 1.3s ease-in; }
@keyframes scrub { from { transform: translate(-22px, -8px) rotate(-18deg); } to { transform: translate(22px, 10px) rotate(18deg); } }
@keyframes wave { from { transform: rotate(-30deg); } to { transform: rotate(20deg); } }
@keyframes spark { from { opacity: 0.1; transform: scale(0.3); } to { opacity: 1; transform: scale(0.8); } }
@media (prefers-reduced-motion: reduce) { .fx text { animation: none; } .flying { transition: none; } }
