// Integration test for piano.js: loads the real Letter Piano page scripts in a
// stubbed-browser vm sandbox (DOM, canvas, WebAudio, Web Speech, rAF), then plays
// a full song. Verifies the page wires up without throwing, a wrong key sounds but
// doesn't advance, and finishing a song awards exactly one shared sticker + persists.
// Run with: node tests/piano-flow.test.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..');
const files = ['storage.js', 'stickers.js', 'tts.js', 'confetti.js', 'sounds.js',
    'board.js', 'songs.js', 'piano-logic.js', 'piano.js'];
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
    const el = {
        className: '', textContent: '', value: '', _html: '',
        width: 0, height: 0, offsetWidth: 0, style: {}, dataset: {}, children: [],
        hidden: false, classList: classList(),
        appendChild(c) { this.children.push(c); return c; },
        addEventListener() {}, focus() {}, preventDefault() {},
        getContext() { return ctx2d(); },
        getBoundingClientRect() { return { left: 0, top: 0, width: 80, height: 200 }; },
        querySelector(sel) {
            const m = /data-note="([A-G])"/.exec(sel);
            if (m) return this.children.find(c => c.dataset && c.dataset.note === m[1]) || null;
            return this.children[0] || null;
        },
        querySelectorAll(sel) {
            if (sel.indexOf('piano-key') !== -1) {
                return this.children.filter(c => (c.className || '').indexOf('piano-key') !== -1);
            }
            return this.children.slice();
        },
    };
    Object.defineProperty(el, 'innerHTML', {
        get() { return this._html; },
        set(v) { this._html = v; if (v === '') this.children.length = 0; },
    });
    return el;
}

const ids = ['song-menu', 'song-tiles', 'piano-view', 'piano', 'piano-progress',
    'now-playing', 'back-btn', 'sticker-reveal', 'sticker-reveal-face', 'board-btn',
    'board-overlay', 'sticker-board', 'board-close', 'board-progress', 'confetti-canvas'];
const els = {};
ids.forEach(id => { els[id] = makeEl(); });

const documentStub = {
    getElementById: id => els[id] || null,
    createElement: () => makeEl(),
    querySelectorAll: () => [],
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
        type: '', frequency: audioParam(), detune: audioParam(),
        connect() {}, start() {}, stop() {},
    });
    this.createGain = () => ({ gain: audioParam(), connect() {} });
}

const windowStub = {
    innerWidth: 900, innerHeight: 600, addEventListener() {},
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
    requestAnimationFrame: () => 0,
    setTimeout, clearTimeout, console, Math, Promise, Set, Object, Array, JSON, RegExp,
};
context.globalThis = context;

// --- Driver --------------------------------------------------------------
const driver = `
globalThis.__results = (() => {
    const r = [];

    // built at load
    r.push(['menu has a tile per song + free play', songTilesEl.children.length === SONGS.length + 1]);
    r.push(['seven piano keys built', pianoEl.children.length === 7]);

    // start a song
    const song = SONGS[0];
    startSong(song);
    r.push(['song mode, glow on first note',
        keyEl(song.notes[0]).classList.contains('glow') && currentSong.index === 0]);

    // a wrong key sounds (totalNotes++) but does not advance
    const want = song.notes[0];
    const wrong = want === 'C' ? 'D' : 'C';
    const beforeNotes = state.totalNotes || 0;
    const beforeIdx = currentSong.index;
    pressKey(wrong);
    r.push(['wrong key sounds (totalNotes++)', (state.totalNotes || 0) === beforeNotes + 1]);
    r.push(['wrong key does not advance', currentSong.index === beforeIdx]);

    // play the whole song correctly
    for (let i = 0; i < song.notes.length; i++) pressKey(song.notes[i]);

    r.push(['song complete', currentSong.complete === true]);
    r.push(['locked during celebration', isLocked === true]);
    r.push(['totalNotes counted every press',
        state.totalNotes === beforeNotes + 1 + song.notes.length]);
    const totalStickers = Object.values(state.stickers).reduce((a, b) => a + b, 0);
    r.push(['exactly one sticker earned', totalStickers === 1]);
    r.push(['totalRounds == 1', state.totalRounds === 1]);

    const reloaded = loadState();
    r.push(['persisted to storage',
        reloaded.totalRounds === 1 && reloaded.totalNotes === state.totalNotes]);

    return r;
})();
`;

vm.runInNewContext(sources + driver, context, { filename: 'piano-sandbox.js' });

const results = context.__results;
let failed = 0;
for (const [name, ok] of results) {
    console.log((ok ? '  ok   - ' : '  FAIL - ') + name);
    if (!ok) failed++;
}
console.log('\n' + (results.length - failed) + '/' + results.length + ' checks passed');
process.exit(failed ? 1 : 0);
