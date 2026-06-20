// Sound effects (shared) — synthesized via WebAudio, so there are no audio
// files to ship and it stays instant over file://.
// The AudioContext is created lazily on first use to satisfy browsers' autoplay
// rules (audio may only start after a user gesture, e.g. a keypress/tap).

let audioCtx = null;

function getAudioCtx() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    return audioCtx;
}

// Play a mellow, kid-friendly piano-ish tone for a note name (e.g. 'C').
// Two slightly-detuned oscillators through a soft attack/decay envelope —
// synthesized, so no audio files. Pitch comes from piano-logic.js's noteFreq()
// (loaded before any note is played); unknown notes are ignored.
function playNote(note) {
    const freq = (typeof noteFreq === 'function') ? noteFreq(note) : null;
    if (!freq) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.3, now + 0.015); // soft attack
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6); // gentle decay
    gain.connect(ctx.destination);

    // sine carries the body; a quieter detuned triangle adds warmth.
    const voices = [
        { type: 'sine', detune: 0, level: 1 },
        { type: 'triangle', detune: 6, level: 0.5 },
    ];
    voices.forEach(v => {
        const osc = ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(v.detune, now);
        const vGain = ctx.createGain();
        vGain.gain.setValueAtTime(v.level, now);
        osc.connect(vGain);
        vGain.connect(gain);
        osc.start(now);
        osc.stop(now + 0.65);
    });
}

// A short, friendly "pop": a quick downward pitch blip that fades fast.
function playPop() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
}
