// Logic tests for the pure modules (words, storage, stickers).
// Run with: node tests/logic.test.js
// spelling.js / balloon.js are DOM/Web-Speech bound and covered by the
// game-flow / balloon-flow integration tests instead.

const assert = require('assert');
const path = require('path');

// --- Minimal browser stubs so the modules can load under node ---
const store = {};
global.localStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; },
};

// Tiny DOM stub — just enough for stickers.renderBoard().
function makeEl() {
    return {
        className: '',
        textContent: '',
        children: [],
        innerHTML: '',
        appendChild(c) { this.children.push(c); return c; },
    };
}
global.document = { createElement: makeEl };

const { WORDS, RAW_WORDS, DEFINITIONS } = require(path.join('..', 'words.js'));
const storage = require(path.join('..', 'storage.js'));
const stickers = require(path.join('..', 'stickers.js'));

let passed = 0;
function check(name, fn) {
    fn();
    passed++;
    console.log('  ok -', name);
}

console.log('words.js');
check('WORDS has no duplicates', () => {
    assert.strictEqual(new Set(WORDS).size, WORDS.length);
});
check('dedup actually removed something', () => {
    assert.ok(WORDS.length < RAW_WORDS.length, 'expected dedup to shrink the list');
});
check('known duplicate "cat" appears once', () => {
    assert.strictEqual(WORDS.filter(w => w === 'cat').length, 1);
});
check('every word is non-empty', () => {
    assert.ok(WORDS.every(w => typeof w === 'string' && w.length > 0));
});

console.log('storage.js');
check('default state shape', () => {
    const s = storage.defaultState();
    assert.deepStrictEqual(s, {
        stickers: {}, totalWords: 0, totalRounds: 0,
        totalPops: 0, speed: 'slow', totalNotes: 0
    });
});
check('old saves migrate to new defaults', () => {
    // A v2-shape save (no totalPops/speed/totalNotes) must load with sensible
    // defaults and keep its shared stickers — no data loss for existing players.
    store[storage.STORAGE_KEY] = JSON.stringify({
        stickers: { '⭐': 3 }, totalWords: 12, totalRounds: 2
    });
    const loaded = storage.loadState();
    assert.strictEqual(loaded.totalPops, 0);
    assert.strictEqual(loaded.speed, 'slow');
    assert.strictEqual(loaded.totalNotes, 0);
    assert.strictEqual(loaded.stickers['⭐'], 3);
    assert.strictEqual(loaded.totalWords, 12);
});
check('load returns default when empty', () => {
    delete store[storage.STORAGE_KEY];
    assert.deepStrictEqual(storage.loadState(), storage.defaultState());
});
check('save then load round-trips', () => {
    const s = storage.defaultState();
    s.totalWords = 7;
    storage.addSticker(s, '⭐');
    storage.addSticker(s, '⭐');
    storage.saveState(s);
    const loaded = storage.loadState();
    assert.strictEqual(loaded.totalWords, 7);
    assert.strictEqual(loaded.stickers['⭐'], 2);
});
check('corrupt data falls back to default', () => {
    store[storage.STORAGE_KEY] = '{not json';
    assert.deepStrictEqual(storage.loadState(), storage.defaultState());
});
check('addSticker increments count', () => {
    const s = storage.defaultState();
    storage.addSticker(s, '🦄');
    storage.addSticker(s, '🦄');
    storage.addSticker(s, '🌈');
    assert.strictEqual(s.stickers['🦄'], 2);
    assert.strictEqual(s.stickers['🌈'], 1);
});

console.log('stickers.js');
check('randomSticker is always in the set', () => {
    for (let i = 0; i < 200; i++) {
        assert.ok(stickers.STICKERS.includes(stickers.randomSticker()));
    }
});
check('earnedCount counts distinct earned stickers', () => {
    const s = storage.defaultState();
    storage.addSticker(s, stickers.STICKERS[0]);
    storage.addSticker(s, stickers.STICKERS[0]);
    storage.addSticker(s, stickers.STICKERS[1]);
    assert.strictEqual(stickers.earnedCount(s), 2);
});
check('renderBoard makes one slot per sticker', () => {
    const s = storage.defaultState();
    storage.addSticker(s, stickers.STICKERS[0]);
    storage.addSticker(s, stickers.STICKERS[0]); // count > 1 -> badge
    const container = makeEl();
    stickers.renderBoard(s, container);
    assert.strictEqual(container.children.length, stickers.STICKERS.length);
    // earned slot has class 'earned', locked slots 'locked'
    assert.ok(container.children[0].className.includes('earned'));
    assert.ok(container.children[container.children.length - 1].className.includes('locked'));
});

console.log('\nALL PASSED:', passed, 'checks');
