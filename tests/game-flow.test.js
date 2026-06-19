// Integration test for spelling.js: drives a full round through stubbed browser
// APIs (DOM, Web Speech, canvas) inside a vm sandbox. Verifies the bug-fix
// guards (init guard, celebration lock, empty-submit) and the round/sticker/
// persistence engine end to end.
// Run with: node tests/game-flow.test.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const dir = path.join(__dirname, '..');
const sources = ['words.js', 'storage.js', 'stickers.js', 'tts.js', 'confetti.js', 'board.js', 'spelling.js']
    .map(f => fs.readFileSync(path.join(dir, f), 'utf8'))
    .join('\n;\n');

// --- Browser stubs -------------------------------------------------------
const store = {};
function classList() {
    const set = new Set();
    return {
        add: c => set.add(c),
        remove: c => set.delete(c),
        contains: c => set.has(c),
        toggle: (c, force) => {
            const on = force === undefined ? !set.has(c) : force;
            if (on) set.add(c); else set.delete(c);
            return on;
        },
    };
}
function makeEl() {
    return {
        className: '', textContent: '', innerHTML: '', value: '',
        offsetHeight: 0, style: {}, children: [], classList: classList(),
        appendChild(c) { this.children.push(c); return c; },
        addEventListener() {},
        focus() {},
        closest() { return null; },
        getContext() {
            return {
                clearRect() {}, save() {}, restore() {}, translate() {},
                rotate() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {},
                set fillStyle(_) {}, set globalAlpha(_) {},
            };
        },
    };
}

const ids = ['target-word', 'word-input', 'message', 'speak-btn', 'go-btn',
    'progress-bar', 'sticker-reveal', 'sticker-reveal-face', 'board-btn',
    'board-overlay', 'sticker-board', 'board-close', 'board-progress',
    'mic-indicator', 'confetti-canvas'];
const els = {};
ids.forEach(id => { els[id] = makeEl(); });
// progress bar needs 5 segment children
els['progress-bar'].children = [makeEl(), makeEl(), makeEl(), makeEl(), makeEl()];

const documentStub = {
    getElementById: id => els[id] || null,
    createElement: () => makeEl(),
    addEventListener() {},
};

const speechSynthesis = {
    getVoices: () => [{ name: 'Microsoft Aria Online (Natural)', lang: 'en-US' }],
    speak: u => { if (u && u.onend) u.onend(); },
    cancel() {},
    addEventListener() {},
};
function SpeechSynthesisUtterance(text) { this.text = text; }

const windowStub = {
    innerWidth: 800, innerHeight: 600,
    addEventListener() {},
    SpeechRecognition: undefined, webkitSpeechRecognition: undefined,
};

const context = {
    document: documentStub,
    window: windowStub,
    speechSynthesis,
    SpeechSynthesisUtterance,
    localStorage: {
        getItem: k => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; },
    },
    requestAnimationFrame: () => 0,
    setTimeout, clearTimeout, console, Math, Promise, Set, Object, Array, JSON,
};
context.globalThis = context;

// --- Driver appended into the same sandbox scope -------------------------
const driver = `
globalThis.__run = (async () => {
    const r = [];
    const tick = ms => new Promise(res => setTimeout(res, ms));

    // init guard: calling initGame again must not reshuffle / restart
    const swRef = shuffledWords;
    initGame();
    r.push(['init guard is a no-op', shuffledWords === swRef && gameStarted === true]);

    // empty submit must be ignored (no "Try again")
    wordInput.value = '';
    checkAnswer();
    r.push(['empty submit ignored', messageEl.textContent === '']);

    // spell 5 words correctly -> one completed round
    for (let n = 1; n <= 5; n++) {
        const target = shuffledWords[currentWordIndex];
        wordInput.value = target;
        checkAnswer();
        r.push(['locked after correct #' + n, isLocked === true]);

        // a second submit during the lock must be ignored (no double-advance)
        const idxBefore = currentWordIndex;
        wordInput.value = shuffledWords[currentWordIndex];
        checkAnswer();
        r.push(['no double-advance while locked #' + n, currentWordIndex === idxBefore]);

        await tick(n < 5 ? 2200 : 3100); // wait out the celebration/reveal
        r.push(['unlocked after celebration #' + n, isLocked === false]);
    }

    r.push(['roundProgress reset to 0', roundProgress === 0]);
    r.push(['totalWords == 5', state.totalWords === 5]);
    r.push(['totalRounds == 1', state.totalRounds === 1]);
    const totalStickers = Object.values(state.stickers).reduce((a, b) => a + b, 0);
    r.push(['exactly one sticker earned', totalStickers === 1]);

    const reloaded = loadState();
    r.push(['persisted to storage', reloaded.totalRounds === 1 && reloaded.totalWords === 5]);

    globalThis.__results = r;
})();
`;

vm.runInNewContext(sources + driver, context, { filename: 'sandbox.js' });

(async () => {
    await context.__run;
    const results = context.__results;
    let failed = 0;
    for (const [name, ok] of results) {
        console.log((ok ? '  ok   - ' : '  FAIL - ') + name);
        if (!ok) failed++;
    }
    console.log('\n' + (results.length - failed) + '/' + results.length + ' checks passed');
    process.exit(failed ? 1 : 0);
})();
