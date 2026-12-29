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
const rates = {"0.75":"075","1":"1","1.25":"125","1.75":"175","2":"2","2.25":"225"};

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
  audio.pause();
  mediaMode = "idle";
  mediaPhase = -1;
}

function playMedia(file, loop, mode, index, then) {
  stopAudio();
  if (!soundToggle.checked) return;
  const generation = audioGeneration;
  mediaMode = mode;
  mediaPhase = index;
  audio.loop = loop;
  audio.muted = false;
  audio.src = "audio/" + file + "?v=4";
  audio.onended = () => {
    if (generation === audioGeneration && then) then();
  };
  const failed = () => {
    if (generation !== audioGeneration) return;
    if (mode === "cue" && then && running) { then(); return; }
    mediaMode = "idle";
    message("Sunetul nu a pornit. Apasă din nou pe ritm sau pe Start.");
  };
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
  playMedia("beat-" + rates[selectedRate(index)] + ".wav", true, "beat", index);
}

// Use one media element throughout: its user-initiated playback is reused
// for cues and metronome, including automatic phase changes.
function playCue(fast, finished = false) {
  if (!soundToggle.checked) return;
  if (finished) {
    playMedia("cue-finish.wav", false, "finish", -1);
  } else {
    playMedia(fast ? "cue-fast.wav" : "cue-slow.wav", false, "cue",
      phaseIndexFor(elapsedSeconds()), () => { if (running) startMetronome(); });
  }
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
      if (running) startMetronome();
    });
    // Clicking an already selected rate also restores audio after interruption.
    option.addEventListener("click", () => {
      if (option.checked && running && audio.paused) {
        prepareAudioSession();
        startMetronome();
      }
    });
  }
}

soundToggle.addEventListener("change", () => {
  if (!soundToggle.checked) { stopAudio(); message(); }
  else if (running) { prepareAudioSession(); startMetronome(); }
});

voiceToggle.addEventListener("change", () => {
  if (!voiceToggle.checked && "speechSynthesis" in window) speechSynthesis.cancel();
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

function speak(text) {
  if (!voiceToggle.checked || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ro-RO";
    utterance.rate = 0.92;
    const recoverAudio = () => {
      if (running && soundToggle.checked && !document.hidden && audio.paused) startMetronome();
    };
    utterance.onend = recoverAudio;
    utterance.onerror = recoverAudio;
    speechSynthesis.speak(utterance);
  } catch (error) { console.warn("Indicații vocale indisponibile:", error); }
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
  stopAudio();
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
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  } else {
    running = true;
    startedAt = Date.now();
    lastPhaseIndex = phaseIndexFor(accumulated);
    announcePhase(lastPhaseIndex, accumulated === 0);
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
  if ("speechSynthesis" in window) speechSynthesis.cancel();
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
