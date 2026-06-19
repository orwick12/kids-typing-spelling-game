// Balloon Pop game loop: balloons drift up, pop on a matching key/tap, and
// every 10 pops earns a shared sticker. No clock, no failure state — missed
// balloons just float away. Pure logic is in balloon-logic.js; shared engine
// in tts.js / confetti.js / sounds.js / board.js. Plain <script>, runs on file://.

// --- State ---
let state = loadState();
const round = createRound();
const balloons = [];
let speedLevel = state.speed || 'slow';
let isLocked = false;   // blocks popping during the round-complete celebration
let lastSpawnFrame = 0;
let frame = 0;
let nextId = 1;

const TARGET_ON_SCREEN = 5;
const SPAWN_INTERVAL_MS = 700;
const BALLOON_COLORS = ['#ff6b9d', '#ffd166', '#7ee8a2', '#6ec1ff', '#c79bff', '#ff9f7e'];

// --- DOM ---
const canvas = document.getElementById('balloon-canvas');
const ctx = canvas.getContext('2d');
const progressEl = document.getElementById('balloon-progress');
const stickerRevealEl = document.getElementById('sticker-reveal');
const stickerRevealFaceEl = document.getElementById('sticker-reveal-face');

function resizeBalloonCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeBalloonCanvas();
window.addEventListener('resize', resizeBalloonCanvas);

// --- Sticker board (shared collection) ---
const board = setupBoard(() => state);

// --- Progress UI (10 segments, one per pop) ---
function buildProgress() {
    progressEl.innerHTML = '';
    for (let i = 0; i < BALLOON_ROUND_SIZE; i++) {
        const seg = document.createElement('span');
        seg.className = 'segment';
        progressEl.appendChild(seg);
    }
}

function updateProgress() {
    const segs = progressEl.children;
    for (let i = 0; i < segs.length; i++) {
        segs[i].classList.toggle('filled', i < round.pops);
    }
}

// --- Speed picker (defaults to Slow; persisted) ---
function setSpeed(level) {
    speedLevel = level;
    state.speed = level;
    saveState(state);
    document.querySelectorAll('.speed-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.speed === level);
    });
}

document.querySelectorAll('.speed-btn').forEach(b => {
    b.addEventListener('click', () => setSpeed(b.dataset.speed));
});

// --- Balloons ---
function activeLetters() {
    return balloons.filter(b => !b.popping).map(b => b.letter);
}

function spawnBalloon() {
    const letter = pickSpawnLetter(activeLetters());
    if (!letter) return;
    const r = 44;
    const x = r + Math.random() * Math.max(canvas.width - 2 * r, 1);
    balloons.push({
        id: nextId++,
        letter,
        x,
        baseX: x,
        y: canvas.height + r,
        r,
        color: BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
        speed: jitterSpeed(speedBase(speedLevel)),
        sway: Math.random() * 30 + 10,
        swayPhase: Math.random() * Math.PI * 2,
        popping: false,
        popT: 0,
    });
}

// --- Popping ---
function popBalloonAt(index) {
    const b = balloons[index];
    if (!b || b.popping) return;
    b.popping = true;

    launchBurst(b.x, b.y, 20);
    playPop();
    speak(b.letter, 1.2); // short + interruptible: rapid pops cancel the prior letter

    state.totalPops = (state.totalPops || 0) + 1;
    registerPop(round);
    updateProgress();

    if (round.roundComplete) {
        completeRound();
    } else {
        saveState(state);
    }
}

function tryPopKey(key) {
    if (isLocked || board.isOpen()) return;
    if (!/^[a-zA-Z]$/.test(key)) return; // ignore non-letters
    const idx = resolvePop(balloons, key);
    if (idx !== -1) popBalloonAt(idx); // no match -> harmless no-op
}

function completeRound() {
    isLocked = true;
    const sticker = randomSticker();
    addSticker(state, sticker);
    state.totalRounds = (state.totalRounds || 0) + 1;
    saveState(state);

    launchConfetti();
    speak('Wonderful! You earned a sticker!', 0.95);
    revealSticker(sticker);
}

function revealSticker(sticker) {
    stickerRevealFaceEl.textContent = sticker;
    stickerRevealEl.classList.add('show');
    setTimeout(() => {
        stickerRevealEl.classList.remove('show');
        resetRound(round);
        updateProgress();
        isLocked = false;
    }, 2800);
}

// --- Input: keyboard + tap/click ---
document.addEventListener('keydown', (e) => {
    if (e.key && e.key.length === 1) tryPopKey(e.key);
});

canvas.addEventListener('pointerdown', (e) => {
    if (isLocked || board.isOpen()) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    for (let i = balloons.length - 1; i >= 0; i--) { // topmost first
        const b = balloons[i];
        if (b.popping) continue;
        const dx = px - b.x, dy = py - b.y;
        if (dx * dx + dy * dy <= b.r * b.r) { popBalloonAt(i); break; }
    }
});

// --- Render ---
function drawBalloon(b) {
    let scale = 1, alpha = 1;
    if (b.popping) { scale = 1 + b.popT * 0.6; alpha = 1 - b.popT; }

    ctx.save();
    ctx.globalAlpha = Math.max(alpha, 0);

    // string
    ctx.strokeStyle = 'rgba(120, 100, 140, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + b.r * scale);
    ctx.lineTo(b.x, b.y + b.r * scale + 26);
    ctx.stroke();

    // body
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, b.r * 0.85 * scale, b.r * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x - b.r * 0.28, b.y - b.r * 0.32, b.r * 0.18, b.r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // letter
    ctx.fillStyle = '#fff';
    ctx.font = 'bold ' + Math.round(b.r * 0.95 * scale) + 'px Nunito, Quicksand, Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.letter, b.x, b.y);

    ctx.restore();
}

function loop() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        if (b.popping) {
            b.popT += 0.08;
            if (b.popT >= 1) { balloons.splice(i, 1); continue; }
        } else {
            b.y -= b.speed;
            b.x = b.baseX + Math.sin(frame * 0.02 + b.swayPhase) * b.sway;
            if (isOffTop(b)) { balloons.splice(i, 1); continue; } // floated away, no penalty
        }
        drawBalloon(b);
    }

    // Keep the sky populated (paused during the round-complete celebration).
    if (!isLocked && balloons.length < TARGET_ON_SCREEN &&
        (frame - lastSpawnFrame) * (1000 / 60) > SPAWN_INTERVAL_MS) {
        spawnBalloon();
        lastSpawnFrame = frame;
    }

    requestAnimationFrame(loop);
}

// --- Init ---
buildProgress();
updateProgress();
setSpeed(speedLevel);
for (let i = 0; i < 3; i++) spawnBalloon();
requestAnimationFrame(loop);

function greetBalloon() { speak('Pop the balloons!', 1.0); }
if (speechSynthesis.getVoices().length > 0) {
    greetBalloon();
} else {
    speechSynthesis.addEventListener('voiceschanged', greetBalloon, { once: true });
}
