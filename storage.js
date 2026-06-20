// Persistence helper (localStorage). Single key, single device, no accounts
// (per ADR-0001). Stores the sticker collection and lifetime counters.

const STORAGE_KEY = 'spellingFun.v2';

function defaultState() {
    return {
        stickers: {},     // sticker emoji -> count earned (shared across games)
        totalWords: 0,    // lifetime correctly-spelled words (Spelling)
        totalRounds: 0,   // lifetime completed rounds (both games)
        totalPops: 0,     // lifetime balloons popped (Balloon Pop)
        speed: 'slow',    // Balloon Pop speed level: 'slow' | 'medium' | 'fast'
        totalNotes: 0     // lifetime notes played (Letter Piano)
    };
}

// Load saved state, tolerating missing/corrupt data.
function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultState();
        const parsed = JSON.parse(raw);
        // Merge onto defaults so older/partial saves still work.
        return Object.assign(defaultState(), parsed, {
            stickers: Object.assign({}, parsed.stickers)
        });
    } catch (e) {
        return defaultState();
    }
}

// Persist state, swallowing quota/availability errors (e.g. private mode).
function saveState(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
        /* storage unavailable — game still works, just won't persist */
    }
}

// Record one earned sticker into state (does not save by itself).
function addSticker(state, sticker) {
    state.stickers[sticker] = (state.stickers[sticker] || 0) + 1;
    return state;
}

// Node test hook (ignored by the browser).
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STORAGE_KEY, defaultState, loadState, saveState, addSticker };
}
