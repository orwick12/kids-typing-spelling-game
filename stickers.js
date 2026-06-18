// Sticker set + board rendering. Emoji-only — no image assets, instant over
// file://. The collection is the "collect them all" goal for the sticker board.

const STICKERS = [
    '🦄', '🌈', '⭐', '🍦', '🐱', '🦋', '🌸', '🐢',
    '🍓', '🚀', '🐠', '🌟', '🧁', '🐶', '🎈', '🦔'
];

// Pick a random sticker to award at the end of a round.
function randomSticker() {
    return STICKERS[Math.floor(Math.random() * STICKERS.length)];
}

// How many of the full set have been earned at least once.
function earnedCount(state) {
    return STICKERS.filter(s => (state.stickers[s] || 0) > 0).length;
}

// Render the collection board into a container element.
// Earned stickers show in full color with a count badge (when > 1);
// unearned show as faint locked slots.
function renderBoard(state, containerEl) {
    containerEl.innerHTML = '';
    STICKERS.forEach(sticker => {
        const count = state.stickers[sticker] || 0;
        const slot = document.createElement('div');
        slot.className = 'sticker-slot' + (count > 0 ? ' earned' : ' locked');

        const face = document.createElement('span');
        face.className = 'sticker-face';
        face.textContent = count > 0 ? sticker : '❔';
        slot.appendChild(face);

        if (count > 1) {
            const badge = document.createElement('span');
            badge.className = 'sticker-count';
            badge.textContent = '×' + count;
            slot.appendChild(badge);
        }
        containerEl.appendChild(slot);
    });
}

// Node test hook (ignored by the browser).
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STICKERS, randomSticker, earnedCount, renderBoard };
}
