// Game loop: rounds, input handling, TTS, confetti, voice commands.
// Data lives in words.js; persistence in storage.js; stickers in stickers.js.
// Loaded as plain <script> tags (no modules) so it runs over file://.

// --- Config ---
const ROUND_SIZE = 5; // words per round before a sticker is earned

// --- Game state ---
let shuffledWords = [];
let currentWordIndex = 0;
let roundProgress = 0;     // words spelled correctly in the current round
let isLocked = false;      // true during celebrations/transitions — blocks input
let gameStarted = false;   // guards against double-init race
let state = defaultState(); // loaded from storage in initGame()

// --- DOM elements ---
const targetWordEl = document.getElementById('target-word');
const wordInput = document.getElementById('word-input');
const messageEl = document.getElementById('message');
const speakBtn = document.getElementById('speak-btn');
const goBtn = document.getElementById('go-btn');
const progressBarEl = document.getElementById('progress-bar');
const stickerRevealEl = document.getElementById('sticker-reveal');
const stickerRevealFaceEl = document.getElementById('sticker-reveal-face');
const boardBtn = document.getElementById('board-btn');
const boardOverlay = document.getElementById('board-overlay');
const boardGridEl = document.getElementById('sticker-board');
const boardCloseBtn = document.getElementById('board-close');
const boardProgressEl = document.getElementById('board-progress');
const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');

// --- Canvas sizing ---
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// --- Utilities ---
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// =====================================================================
// Text-to-speech
// =====================================================================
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

function speakCurrentWord() {
    speak(shuffledWords[currentWordIndex], 0.7);
}

// Speak the definition of the current word
function speakDefinition() {
    const word = shuffledWords[currentWordIndex].toLowerCase();
    const def = DEFINITIONS[word];
    if (def) {
        speak(word + ' means: ' + def, 0.85);
    } else {
        speak("I don't have a definition for " + word, 0.85);
    }
}

// Next-letter hint
let lastSpokenLength = 0;

function speakNextLetterHint() {
    const typed = wordInput.value.toLowerCase();
    const target = shuffledWords[currentWordIndex].toLowerCase();

    if (target.startsWith(typed) && typed.length < target.length) {
        const nextLetter = target[typed.length].toUpperCase();
        speak('Next letter is ' + nextLetter, 1.0);
    } else if (typed.length === 0) {
        const firstLetter = target[0].toUpperCase();
        speak('The first letter is ' + firstLetter, 1.0);
    }
}

// =====================================================================
// Round + word flow
// =====================================================================

// Advance the word index, reshuffling when the list is exhausted.
function advanceWord() {
    currentWordIndex++;
    if (currentWordIndex >= shuffledWords.length) {
        shuffledWords = shuffleArray(WORDS);
        currentWordIndex = 0;
    }
}

function skipWord() {
    if (isLocked) return;
    advanceWord();
    showWord();
}

function updateProgressBar() {
    if (!progressBarEl) return;
    const segments = progressBarEl.children;
    for (let i = 0; i < segments.length; i++) {
        segments[i].classList.toggle('filled', i < roundProgress);
    }
}

// Show the current word and reset per-word UI.
function showWord() {
    const word = shuffledWords[currentWordIndex];
    targetWordEl.textContent = word;
    targetWordEl.style.animation = 'none';
    targetWordEl.offsetHeight; // reflow to restart animation
    targetWordEl.style.animation = 'popIn 0.5s ease-out';

    wordInput.value = '';
    messageEl.textContent = '';
    messageEl.className = '';
    lastSpokenLength = 0;

    wordInput.focus();
    setTimeout(speakCurrentWord, 300);
}

// Show the earned-sticker "ta-da" overlay, then continue to the next round.
function revealSticker(sticker) {
    stickerRevealFaceEl.textContent = sticker;
    stickerRevealEl.classList.add('show');

    setTimeout(() => {
        stickerRevealEl.classList.remove('show');
        roundProgress = 0;
        updateProgressBar();
        advanceWord();
        showWord();
        isLocked = false;
    }, 2800);
}

// Handle a correctly spelled word: advance the round, maybe finish it.
function handleCorrect() {
    state.totalWords++;
    roundProgress++;
    updateProgressBar();
    launchConfetti();

    if (roundProgress >= ROUND_SIZE) {
        // Round complete — award a sticker.
        const sticker = randomSticker();
        addSticker(state, sticker);
        state.totalRounds++;
        saveState(state);

        messageEl.textContent = 'Round complete! 🎉';
        messageEl.className = 'success';
        speak('Wonderful! You earned a sticker!', 0.95);
        revealSticker(sticker);
    } else {
        // Mid-round — quick celebration, then next word.
        saveState(state);
        messageEl.textContent = 'Great job! ⭐';
        messageEl.className = 'success';
        speak('Yay! Great job!', 1);

        setTimeout(() => {
            advanceWord();
            showWord();
            isLocked = false;
        }, 2000);
    }
}

// Check the typed answer.
function checkAnswer() {
    if (isLocked) return; // ignore input during celebrations/transitions

    const userAnswer = wordInput.value.trim().toLowerCase();
    if (userAnswer === '') return; // ignore empty submits (no false "Try again")

    const correctAnswer = shuffledWords[currentWordIndex].toLowerCase();

    if (userAnswer === correctAnswer) {
        isLocked = true;
        handleCorrect();
    } else {
        messageEl.textContent = 'Try again! You can do it!';
        messageEl.className = 'error';
        wordInput.value = '';
        wordInput.focus();
        setTimeout(() => {
            speak('Try again. The word is: ' + correctAnswer, 0.8);
        }, 500);
    }
}

// =====================================================================
// Sticker board
// =====================================================================
function openBoard() {
    renderBoard(state, boardGridEl);
    if (boardProgressEl) {
        boardProgressEl.textContent =
            earnedCount(state) + ' of ' + STICKERS.length + ' stickers collected';
    }
    boardOverlay.classList.add('open');
}

function closeBoard() {
    boardOverlay.classList.remove('open');
    wordInput.focus();
}

// =====================================================================
// Confetti
// =====================================================================
const confettiParticles = [];
const confettiColors = ['#ff69b4', '#ff1493', '#da70d6', '#ba55d3', '#9370db', '#ff6b9d', '#ffd700', '#00bfff', '#7ee8a2', '#ffb86b'];

class ConfettiParticle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = -20;
        this.size = Math.random() * 15 + 10;
        this.color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
        this.speedY = Math.random() * 3 + 2;
        this.speedX = Math.random() * 4 - 2;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 10 - 5;
        this.opacity = 1;
        this.shape = Math.random() > 0.5 ? 'rect' : 'circle';
    }

    update() {
        this.y += this.speedY;
        this.x += this.speedX;
        this.rotation += this.rotationSpeed;
        this.speedY += 0.1;
        if (this.y > canvas.height - 100) this.opacity -= 0.02;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation * Math.PI / 180);
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = this.color;
        if (this.shape === 'rect') {
            ctx.fillRect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

let confettiAnimationId = null;

function launchConfetti() {
    confettiParticles.length = 0;
    for (let i = 0; i < 100; i++) {
        setTimeout(() => confettiParticles.push(new ConfettiParticle()), i * 20);
    }
    if (!confettiAnimationId) animateConfetti();
}

function animateConfetti() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const particle = confettiParticles[i];
        particle.update();
        particle.draw();
        if (particle.y > canvas.height || particle.opacity <= 0) {
            confettiParticles.splice(i, 1);
        }
    }
    if (confettiParticles.length > 0) {
        confettiAnimationId = requestAnimationFrame(animateConfetti);
    } else {
        confettiAnimationId = null;
    }
}

// =====================================================================
// Event listeners
// =====================================================================
wordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') checkAnswer();
});

speakBtn.addEventListener('click', speakCurrentWord);

goBtn.addEventListener('click', () => {
    checkAnswer();
    wordInput.focus();
});

boardBtn.addEventListener('click', openBoard);
boardCloseBtn.addEventListener('click', closeBoard);

// Speak the next letter after each correct keystroke
wordInput.addEventListener('input', () => {
    const typed = wordInput.value.toLowerCase();
    if (typed.length <= lastSpokenLength) {
        lastSpokenLength = typed.length;
        return;
    }
    lastSpokenLength = typed.length;

    const target = shuffledWords[currentWordIndex].toLowerCase();
    if (target.startsWith(typed) && typed.length < target.length) {
        speakNextLetterHint();
    }
});

// Keep input focused — but not while the board is open or when clicking controls.
document.addEventListener('click', (e) => {
    if (boardOverlay.classList.contains('open')) return;
    if (e.target.closest('button')) return;
    wordInput.focus();
});

// =====================================================================
// Init (guarded against the double-init race)
// =====================================================================
function initGame() {
    if (gameStarted) return;
    gameStarted = true;

    state = loadState();
    shuffledWords = shuffleArray(WORDS);
    currentWordIndex = 0;
    roundProgress = 0;
    updateProgressBar();
    showWord();
}

if (speechSynthesis.getVoices().length > 0) {
    initGame();
} else {
    speechSynthesis.addEventListener('voiceschanged', initGame, { once: true });
    setTimeout(initGame, 1000); // fallback if voiceschanged never fires
}

// =====================================================================
// Voice command recognition
// =====================================================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    const micIndicator = document.getElementById('mic-indicator');

    recognition.onstart = () => {
        if (micIndicator) micIndicator.classList.add('listening');
    };

    recognition.onend = () => {
        if (micIndicator) micIndicator.classList.remove('listening');
        setTimeout(() => {
            try { recognition.start(); } catch (e) { /* already running */ }
        }, 300);
    };

    recognition.onerror = (event) => {
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
            console.log('Speech recognition error:', event.error);
        }
    };

    recognition.onresult = (event) => {
        const last = event.results[event.results.length - 1];
        if (!last.isFinal) return;
        if (isSpeaking) return; // ignore anything heard while the game is talking
        handleVoiceCommand(last[0].transcript.trim().toLowerCase());
    };

    function handleVoiceCommand(transcript) {
        if (transcript.includes('next letter') || transcript.includes('what letter')) {
            speakNextLetterHint();
        } else if (transcript.includes('what is') || transcript.includes('what does') || transcript.includes("what's it mean") || transcript.includes('meaning') || transcript.includes('define') || transcript.includes('definition')) {
            speakDefinition();
        } else if (transcript.includes('next word') || transcript.includes('skip')) {
            skipWord();
        } else if (transcript.includes('word') || transcript.includes('say it') || transcript.includes('hear') || transcript.includes('again') || transcript.includes('repeat')) {
            speakCurrentWord();
        } else if (transcript.includes('go') || transcript.includes('check') || transcript.includes('done') || transcript.includes('submit')) {
            checkAnswer();
        }
    }

    try { recognition.start(); } catch (e) { /* ignore */ }
}
