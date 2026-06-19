// Balloon Pop — pure game logic (no DOM, no canvas), so it's unit-testable.
// balloon.js handles rendering/animation and calls into these helpers.
// Exposed as globals for the browser + module.exports for Node tests
// (same pattern as storage.js / stickers.js).

const BALLOON_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const BALLOON_ROUND_SIZE = 10; // pops per round -> one sticker

// Base upward speed (px/frame at ~60fps) per level. Slow is the default.
const SPEED_LEVELS = { slow: 0.6, medium: 1.1, fast: 1.8 };

function speedBase(level) {
    return SPEED_LEVELS[level] || SPEED_LEVELS.slow;
}

// A balloon's actual rise speed = base x (1 +/- 0.15) so they look lively
// without ever exceeding the chosen level. rnd injectable for testing.
function jitterSpeed(base, rnd = Math.random) {
    const factor = 1 + (rnd() * 2 - 1) * 0.15;
    return base * factor;
}

// Pick a letter not already shown by any on-screen balloon, so a keypress maps
// to exactly one balloon. Returns null if every letter is somehow taken.
function pickSpawnLetter(activeLetters, rnd = Math.random) {
    const taken = new Set(activeLetters);
    const available = BALLOON_ALPHABET.filter(l => !taken.has(l));
    if (available.length === 0) return null;
    return available[Math.floor(rnd() * available.length)];
}

// Resolve a key press against the balloons on screen.
// Returns the index of the balloon to pop, or -1 for a harmless no-op.
// If two ever share a letter, the highest (smallest y) pops.
function resolvePop(balloons, key) {
    const letter = String(key).toUpperCase();
    let best = -1;
    for (let i = 0; i < balloons.length; i++) {
        if (balloons[i].letter !== letter) continue;
        if (best === -1 || balloons[i].y < balloons[best].y) best = i;
    }
    return best;
}

// Has a rising balloon drifted fully off the top edge? (removed, no penalty)
function isOffTop(balloon) {
    return (balloon.y + (balloon.r || 0)) < 0;
}

// --- Round/score state (pure) ---
function createRound() {
    return { pops: 0, roundComplete: false };
}

// Count one pop; flags roundComplete when the target is reached.
function registerPop(round) {
    round.pops += 1;
    round.roundComplete = round.pops >= BALLOON_ROUND_SIZE;
    return round;
}

function resetRound(round) {
    round.pops = 0;
    round.roundComplete = false;
    return round;
}

// Node test hook (ignored by the browser).
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BALLOON_ALPHABET, BALLOON_ROUND_SIZE, SPEED_LEVELS,
        speedBase, jitterSpeed, pickSpawnLetter, resolvePop,
        isOffTop, createRound, registerPop, resetRound,
    };
}
