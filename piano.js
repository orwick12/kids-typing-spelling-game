// Letter Piano game loop: a 7-key piano (C–B) labeled with note-letters. Press
// the matching letter key (or tap) to play a note. In song mode the next key
// glows; pressing it advances the tune (any other key still sounds — no failure).
// A completed song earns a shared sticker; free play earns one every 25 notes.
// Pure logic in piano-logic.js / songs.js; engine in tts/confetti/sounds/board.
// Plain <script>, runs on file://.

// --- State ---
let state = loadState();
let mode = 'menu';        // 'menu' | 'song' | 'free'
let currentSong = null;   // song-progress state from createSong()
let activeSongMeta = null; // the SONGS entry being played (for name/loop)
let freeNotes = 0;        // notes played this free-play session (for milestones)
let isLocked = false;     // blocks input during a celebration

// --- DOM ---
const songMenuEl = document.getElementById('song-menu');
const songTilesEl = document.getElementById('song-tiles');
const pianoViewEl = document.getElementById('piano-view');
const pianoEl = document.getElementById('piano');
const progressEl = document.getElementById('piano-progress');
const nowPlayingEl = document.getElementById('now-playing');
const backBtn = document.getElementById('back-btn');
const stickerRevealEl = document.getElementById('sticker-reveal');
const stickerRevealFaceEl = document.getElementById('sticker-reveal-face');

// --- Sticker board (shared) ---
const board = setupBoard(() => state);

// =====================================================================
// Menu
// =====================================================================
function buildMenu() {
    songTilesEl.innerHTML = '';
    SONGS.forEach(song => {
        songTilesEl.appendChild(makeTile(song.emoji, song.name, () => startSong(song)));
    });
    // Free Play tile
    songTilesEl.appendChild(makeTile('🎹', 'Free Play', startFreePlay));
}

function makeTile(emoji, label, onPick) {
    const tile = document.createElement('button');
    tile.className = 'song-tile';
    tile.innerHTML = '<span class="tile-emoji">' + emoji +
        '</span><span class="tile-label">' + label + '</span>';
    const say = () => speak(label, 1.0);
    tile.addEventListener('mouseenter', say);
    tile.addEventListener('focus', say);
    tile.addEventListener('touchstart', say, { passive: true });
    tile.addEventListener('click', onPick);
    return tile;
}

function showMenu() {
    mode = 'menu';
    currentSong = null;
    activeSongMeta = null;
    pianoViewEl.hidden = true;
    songMenuEl.hidden = false;
    speak('Pick a song!', 0.95);
}

// =====================================================================
// Piano keys
// =====================================================================
function buildKeys() {
    pianoEl.innerHTML = '';
    VALID_KEYS.forEach(note => {
        const key = document.createElement('button');
        key.className = 'piano-key';
        key.dataset.note = note;
        key.textContent = note;
        key.addEventListener('pointerdown', (e) => { e.preventDefault(); pressKey(note); });
        pianoEl.appendChild(key);
    });
}

function keyEl(note) {
    return pianoEl.querySelector('.piano-key[data-note="' + note + '"]');
}

function flashKey(note) {
    const el = keyEl(note);
    if (!el) return;
    el.classList.remove('pressed');
    void el.offsetWidth; // restart animation
    el.classList.add('pressed');
}

// Puff of confetti at the centre of a key.
function puffAtKey(note) {
    const el = keyEl(note);
    if (!el) return;
    const r = el.getBoundingClientRect();
    launchBurst(r.left + r.width / 2, r.top + r.height / 2, 14);
}

// Glow the next key to press (song mode only); clear all glows otherwise.
function updateGlow() {
    const want = (mode === 'song' && currentSong) ? nextNote(currentSong) : null;
    pianoEl.querySelectorAll('.piano-key').forEach(el => {
        el.classList.toggle('glow', el.dataset.note === want);
    });
}

// =====================================================================
// Progress pips (song mode)
// =====================================================================
function buildProgress(count) {
    progressEl.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const pip = document.createElement('span');
        pip.className = 'pip';
        progressEl.appendChild(pip);
    }
}

function updateProgress() {
    if (!currentSong) return;
    const pips = progressEl.children;
    for (let i = 0; i < pips.length; i++) {
        pips[i].classList.toggle('filled', i < currentSong.index);
    }
}

// =====================================================================
// Modes
// =====================================================================
function startSong(song) {
    mode = 'song';
    activeSongMeta = song;
    currentSong = createSong(song.notes);
    songMenuEl.hidden = true;
    pianoViewEl.hidden = false;
    progressEl.hidden = false;
    nowPlayingEl.textContent = song.emoji + ' ' + song.name;
    buildProgress(song.notes.length);
    updateProgress();
    updateGlow();
    isLocked = false;
}

function startFreePlay() {
    mode = 'free';
    activeSongMeta = null;
    currentSong = null;
    freeNotes = 0;
    songMenuEl.hidden = true;
    pianoViewEl.hidden = false;
    progressEl.hidden = true;
    nowPlayingEl.textContent = '🎹 Free Play';
    updateGlow();
    isLocked = false;
}

// =====================================================================
// Input
// =====================================================================
function pressKey(note) {
    if (isLocked || board.isOpen() || mode === 'menu') return;
    if (!isValidKey(note)) return;

    playNote(note);     // every key always sounds
    flashKey(note);
    state.totalNotes = (state.totalNotes || 0) + 1;

    if (mode === 'song') {
        const res = pressSongKey(currentSong, note);
        if (res.advanced) {
            puffAtKey(note);
            updateProgress();
            if (res.complete) {
                completeSong();
            } else {
                updateGlow();
                saveState(state);
            }
        }
        // wrong key: sounded already, no advance, glow stays
    } else { // free play
        freeNotes += 1;
        if (isFreePlayMilestone(freeNotes)) {
            awardSticker('You earned a sticker!');
        } else {
            saveState(state);
        }
    }
}

document.addEventListener('keydown', (e) => {
    if (!e.key || e.key.length !== 1) return;
    const note = e.key.toUpperCase();
    if (isValidKey(note)) { e.preventDefault(); pressKey(note); }
});

backBtn.addEventListener('click', showMenu);

// =====================================================================
// Rewards
// =====================================================================
function awardSticker(message) {
    isLocked = true;
    const sticker = randomSticker();
    addSticker(state, sticker);
    state.totalRounds = (state.totalRounds || 0) + 1;
    saveState(state);

    launchConfetti();
    speak(message, 0.95);
    revealSticker(sticker, () => { isLocked = false; });
}

function completeSong() {
    isLocked = true;
    const sticker = randomSticker();
    addSticker(state, sticker);
    state.totalRounds = (state.totalRounds || 0) + 1;
    saveState(state);

    launchConfetti();
    speak('You played ' + activeSongMeta.name + '!', 0.95);
    revealSticker(sticker, () => {
        // Gently loop the same song so she can play it again.
        currentSong = createSong(activeSongMeta.notes);
        updateProgress();
        updateGlow();
        isLocked = false;
    });
}

function revealSticker(sticker, done) {
    stickerRevealFaceEl.textContent = sticker;
    stickerRevealEl.classList.add('show');
    setTimeout(() => {
        stickerRevealEl.classList.remove('show');
        if (done) done();
    }, 2800);
}

// =====================================================================
// Init
// =====================================================================
buildMenu();
buildKeys();

function greetPiano() { speak('Pick a song!', 0.95); }
if (speechSynthesis.getVoices().length > 0) {
    greetPiano();
} else {
    speechSynthesis.addEventListener('voiceschanged', greetPiano, { once: true });
}
