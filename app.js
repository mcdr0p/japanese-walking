const TOTAL_SECONDS = 30 * 60;
const PHASE_SECONDS = 3 * 60;
const TOTAL_PHASES = 10;

const app = document.getElementById("app");
const phaseTitle = document.getElementById("phaseTitle");
const roundLabel = document.getElementById("roundLabel");
const phaseTime = document.getElementById("phaseTime");
const totalTime = document.getElementById("totalTime");
const instruction = document.getElementById("instruction");
const phaseProgress = document.getElementById("phaseProgress");
const segments = document.getElementById("segments");
const mainButton = document.getElementById("mainButton");
const resetButton = document.getElementById("resetButton");
const voiceToggle = document.getElementById("voiceToggle");
const soundToggle = document.getElementById("soundToggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');

let running = false;
let accumulated = 0;
let startedAt = null;
let animationFrame = null;
let lastPhaseIndex = 0;
let audioContext = null;
const cadence = document.getElementById("cadence");
const slowRates = document.getElementById("slowRates");
const fastRates = document.getElementById("fastRates");
const fastWarning = document.getElementById("fastWarning");
const audioNodes = new Set();
const beatNodes = new Set();
let beatTimer = null;
let nextBeat = 0;
let beatPhase = -1;
let wakeLock = null;
let wakeLockPending = false;

for (const name of ["slowRate", "fastRate"]) {
  const options = document.querySelectorAll('input[name="' + name + '"]');
  let saved = null;
  try { saved = localStorage.getItem("jw-" + name); } catch {}
  for (const option of options) {
    if (option.value === saved) option.checked = true;
    option.addEventListener("change", () => {
      if (!option.checked) return;
      try { localStorage.setItem("jw-" + name, option.value); } catch {}
      if (running) restartMetronome();
    });
  }
}

function selectedRate(index) {
  const name = isFast(index) ? "fastRate" : "slowRate";
  return Number(document.querySelector('input[name="' + name + '"]:checked').value);
}

function stopNodes(nodes) {
  for (const node of nodes) {
    try { node.stop(); } catch {}
    audioNodes.delete(node);
    beatNodes.delete(node);
  }
  nodes.clear();
}

function stopMetronome() {
  clearTimeout(beatTimer);
  beatTimer = null;
  beatPhase = -1;
  stopNodes(beatNodes);
}

function stopAllAudio() {
  stopMetronome();
  stopNodes(audioNodes);
}

function restartMetronome() {
  stopMetronome();
  if (!running || !soundToggle.checked || document.hidden) return;
  if (!ensureAudio()) return;
  beatPhase = phaseIndexFor(elapsedSeconds());
  nextBeat = audioContext.currentTime + 0.015;
  scheduleMetronome();
}

// Schedule a short lookahead on the audio clock for evenly spaced beats.
// Every beat uses the same tone; only its repetition rate changes.
function scheduleMetronome() {
  if (!running || !soundToggle.checked || document.hidden || !audioContext) {
    stopMetronome();
    return;
  }
  const elapsed = elapsedSeconds();
  if (elapsed >= TOTAL_SECONDS) { stopMetronome(); return; }
  const index = phaseIndexFor(elapsed);
  if (index !== beatPhase) { restartMetronome(); return; }
  if (audioContext.state === "running") {
    const now = audioContext.currentTime;
    const horizon = Math.min(now + 0.10, now + PHASE_SECONDS - elapsed % PHASE_SECONDS);
    const interval = 1 / selectedRate(index);
    if (nextBeat < now) nextBeat = now + 0.005;
    while (nextBeat < horizon) {
      tone(800, nextBeat, 0.045, true);
      nextBeat += interval;
    }
  } else {
    nextBeat = audioContext.currentTime + 0.015;
  }
  beatTimer = setTimeout(scheduleMetronome, 25);
}

async function keepScreenAwake() {
  if (!running || document.hidden || !navigator.wakeLock || wakeLock || wakeLockPending) return;
  wakeLockPending = true;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (!running || document.hidden) { await lock.release(); return; }
    wakeLock = lock;
    lock.addEventListener("release", () => { if (wakeLock === lock) wakeLock = null; });
  } catch {} finally { wakeLockPending = false; }
}

function releaseScreen() {
  if (wakeLock) {
    const lock = wakeLock;
    wakeLock = null;
    lock.release().catch(() => {});
  }
}

soundToggle.addEventListener("change", () => {
  if (!soundToggle.checked) stopAllAudio();
  else if (running) restartMetronome();
});
voiceToggle.addEventListener("change", () => {
  if (!voiceToggle.checked && "speechSynthesis" in window) speechSynthesis.cancel();
});

for (let i = 0; i < TOTAL_PHASES; i++) {
  const el = document.createElement("div");
  el.className = "segment";
  segments.appendChild(el);
}

function elapsedSeconds() {
  if (!running || !startedAt) return accumulated;
  return Math.min(TOTAL_SECONDS, accumulated + (Date.now() - startedAt) / 1000);
}

function phaseIndexFor(elapsed) {
  return Math.min(TOTAL_PHASES - 1, Math.floor(elapsed / PHASE_SECONDS));
}

function isFast(index) {
  return index % 2 === 1;
}

function format(seconds) {
  const value = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

function speak(text) {
  if (!voiceToggle.checked || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ro-RO";
  utterance.rate = 0.92;
  speechSynthesis.speak(utterance);
}

function ensureAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    if (!audioContext || audioContext.state === "closed") audioContext = new Audio();
    if (audioContext.state !== "running") audioContext.resume().catch(() => {});
    return true;
  } catch { return false; }
}

function tone(frequency, start, duration, isBeat = false) {
  if (!soundToggle.checked || !audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.22, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  audioNodes.add(oscillator);
  if (isBeat) beatNodes.add(oscillator);
  oscillator.onended = () => { audioNodes.delete(oscillator); beatNodes.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playCue(fast, finished = false) {
  if (!soundToggle.checked || !ensureAudio()) return;
  const now = audioContext.currentTime;
  if (finished) {
    tone(660, now, .10);
    tone(880, now + .15, .10);
    tone(1180, now + .30, .22);
  } else if (fast) {
    tone(880, now, .10);
    tone(1180, now + .15, .16);
  } else {
    tone(660, now, .10);
    tone(520, now + .15, .16);
  }
}

function announcePhase(index, initial = false) {
  const fast = isFast(index);
  playCue(fast);
  if (navigator.vibrate) navigator.vibrate([120, 80, 120]);

  const round = Math.floor(index / 2) + 1;
  let prefix = initial ? "Începem. " : `Runda ${round}. `;
  if (round === 5 && !fast) prefix = "Ultima rundă. ";

  speak(prefix + (fast
    ? "Mers rapid. Mergi alert, într-un ritm susținut și sigur."
    : "Mers lent. Relaxează ritmul și respiră confortabil."));
}

function finishWorkout() {
  running = false;
  stopAllAudio();
  releaseScreen();
  accumulated = TOTAL_SECONDS;
  startedAt = null;
  cancelAnimationFrame(animationFrame);
  playCue(false, true);
  if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 300]);
  speak("Antrenament terminat. Felicitări!");
  render();
}

function render() {
  cancelAnimationFrame(animationFrame);
  const elapsed = elapsedSeconds();
  const remaining = Math.max(0, TOTAL_SECONDS - elapsed);
  const index = phaseIndexFor(elapsed);
  const fast = isFast(index);
  const round = Math.floor(index / 2) + 1;
  const elapsedInPhase = elapsed % PHASE_SECONDS;
  const phaseRemaining = elapsed >= TOTAL_SECONDS ? 0 : PHASE_SECONDS - elapsedInPhase;

  if (elapsed >= TOTAL_SECONDS && running) {
    finishWorkout();
    return;
  }

  if (index !== lastPhaseIndex && running) {
    lastPhaseIndex = index;
    announcePhase(index);
    if (beatPhase !== index) restartMetronome();
  }

  cadence.hidden = elapsed >= TOTAL_SECONDS;
  slowRates.hidden = fast;
  fastRates.hidden = !fast;
  fastWarning.hidden = !fast || elapsed >= TOTAL_SECONDS;
  app.classList.toggle("fast", fast);
  app.classList.toggle("slow", !fast);
  phaseTitle.textContent = elapsed >= TOTAL_SECONDS ? "FELICITĂRI!" : (fast ? "MERGI RAPID" : "MERGI LENT");
  roundLabel.textContent = elapsed >= TOTAL_SECONDS ? "Sesiune terminată" : `Runda ${round} din 5`;
  instruction.textContent = elapsed >= TOTAL_SECONDS
    ? "Ai terminat cele 30 de minute."
    : fast
      ? "Mergi alert, într-un ritm susținut și sigur."
      : "Relaxează ritmul și respiră confortabil.";

  phaseTime.textContent = format(phaseRemaining);
  totalTime.textContent = format(remaining);
  phaseProgress.style.width = `${elapsed >= TOTAL_SECONDS ? 100 : Math.min(100, (elapsedInPhase / PHASE_SECONDS) * 100)}%`;
  phaseProgress.style.background = fast ? "var(--fast)" : "var(--slow)";
  mainButton.textContent = running ? "Pauză" : (accumulated > 0 && accumulated < TOTAL_SECONDS ? "Continuă" : (accumulated >= TOTAL_SECONDS ? "Reîncepe" : "Start"));
  themeMeta.setAttribute("content", fast ? "#d83a3a" : "#1f8f4e");

  [...segments.children].forEach((el, i) => {
    el.className = "segment";
    el.classList.add(isFast(i) ? "fast" : "slow");
    if (elapsed >= TOTAL_SECONDS || i < index) el.classList.add("done");
    else if (i === index) el.classList.add("current");
  });

  if (running) animationFrame = requestAnimationFrame(render);
}

mainButton.addEventListener("click", () => {
  ensureAudio();

  if (accumulated >= TOTAL_SECONDS) {
    accumulated = 0;
    lastPhaseIndex = 0;
  }

  if (running) {
    accumulated = elapsedSeconds();
    running = false;
    stopAllAudio();
    releaseScreen();
    startedAt = null;
    cancelAnimationFrame(animationFrame);
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  } else {
    running = true;
    startedAt = Date.now();
    lastPhaseIndex = phaseIndexFor(accumulated);
    announcePhase(lastPhaseIndex, accumulated === 0);
    restartMetronome();
    keepScreenAwake();
  }
  render();
});

resetButton.addEventListener("click", () => {
  running = false;
  stopAllAudio();
  releaseScreen();
  accumulated = 0;
  startedAt = null;
  lastPhaseIndex = 0;
  cancelAnimationFrame(animationFrame);
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  render();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) { stopAllAudio(); releaseScreen(); }
  else { render(); restartMetronome(); keepScreenAwake(); }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js"));
}

render();
