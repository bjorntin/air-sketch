import { audio } from './src/audio.js';
import { Ink } from './src/canvas.js';
import { Game } from './src/game.js';
import { Gesture } from './src/gesture.js';
import { Tracker } from './src/tracker.js';
import { mixed, packs } from './src/words.js';

const $ = id => document.getElementById(id);
const tracker = new Tracker($('video'), onFrame, cameraError);
const gesture = new Gesture();
const ink = new Ink($('ink'));
const hints = { pinch: 'Pinch to draw · Open to lift', point: 'Point to draw · Open to lift' };
const backgrounds = ['Live Camera', 'Dim 60%', 'Dark Board'];
let game, facing, partyFacing, color, timer, noticeTimer;
let background = 0;
let loaded = false;
let suspended = false;
let wakeLock;

function show(id) {
  for (const page of document.querySelectorAll('main > section')) page.hidden = page.id !== id;
  window.scrollTo(0, 0);
}

function notice(text) {
  $('notice').textContent = text;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 2200);
}

document.addEventListener('click', () => audio.unlock(), { capture: true });
for (const button of document.querySelectorAll('.audio')) {
  button.onclick = () => {
    audio.enabled = !audio.enabled;
    audio.unlock();
    for (const control of document.querySelectorAll('.audio')) {
      control.setAttribute('aria-pressed', audio.enabled);
      control.querySelector('use').setAttribute('href', audio.enabled ? '#ic-sound' : '#ic-mute');
    }
    audio.play('up');
  };
}

function home() {
  if (game && (game.phase === 'live' || game.round > 1 || game.score > 0)) {
    game.pause(performance.now());
    if (!window.confirm('End this party and clear the score?')) {
      if (loaded) game.resume(performance.now());
      return;
    }
  }
  closeCamera();
  game = null;
  $('word').textContent = $('answer').textContent = '';
  $('art').removeAttribute('src');
  $('save').removeAttribute('href');
  ink.clear();
  show('home');
}

for (const button of document.querySelectorAll('.home')) button.onclick = home;
$('instructions').onclick = () => $('guide').showModal();
$('party').onclick = () => show('setup');
$('solo').onclick = () => {
  gesture.reset('pinch');
  openStudio();
};
for (const category of [mixed, ...Object.keys(packs)]) {
  $('category').add(new Option(category, category));
}
$('settings').onsubmit = event => {
  event.preventDefault();
  const form = new FormData(event.target);
  game = new Game({ seconds: Number(form.get('seconds')), category: form.get('category') });
  partyFacing = form.get('camera') || 'environment';
  gesture.reset(form.get('gesture'));
  handoff();
};

function handoff() {
  $('round').textContent = 'Round ' + game.round;
  $('private').hidden = game.phase !== 'pass';
  $('secret').hidden = game.phase !== 'reveal';
  $('word').textContent = game.word;
  show('handoff');
}

$('reveal').onclick = () => { game.reveal(); handoff(); };
$('swap').onclick = () => { game.swap(); handoff(); };
$('hide').onclick = () => {
  game.hide();
  $('word').textContent = '';
  openStudio();
};
$('next').onclick = () => {
  game.next();
  $('answer').textContent = '';
  $('art').removeAttribute('src');
  $('save').removeAttribute('href');
  handoff();
};

function lift() {
  if (ink.current) audio.play('up');
  ink.end();
  $('cursor').hidden = true;
}

function resetPen(mode = gesture.mode) {
  lift();
  gesture.reset(mode);
  $('gesture').textContent = mode;
  $('gesture').setAttribute('aria-label', 'Draw gesture: ' + mode + '. Tap to switch');
  $('ready-hint').textContent = hints[mode];
}

function pauseStudio() {
  clearInterval(timer);
  game?.pause(performance.now());
  loaded = false;
  $('start').disabled = $('skip').disabled = $('correct').disabled = true;
  $('start').textContent = 'Loading tracker…';
  $('status').classList.remove('tracked');
  $('status').textContent = 'Loading…';
  resetPen();
}

function closeCamera() {
  tracker.stop();
  pauseStudio();
  wakeLock?.then(lock => lock?.release()).catch(() => {});
  wakeLock = undefined;
  suspended = false;
}

function cameraError(title, reason) {
  closeCamera();
  $('error-title').textContent = title;
  $('reason').textContent = reason;
  $('error').hidden = false;
}

function connect() {
  if (document.hidden) return suspend();
  suspended = false;
  pauseStudio();
  $('error').hidden = $('notice').hidden = true;
  wakeLock ??= navigator.wakeLock?.request('screen').catch(() => null);
  tracker.start(facing);
}

function suspend() {
  if ($('studio').hidden || !$('error').hidden || suspended) return;
  closeCamera();
  suspended = true;
}

function restore() {
  if (suspended && !document.hidden) connect();
}

function openStudio() {
  show('studio');
  facing = game ? partyFacing : 'user';
  ink.clear();
  ink.resize();
  $('ready').hidden = $('stats').hidden = $('guess').hidden = !game;
  $('tools').hidden = $('download').hidden = Boolean(game);
  if (game) {
    $('score').textContent = game.score;
    setTime(game.seconds);
  }
  connect();
}

function onFrame(hand, time, frame) {
  if (!loaded) {
    loaded = true;
    $('start').disabled = $('skip').disabled = $('correct').disabled = false;
    $('start').textContent = 'Start Round';
    if (game?.phase === 'live') {
      game.resume(performance.now());
      startClock();
    }
    if (!game) notice(hints[gesture.mode]);
  }
  const { point, drawing } = gesture.update(hand, time, frame);
  const ready = game?.phase === 'ready';
  const status = !point ? 'No hand' : ready ? 'Ready' : drawing ? 'Drawing' : 'Tracked';
  if ($('status').textContent !== status) {
    $('status').textContent = status;
    $('status').classList.toggle('tracked', Boolean(point));
  }
  if (ready) return;
  if (!drawing) lift();
  if (!point) {
    $('cursor').hidden = true;
    return;
  }
  if (drawing) {
    if (!ink.current) audio.play('down');
    ink.add(point, color);
  }
  const cursor = $('cursor');
  cursor.hidden = false;
  cursor.classList.toggle('down', drawing);
  cursor.style.left = point.x * 100 + '%';
  cursor.style.top = point.y * 100 + '%';
}

$('retry').onclick = connect;
$('exit').onclick = home;
$('camera').onclick = () => {
  facing = facing === 'user' ? 'environment' : 'user';
  if (game) partyFacing = facing;
  connect();
};
$('background').onclick = () => {
  background = (background + 1) % backgrounds.length;
  $('shade').style.opacity = [0, 0.6, 1][background];
  notice(backgrounds[background]);
};
$('gesture').onclick = () => {
  resetPen(gesture.mode === 'pinch' ? 'point' : 'pinch');
  notice(hints[gesture.mode]);
};
$('undo').onclick = () => { resetPen(); ink.undo(); };
$('clear').onclick = () => { resetPen(); ink.clear(); };
$('download').onclick = () => {
  resetPen();
  const link = document.createElement('a');
  link.href = ink.snapshot();
  link.download = 'air-sketch.png';
  document.body.append(link);
  link.click();
  link.remove();
};

const colors = { Cyan: '#4dfff0', Pink: '#ff4b9a', Lime: '#ddff52', Violet: '#ae82ff', White: '#ffffff' };
for (const [name, value] of Object.entries(colors)) {
  const button = document.createElement('button');
  button.style.setProperty('--color', value);
  button.setAttribute('aria-label', name);
  button.setAttribute('aria-pressed', 'false');
  button.onclick = () => {
    resetPen();
    color = value;
    $('cursor').style.setProperty('--ink', color);
    for (const swatch of $('colors').children) swatch.setAttribute('aria-pressed', swatch === button);
  };
  $('colors').append(button);
}
$('colors').firstChild.onclick();

function setTime(seconds) {
  $('time').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  $('time').classList.toggle('urgent', seconds <= 5);
}

function startClock() {
  let last = game.remaining(performance.now());
  timer = setInterval(() => {
    const seconds = game.remaining(performance.now());
    if (seconds === 0) return finish('timeout');
    if (last !== seconds) {
      if (seconds <= 5) audio.play('tick');
      setTime(seconds);
      last = seconds;
    }
  }, 100);
}

$('start').onclick = () => {
  resetPen();
  game.start(performance.now());
  $('ready').hidden = true;
  $('tools').hidden = false;
  startClock();
};
$('correct').onclick = () => finish('correct');
$('skip').onclick = () => finish('skip');

function finish(result) {
  game.finish(result, performance.now());
  closeCamera();
  if (game.result === 'correct') audio.play('success');
  $('tally').textContent = 'Score ' + game.score + ' / ' + game.round;
  $('outcome').textContent = { correct: 'Got it!', skip: 'Skipped', timeout: 'Time’s up!' }[game.result];
  $('answer').textContent = game.word;
  $('art').src = $('save').href = ink.snapshot();
  $('save').download = 'air-sketch-round-' + game.round + '.png';
  show('result');
}

window.addEventListener('resize', () => {
  if (!$('studio').hidden) {
    resetPen();
    ink.resize();
  }
});
document.addEventListener('visibilitychange', () => document.hidden ? suspend() : restore());
window.addEventListener('pagehide', suspend);
window.addEventListener('pageshow', restore);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline cache unavailable', error));
}
