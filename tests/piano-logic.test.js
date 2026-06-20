// Logic tests for the Letter Piano's pure modules (piano-logic.js + songs.js).
// Rendering/audio is excluded (that's the piano-flow + in-Chrome checks).
// Run with: node tests/piano-logic.test.js

const assert = require('assert');
const path = require('path');
const pl = require(path.join('..', 'piano-logic.js'));
const { SONGS } = require(path.join('..', 'songs.js'));

let passed = 0;
function check(name, fn) {
    fn();
    passed++;
    console.log('  ok -', name);
}

console.log('piano-logic.js');

check('seven white keys, C..B in order', () => {
    assert.deepStrictEqual(pl.VALID_KEYS, ['C', 'D', 'E', 'F', 'G', 'A', 'B']);
});

check('note frequencies exist and ascend C -> B', () => {
    let prev = 0;
    for (const note of pl.VALID_KEYS) {
        const f = pl.noteFreq(note);
        assert.ok(typeof f === 'number' && f > 0, 'no freq for ' + note);
        assert.ok(f > prev, 'not ascending at ' + note);
        prev = f;
    }
    assert.strictEqual(pl.noteFreq('H'), null); // unknown note
});

check('isValidKey only accepts the 7 keys', () => {
    assert.ok(pl.isValidKey('C') && pl.isValidKey('B'));
    assert.ok(!pl.isValidKey('H') && !pl.isValidKey('c') && !pl.isValidKey('1'));
});

check('correct key advances the song; wrong key does not', () => {
    const s = pl.createSong(['C', 'D', 'E']);
    assert.strictEqual(pl.nextNote(s), 'C');

    let res = pl.pressSongKey(s, 'A'); // wrong
    assert.deepStrictEqual(res, { advanced: false, complete: false });
    assert.strictEqual(s.index, 0);
    assert.strictEqual(pl.nextNote(s), 'C');

    res = pl.pressSongKey(s, 'C'); // right
    assert.deepStrictEqual(res, { advanced: true, complete: false });
    assert.strictEqual(s.index, 1);
    assert.strictEqual(pl.nextNote(s), 'D');
});

check('song completes exactly at the last note', () => {
    const s = pl.createSong(['C', 'D']);
    assert.strictEqual(pl.pressSongKey(s, 'C').complete, false);
    const last = pl.pressSongKey(s, 'D');
    assert.strictEqual(last.advanced, true);
    assert.strictEqual(last.complete, true);
    assert.strictEqual(s.complete, true);
    assert.strictEqual(pl.nextNote(s), null);
    // further presses are inert
    assert.deepStrictEqual(pl.pressSongKey(s, 'C'), { advanced: false, complete: true });
});

check('free-play milestone fires every 25 notes', () => {
    assert.strictEqual(pl.FREE_PLAY_MILESTONE, 25);
    assert.strictEqual(pl.isFreePlayMilestone(0), false);
    assert.strictEqual(pl.isFreePlayMilestone(1), false);
    assert.strictEqual(pl.isFreePlayMilestone(24), false);
    assert.strictEqual(pl.isFreePlayMilestone(25), true);
    assert.strictEqual(pl.isFreePlayMilestone(50), true);
    assert.strictEqual(pl.isFreePlayMilestone(75), true);
    assert.strictEqual(pl.isFreePlayMilestone(26), false);
});

console.log('songs.js');

check('at least the four launch songs exist', () => {
    assert.ok(SONGS.length >= 4);
    const ids = SONGS.map(s => s.id);
    ['twinkle', 'mary', 'macdonald', 'bingo'].forEach(id => {
        assert.ok(ids.includes(id), 'missing song: ' + id);
    });
});

check('every song has a name, emoji, and non-empty notes', () => {
    SONGS.forEach(s => {
        assert.ok(typeof s.name === 'string' && s.name.length > 0, s.id + ' name');
        assert.ok(typeof s.emoji === 'string' && s.emoji.length > 0, s.id + ' emoji');
        assert.ok(Array.isArray(s.notes) && s.notes.length > 0, s.id + ' notes');
    });
});

check('every song note is one of the 7 valid keys', () => {
    SONGS.forEach(s => {
        s.notes.forEach(n => {
            assert.ok(pl.isValidKey(n), s.id + ' has invalid note: ' + n);
        });
    });
});

console.log('\nALL PASSED:', passed, 'checks');
