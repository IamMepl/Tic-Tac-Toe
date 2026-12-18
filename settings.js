// ---------- Settings menu and background music ----------
const SETTINGS_KEY = 'ticTacToeSettings';
const settings = { music: true, song: 'rainyDesk', volume: 30, vinyl: true, sfx: true };
try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
  Object.keys(settings).forEach((key) => {
    if (typeof saved?.[key] === typeof settings[key]) settings[key] = saved[key];
  });
} catch (error) { /* no storage: use the defaults */ }

let unlocked = false;        // browsers only allow audio after a tap or key press

function playMusic() {
  if (unlocked && settings.music && !document.hidden) bgm.play(settings.song);
}

function showNowPlaying() {
  const option = [...$('song').options].find((item) => item.value === settings.song);
  $('songName').innerText = option.text;
  $('nowPlaying').classList.toggle('hidden', !settings.music);
}

function applySettings() {
  soundOn = settings.sfx;
  if (![...$('song').options].some((item) => item.value === settings.song)) settings.song = 'rainyDesk';
  $('song').value = settings.song;
  showNowPlaying();
  bgm.setEnabled(settings.music);
  bgm.setVolume(settings.volume / 100);
  bgm.setVinyl(settings.vinyl);
  if (settings.music) playMusic();
  else bgm.stop();
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) { /* keep them for this visit only */ }
}

[['musicOn', 'music'], ['song', 'song'], ['musicVolume', 'volume'], ['vinylOn', 'vinyl'], ['sfxOn', 'sfx']].forEach(([id, key]) => {
  const input = $(id);
  if (input.type === 'checkbox') input.checked = settings[key];
  else input.value = settings[key];
  input.addEventListener('input', () => {
    if (input.type === 'checkbox') settings[key] = input.checked;
    else settings[key] = key === 'song' ? input.value : Number(input.value);
    applySettings();
  });
});

function toggleSettings(open) {
  paused = open;             // freezes the turn timer and the computer
  $('settings').classList.toggle('hidden', !open);
  sounds.click();
  (open ? $('closeSettings') : $('settingsButton')).focus();
}

$('settingsButton').addEventListener('click', () => toggleSettings(true));
$('closeSettings').addEventListener('click', () => toggleSettings(false));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && paused) toggleSettings(false);
});

function unlockAudio() {
  unlocked = true;
  playMusic();
}
document.addEventListener('pointerdown', unlockAudio, { once: true });
document.addEventListener('keydown', unlockAudio, { once: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) bgm.stop();
  else playMusic();
});

applySettings();
