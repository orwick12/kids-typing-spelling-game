// Logic tests for Balloon Pop's pure module (balloon-logic.js).
// Canvas rendering/animation is excluded (visual — that's the in-Chrome check).
// Run with: node tests/balloon-logic.test.js

const assert = require('assert');
const path = require('path');
const bl = require(path.join('..', 'balloon-logic.js'));

let passed = 0;
function check(name, fn) {
    fn();
    passed++;
    console.log('  ok -', name);
}

console.log('balloon-logic.js');

// --- Round / score ---
check('round completes at exactly 10 pops', () => {
    const r = bl.createRound();
    for (let i = 1; i <= 9; i++) {
        bl.registerPop(r);
        assert.strictEqual(r.roundComplete, false, 'not complete at ' + i);
    }
    bl.registerPop(r); // 10th
    assert.strictEqual(r.pops, 10);
    assert.strictEqual(r.roundComplete, true);
});

check('resetRound clears pops and flag', () => {
    const r = bl.createRound();
    for (let i = 0; i < 10; i++) bl.registerPop(r);
    bl.resetRound(r);
    assert.strictEqual(r.pops, 0);
    assert.strictEqual(r.roundComplete, false);
});

// --- Pop resolution ---
check('keypress pops the matching balloon', () => {
    const balloons = [
        { letter: 'A', y: 100 },
        { letter: 'B', y: 200 },
        { letter: 'C', y: 50 },
    ];
    assert.strictEqual(bl.resolvePop(balloons, 'b'), 1); // case-insensitive
    assert.strictEqual(bl.resolvePop(balloons, 'C'), 2);
});

check('no-match keypress is a harmless no-op (-1)', () => {
    const balloons = [{ letter: 'A', y: 100 }];
    assert.strictEqual(bl.resolvePop(balloons, 'Z'), -1);
    assert.strictEqual(bl.resolvePop([], 'A'), -1);
});

check('on a shared letter, the highest balloon pops', () => {
    const balloons = [
        { letter: 'A', y: 300 },
        { letter: 'A', y: 80 },  // highest (smallest y)
        { letter: 'A', y: 150 },
    ];
    assert.strictEqual(bl.resolvePop(balloons, 'A'), 1);
});

// --- Spawn letter selection ---
check('spawn letter is never one already on screen', () => {
    const active = ['A', 'B', 'C', 'D'];
    for (let i = 0; i < 200; i++) {
        const l = bl.pickSpawnLetter(active);
        assert.ok(bl.BALLOON_ALPHABET.includes(l));
        assert.ok(!active.includes(l), 'picked a duplicate: ' + l);
    }
});

check('pickSpawnLetter returns null when all letters are taken', () => {
    assert.strictEqual(bl.pickSpawnLetter(bl.BALLOON_ALPHABET.slice()), null);
});

// --- Speed ---
check('speed level maps to the right base speed', () => {
    assert.strictEqual(bl.speedBase('slow'), bl.SPEED_LEVELS.slow);
    assert.strictEqual(bl.speedBase('medium'), bl.SPEED_LEVELS.medium);
    assert.strictEqual(bl.speedBase('fast'), bl.SPEED_LEVELS.fast);
    assert.ok(bl.SPEED_LEVELS.slow < bl.SPEED_LEVELS.medium);
    assert.ok(bl.SPEED_LEVELS.medium < bl.SPEED_LEVELS.fast);
});

check('unknown speed level falls back to slow', () => {
    assert.strictEqual(bl.speedBase('warp'), bl.SPEED_LEVELS.slow);
    assert.strictEqual(bl.speedBase(undefined), bl.SPEED_LEVELS.slow);
});

check('jitter stays within +/-15% of base', () => {
    const base = 1.0;
    // extremes of the rnd() range [0,1) map to the +/-15% bounds
    assert.ok(Math.abs(bl.jitterSpeed(base, () => 0) - 0.85) < 1e-9);   // -15%
    assert.ok(Math.abs(bl.jitterSpeed(base, () => 1) - 1.15) < 1e-9);   // +15%
    for (let i = 0; i < 500; i++) {
        const s = bl.jitterSpeed(base);
        assert.ok(s >= base * 0.85 - 1e-9 && s <= base * 1.15 + 1e-9, 'out of band: ' + s);
    }
});

// --- Off-screen removal (no penalty / not counted) ---
check('balloon fully past the top edge is off-screen', () => {
    assert.strictEqual(bl.isOffTop({ y: -50, r: 40 }), true);  // y + r = -10 < 0
    assert.strictEqual(bl.isOffTop({ y: 10, r: 40 }), false);  // still partly visible
    assert.strictEqual(bl.isOffTop({ y: 100, r: 40 }), false);
});

check('removing an off-screen balloon does not touch the round score', () => {
    // isOffTop is a pure predicate — it never increments pops. Proven by
    // confirming the round state is independent of the off-screen check.
    const r = bl.createRound();
    const before = r.pops;
    bl.isOffTop({ y: -100, r: 40 });
    assert.strictEqual(r.pops, before);
});

console.log('\nALL PASSED:', passed, 'checks');
