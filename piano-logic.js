// Letter Piano — pure logic (no DOM, no audio), so it's unit-testable.
// piano.js handles rendering/animation/input and calls into these helpers.
// Exposed as globals for the browser + module.exports for Node tests.

// One octave of white keys, left to right.
const VALID_KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

// Note pitches (C4–B4), in Hz. Single source of truth; sounds.js calls noteFreq().
const NOTE_FREQUENCIES = {
    C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.00, A: 440.00, B: 493.88,
};

const FREE_PLAY_MILESTONE = 25; // earn a sticker every N notes in free play

function noteFreq(note) {
    return NOTE_FREQUENCIES[note] || null;
}

function isValidKey(note) {
    return VALID_KEYS.indexOf(note) !== -1;
}

// --- Song progress (pure state) ---
function createSong(notes) {
    return { notes: notes.slice(), index: 0, complete: false };
}

// The note the player should press next (null once complete).
function nextNote(songState) {
    return songState.complete ? null : songState.notes[songState.index];
}

// Press a key during a song. The correct next note advances the song; any other
// key is a harmless no-op for progress (it still sounds — that's piano.js's job).
// Returns { advanced, complete }.
function pressSongKey(songState, note) {
    if (songState.complete) return { advanced: false, complete: true };
    if (note === songState.notes[songState.index]) {
        songState.index += 1;
        songState.complete = songState.index >= songState.notes.length;
        return { advanced: true, complete: songState.complete };
    }
    return { advanced: false, complete: false };
}

// Free-play reward: true when the running note count lands on a milestone.
function isFreePlayMilestone(noteCount) {
    return noteCount > 0 && noteCount % FREE_PLAY_MILESTONE === 0;
}

// Node test hook (ignored by the browser).
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        VALID_KEYS, NOTE_FREQUENCIES, FREE_PLAY_MILESTONE,
        noteFreq, isValidKey, createSong, nextNote, pressSongKey, isFreePlayMilestone,
    };
}
