// Integration test for balloon.js: loads the real balloon page scripts in a
// stubbed-browser vm sandbox (DOM, canvas, Web Speech, WebAudio, rAF), then
// drives a full 10-pop round. Verifies the game wires up without throwing and
// that popping awards exactly one shared sticker + persists.
// Run with: node tests/balloon-flow.test.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..');
const files = ['storage.js', 'stickers.js', 'tts.js', 'confetti.js', 'sounds.js',
    'board.js', 'balloon-logic.js', 'balloon.js'];
const sources = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n;\n');

// --- Browser stubs -------------------------------------------------------
const store = {};
function classList() {
    const set = new Set();
    return {
        add: c => set.add(c), remove: c => set.delete(c),
        contains: c => set.has(c),
        toggle: (c, force) => {
            const on = force === undefined ? !set.has(c) : force;
            if (on) set.add(c); else set.delete(c);
            return on;
        },
    };
}
function ctx2d() {
    return {
        clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {},
        fillRect() {}, beginPath() {}, arc() {}, ellipse() {}, fill() {},
        moveTo() {}, lineTo() {}, stroke() {}, fillText() {},
        set fillStyle(_) {}, set strokeStyle(_) {}, set globalAlpha(_) {},
        set lineWidth(_) {}, set font(_) {}, set textAlign(_) {}, set textBaseline(_) {},
    };
}
function makeEl() {
    return {
        className: '', textContent: '', innerHTML: '', value: '',
        width: 0, height: 0, style: {}, dataset: {}, children: [],
        classList: classList(),
        appendChild(c) { this.children.push(c); return c; },
        addEventListener() {}, focus() {}, closest() { return null; },
        getContext() { return ctx2d(); },
        getBoundingClientRect() { return { left: 0, top: 0 }; },
    };
}

const ids = ['balloon-canvas', 'balloon-progress', 'sticker-reveal',
    'sticker-reveal-face', 'board-btn', 'board-overlay', 'sticker-board',
    'board-close', 'board-progress', 'confetti-canvas'];
const els = {};
ids.forEach(id => { els[id] = makeEl(); });

// three speed buttons for querySelectorAll('.speed-btn')
const speedBtns = ['slow', 'medium', 'fast'].map(s => {
    const el = makeEl(); el.dataset.speed = s; return el;
});

const documentStub = {
    getElementById: id => els[id] || null,
    createElement: () => makeEl(),
    querySelectorAll: sel => (sel === '.speed-btn' ? speedBtns : []),
    addEventListener() {},
};

const speechSynthesis = {
    getVoices: () => [{ name: 'Microsoft Aria Online (Natural)', lang: 'en-US' }],
    speak: u => { if (u && u.onend) u.onend(); },
    cancel() {}, addEventListener() {},
};
function SpeechSynthesisUtterance(text) { this.text = text; }

function audioParam() {
    return { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
}
function AudioContextStub() {
    this.currentTime = 0; this.state = 'running'; this.destination = {};
    this.resume = () => {};
    this.createOscillator = () => ({
        type: '', frequency: audioParam(), connect() {}, start() {}, stop() {},
    });
    this.createGain = () => ({ gain: audioParam(), connect() {} });
}

const windowStub = {
    innerWidth: 800, innerHeight: 600, addEventListener() {},
    AudioContext: AudioContextStub, webkitAudioContext: AudioContextStub,
    SpeechRecognition: undefined, webkitSpeechRecognition: undefined,
};

const context = {
    document: documentStub, window: windowStub, speechSynthesis,
    SpeechSynthesisUtterance,
    localStorage: {
        getItem: k => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; },
    },
    requestAnimationFrame: () => 0, // no auto-loop; we drive frames by hand
    setTimeout, clearTimeout, console, Math, Promise, Set, Object, Array, JSON, RegExp,
};
context.globalThis = context;

// --- Driver appended into the same sandbox scope -------------------------
const driver = `
globalThis.__results = (() => {
    const r = [];

    // loaded + initialised without throwing; some balloons spawned
    r.push(['init spawned balloons', Array.isArray(balloons) && balloons.length > 0]);
    r.push(['speed defaults to slow', speedLevel === 'slow' && state.speed === 'slow']);

    // a key with no matching balloon is a harmless no-op
    const popsBefore = state.totalPops || 0;
    tryPopKey('1');                       // not a letter
    tryPopKey('{');                       // not a letter
    r.push(['non-letter key is a no-op', (state.totalPops || 0) === popsBefore]);

    // drive a full 10-pop round; manage the array as the render loop would
    for (let n = 1; n <= 10; n++) {
        if (!balloons.some(b => !b.popping)) spawnBalloon();
        const idx = balloons.findIndex(b => !b.popping);
        const before = state.totalPops || 0;
        popBalloonAt(idx);
        r.push(['pop ' + n + ' counted', (state.totalPops || 0) === before + 1]);
        balloons.splice(idx, 1); // simulate loop removing the popped balloon
    }

    r.push(['round flagged complete', round.roundComplete === true]);
    r.push(['locked during celebration', isLocked === true]);
    r.push(['totalPops == 10', state.totalPops === 10]);
    r.push(['totalRounds == 1', state.totalRounds === 1]);
    const totalStickers = Object.values(state.stickers).reduce((a, b) => a + b, 0);
    r.push(['exactly one sticker earned', totalStickers === 1]);

    const reloaded = loadState();
    r.push(['persisted to storage', reloaded.totalPops === 10 && reloaded.totalRounds === 1]);

    return r;
})();
`;

vm.runInNewContext(sources + driver, context, { filename: 'balloon-sandbox.js' });

const results = context.__results;
let failed = 0;
for (const [name, ok] of results) {
    console.log((ok ? '  ok   - ' : '  FAIL - ') + name);
    if (!ok) failed++;
}
console.log('\n' + (results.length - failed) + '/' + results.length + ' checks passed');
process.exit(failed ? 1 : 0);
