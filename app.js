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
const audio = document.getElementById("metronomeAudio");
const slowRates = document.getElementById("slowRates");
const fastRates = document.getElementById("fastRates");
const audioNotice = document.getElementById("audioNotice");
let audioGeneration = 0;
let wakeLock = null;
let wakeLockPending = false;
let mediaMode = "idle";
let mediaPhase = -1;
// Original WAV header and one 45 ms tick from beat-1.wav (16 kHz mono PCM).
const tickWav = Uint8Array.from(atob("UklGRiTcBQBXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQDcBQAAAAEAAgADAAQABAAEAAQAAwACAAAA/v/9//v/+v/5//n/+v/7//3/AAADAAYACAAKAAsACwAKAAcABAAAAPz/9//z//D/7v/u//D/9P/5/wAABwAPABUAGgAdABwAGQATAAsAAAD0/+n/3v/W/9L/0v/X/+H/7/8AABMAJgA3AEQASwBLAEMAMwAcAAAA4f/D/6f/kv+H/4f/lP+u/9P/AAAyAGMAkACxAMMAwwCuAIUASQAAAK//X/8Y/+H+xP7E/ub+Kf+K/wAAggAEAXgB0AEAAv8ByAFbAcAAAAAt/1v+oP0S/cT8xvwf/c79yv4AAFUBqQLYA70EOwU4BagEjQP1AQAA2P2y+8n5VfiK94/3d/hB+tX8AAB9A/cGDgpoDLANqA0xDEsJIAUAAFv6vPS77+/r3Ono6Ujs9/C19wAAlQgaENwVWRlKGqkYsRTUDrAHAACF+Pfx8uzo6Rbpger37RPzTPkAAIUGPAybEEIT+RO8ErgPRAvXBQAAUfpX9YbxN++Y7qzvTfIv9un6AAD0BEsJngyhDiwPOw7xC48IcAQAAK/75vcB9UDzx/KY85j1i/gi/AAAwwMPB5YJHQuHC9AKEgmABl8DAAC4/Nn5pvdQ9vT1lPYY+FX6EP0AANwCXQVIB3EIwQg3COQG8ASQAgAAgv1T+6f5pPhe+Nf4/vmy+8X9AAAsAhMEiAVqBqcGPQY8BcAD8gEAABv+c/wu+2n6NPqQ+nD7u/xO/gAApgEYAzQE3wQOBb0E+gPaAnoBAACQ/k39VvzB+5n73vuJ/IT9tv4AAEEBWgIxA7QD1wOaAwUDKgIfAQAA6P7z/Tj9xvyo/N38Xv0d/gX/AAD0AMkBbQLQAusCvAJMAqUB2gAAACz/cf7j/Y39df2e/QD+kf5C/wAAuQBbAdgBIwI3AhQCvgFAAaYAAABf/9H+Zf4j/hL+MP57/un+b/8AAI0ACAFmAZ8BrwGUAVMB8wB+AAAAhf8a/8j+lv6J/qD+2P4s/5L/AABrAMgAEAE8AUcBMwECAbkAYAAAAKP/Uf8T/+3+4/70/h//X/+t/wAAUQCYAM8A8AD5AOkAxACMAEkAAAC5/3v/TP8v/yf/Nf9V/4b/wf8AAD4AdACdALYAvQCxAJUAawA3AAAAyv+b/3f/Yf9b/2b/fv+j/9D/AAAvAFgAdwCKAI8AhwBxAFEAKgAAANf/s/+Y/4f/g/+L/57/uf/b/wAAJABDAFsAaQBtAGYAVgA9ACAAAADh/8b/sf+k/6H/p/+1/8r/5P8AABsAMwBFAFAAUwBOAEEALwAYAAAA6P/U/8T/uv+4/7z/x//X/+v/AAAVACcANAA9AD8AOwAyACMAEgAAAO7/3v/S/8v/yf/N/9X/4f/w/wAAEAAdACgALgAwAC0AJgAbAA4AAADy/+b/3f/Y/9b/2f/f/+n/9P8AAAwAFgAeACMAJAAiAB0AFAALAAAA9v/t/+b/4f/g/+L/5//u//f/AAAJABEAFwAbABwAGgAWABAACAAAAPj/8f/s/+n/6P/p/+3/8v/5/wAABwANABEAFAAVABQAEAAMAAYAAAD6//X/8f/u/+7/7//y//b/+/8AAAUACgANAA8AEAAPAA0ACQAFAAAA+//4//T/8//y//P/9f/4//z/AAAEAAcACgAMAAwACwAKAAcABAAAAP3/+v/3//b/9f/2//j/+v/9/wAAAwAGAAgACQAJAAkABwAFAAMAAAD9//v/+f/4//j/+P/6//v//v8AAAIABAAGAAcABwAHAAUABAACAAAA/v/8//v/+v/6//r/+//9//7/AAACAAMABAAFAAUABQAEAAMAAgAAAP7//f/8//z/+//8//z//f///wAAAQACAAMABAAEAAQAAwACAAEAAAD///7//f/9//z//f/9//7///8="), c => c.charCodeAt(0));
let trackURL = null;

function phaseTrack(rate) {
  const hz = 16000;
  const bytes = new Uint8Array(44 + PHASE_SECONDS * hz * 2);
  bytes.set(tickWav.subarray(0, 44));
  const header = new DataView(bytes.buffer);
  header.setUint32(4, bytes.length - 8, true);
  header.setUint32(40, bytes.length - 44, true);
  const tick = tickWav.subarray(44);
  for (let i = 0; i < PHASE_SECONDS * rate; i++) {
    bytes.set(tick, 44 + 2 * Math.round(i * hz / rate));
  }
  return new Blob([bytes], {type: "audio/wav"});
}

function prepareAudioSession() {
  // On supported Safari versions, request the playback audio route instead
  // of relying on the default ambient/Web Audio route.
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
}

function message(text = "") {
  audioNotice.textContent = text;
  audioNotice.hidden = !text;
}

function stopAudio() {
  audioGeneration++;
  audio.onended = null;
  audio.onerror = null;
  audio.pause();
  if (trackURL) {
    URL.revokeObjectURL(trackURL);
    trackURL = null;
  }
  mediaMode = "idle";
  mediaPhase = -1;
}

function playMedia(file, mode, index, then) {
  stopAudio();
  if (!(mode === "voice" ? voiceToggle.checked : soundToggle.checked)) return;
  const generation = audioGeneration;
  mediaMode = mode;
  mediaPhase = index;
  audio.loop = false;
  audio.muted = false;
  if (mode === "beat") {
    trackURL = URL.createObjectURL(file);
    audio.src = trackURL;
  } else {
    audio.src = "audio/" + file + "?v=4";
  }
  audio.onended = () => {
    if (generation === audioGeneration && then) then();
  };
  const failed = () => {
    if (generation !== audioGeneration) return;
    if (then) { then(); return; }
    mediaMode = "idle";
    message("Sunetul nu a pornit. Apasă din nou pe ritm sau pe Start.");
  };
  audio.onerror = failed;
  try {
    const promise = audio.play();
    if (promise && typeof promise.then === "function") promise.then(() => {
      if (generation === audioGeneration) message();
    }).catch(failed);
  } catch { failed(); }
}

function selectedRate(index) {
  const name = isFast(index) ? "fastRate" : "slowRate";
  const option = document.querySelector('input[name="' + name + '"]:checked');
  return option ? option.value : (isFast(index) ? "1.75" : "1");
}

function startMetronome() {
  if (!running || !soundToggle.checked || document.hidden) { stopAudio(); return; }
  const elapsed = elapsedSeconds();
  if (elapsed >= TOTAL_SECONDS) { stopAudio(); return; }
  const index = phaseIndexFor(elapsed);
  playMedia(phaseTrack(Number(selectedRate(index))), "beat", index);
}

// One unlocked audio element plays the original signal, the recorded voice,
// and then the continuous metronome. The countdown never waits for audio.
function playVoice(index, finished = false) {
  const next = () => { if (!finished && running) startMetronome(); else stopAudio(); };
  if (!voiceToggle.checked) { next(); return; }
  playMedia(finished ? "voice-finish.mp3" : "voice-" + index + ".mp3",
    "voice", finished ? -1 : index, next);
}

function playCue(index, finished = false) {
  const next = () => playVoice(index, finished);
  if (!soundToggle.checked) { next(); return; }
  playMedia(finished ? "cue-finish.wav" : (isFast(index) ? "cue-fast.wav" : "cue-slow.wav"),
    "cue", finished ? -1 : index, next);
}

for (const name of ["slowRate", "fastRate"]) {
  const options = document.querySelectorAll('input[name="' + name + '"]');
  let saved = null;
  try { saved = localStorage.getItem("jw-" + name); } catch {}
  for (const option of options) {
    if (option.value === saved) option.checked = true;
    option.addEventListener("change", () => {
      if (!option.checked) return;
      try { localStorage.setItem("jw-" + name, option.value); } catch {}
      prepareAudioSession();
      if (running && mediaMode !== "cue" && mediaMode !== "voice") startMetronome();
    });
    // Clicking an already selected rate also restores audio after interruption.
    option.addEventListener("click", () => {
      if (option.checked && running && audio.paused && mediaMode !== "cue" && mediaMode !== "voice") {
        prepareAudioSession();
        startMetronome();
      }
    });
  }
}

soundToggle.addEventListener("change", () => {
  if (!soundToggle.checked) {
    if (mediaMode === "cue") {
      const index = mediaPhase;
      playVoice(index, index === -1);
    } else if (mediaMode !== "voice") stopAudio();
    message();
  } else if (running && mediaMode !== "voice" && mediaMode !== "cue") {
    prepareAudioSession(); startMetronome();
  }
});

voiceToggle.addEventListener("change", () => {
  if (!voiceToggle.checked && mediaMode === "voice") {
    stopAudio();
    if (running) startMetronome();
  }
});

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

function announcePhase(index) {
  playCue(index);
  if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
}

function finishWorkout() {
  running = false;
  stopAudio();
  releaseScreen();
  accumulated = TOTAL_SECONDS;
  startedAt = null;
  cancelAnimationFrame(animationFrame);
  playCue(-1, true);
  if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 300]);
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
  }

  slowRates.hidden = fast || elapsed >= TOTAL_SECONDS;
  fastRates.hidden = !fast || elapsed >= TOTAL_SECONDS;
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
  prepareAudioSession();
  message();

  if (accumulated >= TOTAL_SECONDS) {
    accumulated = 0;
    lastPhaseIndex = 0;
  }

  if (running) {
    accumulated = elapsedSeconds();
    running = false;
    stopAudio();
    releaseScreen();
    startedAt = null;
    cancelAnimationFrame(animationFrame);
  } else {
    running = true;
    startedAt = Date.now();
    lastPhaseIndex = phaseIndexFor(accumulated);
    announcePhase(lastPhaseIndex);
    keepScreenAwake();
  }
  render();
});

resetButton.addEventListener("click", () => {
  running = false;
  stopAudio();
  releaseScreen();
  message();
  accumulated = 0;
  startedAt = null;
  lastPhaseIndex = 0;
  cancelAnimationFrame(animationFrame);
  render();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopAudio();
    releaseScreen();
  } else {
    render();
    if (running && mediaMode === "idle") startMetronome();
    keepScreenAwake();
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js"));
}

render();
