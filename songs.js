// Song data for the Letter Piano (pure data, no logic).
// Each song's `notes` are simplified, singable arrangements in one octave of
// white keys (C D E F G A B) so a 4-5 year old can play them on the 7-key piano.
// `module.exports` hook lets Node tests read this; the browser sees a global.

const SONGS = [
    {
        id: 'twinkle',
        name: 'Twinkle Twinkle Little Star',
        emoji: '⭐',
        // Twinkle twinkle little star, how I wonder what you are
        notes: ['C', 'C', 'G', 'G', 'A', 'A', 'G', 'F', 'F', 'E', 'E', 'D', 'D', 'C'],
    },
    {
        id: 'mary',
        name: 'Mary Had a Little Lamb',
        emoji: '🐑',
        // Mary had a little lamb, little lamb, little lamb
        notes: ['E', 'D', 'C', 'D', 'E', 'E', 'E', 'D', 'D', 'D', 'E', 'G', 'G'],
    },
    {
        id: 'macdonald',
        name: 'Old MacDonald',
        emoji: '🚜',
        // Old MacDonald had a farm, E-I-E-I-O
        notes: ['G', 'G', 'G', 'D', 'E', 'E', 'D', 'B', 'B', 'A', 'A', 'G'],
    },
    {
        id: 'bingo',
        name: 'BINGO',
        emoji: '🐶',
        // There was a farmer had a dog, and Bingo was his name-o
        notes: ['C', 'C', 'C', 'C', 'G', 'A', 'A', 'G', 'E', 'E', 'D', 'D', 'C'],
    },
];

// Node test hook (ignored by the browser).
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SONGS };
}
