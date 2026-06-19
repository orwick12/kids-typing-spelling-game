// Sticker board overlay (shared).
// Wires the 🏆 button + overlay on any page that has the board markup.
// Pass a getState() returning the live persisted state; optional onOpen/onClose.
// Renders via stickers.js (renderBoard / earnedCount / STICKERS).

function setupBoard(getState, opts = {}) {
    const boardBtn = document.getElementById('board-btn');
    const boardOverlay = document.getElementById('board-overlay');
    const boardGridEl = document.getElementById('sticker-board');
    const boardCloseBtn = document.getElementById('board-close');
    const boardProgressEl = document.getElementById('board-progress');

    function open() {
        const state = getState();
        if (boardGridEl) renderBoard(state, boardGridEl);
        if (boardProgressEl) {
            boardProgressEl.textContent =
                earnedCount(state) + ' of ' + STICKERS.length + ' stickers collected';
        }
        if (boardOverlay) boardOverlay.classList.add('open');
        if (opts.onOpen) opts.onOpen();
    }

    function close() {
        if (boardOverlay) boardOverlay.classList.remove('open');
        if (opts.onClose) opts.onClose();
    }

    function isOpen() {
        return !!boardOverlay && boardOverlay.classList.contains('open');
    }

    if (boardBtn) boardBtn.addEventListener('click', open);
    if (boardCloseBtn) boardCloseBtn.addEventListener('click', close);

    return { open, close, isOpen };
}
