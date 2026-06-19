// Text-to-speech (shared engine).
// Picks the friendliest available voice and speaks short, interruptible lines.
// Loaded as a plain <script> so its `speak`/`isSpeaking`/`getBestVoice` become
// globals shared by spelling.js and balloon.js (and any future game).

let isSpeaking = false;
let cachedVoice = null;

function getBestVoice() {
    if (cachedVoice) return cachedVoice;

    const voices = speechSynthesis.getVoices();
    if (voices.length === 0) return null;

    const priorities = [
        v => v.name.includes('Natural') && v.lang.startsWith('en'),
        v => v.name.includes('Aria') && v.lang.startsWith('en'),
        v => v.name.includes('Jenny') && v.lang.startsWith('en'),
        v => v.name.includes('Ana') && v.lang.startsWith('en'),
        v => v.name.includes('Samantha'),
        v => v.name.includes('Google US English'),
        v => v.name.includes('Microsoft Zira'),
        v => v.lang.startsWith('en'),
    ];

    for (const test of priorities) {
        const match = voices.find(test);
        if (match) {
            cachedVoice = match;
            return match;
        }
    }
    return null;
}

speechSynthesis.addEventListener('voiceschanged', () => {
    cachedVoice = null;
    getBestVoice();
});

// Speak a line. Cancels any in-flight speech first so rapid calls stay snappy.
function speak(text, rate = 0.8) {
    speechSynthesis.cancel();
    isSpeaking = true;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = 1.05;
    utterance.volume = 1;

    const voice = getBestVoice();
    if (voice) utterance.voice = voice;

    utterance.onend = () => { isSpeaking = false; };
    utterance.onerror = () => { isSpeaking = false; };

    speechSynthesis.speak(utterance);
}
