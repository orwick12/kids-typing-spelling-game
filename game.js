// Word list for the game
// Organized by category, all mixed together when played
const words = [
    // Family names
    'Addison', 'Brian', 'Allahna', 'Isaac', 'Larry', 'Oscar',

    // Zoo animals
    'lion', 'bear', 'seal', 'fish', 'duck', 'frog', 'bird', 'deer',
    'fox', 'pig', 'cow', 'owl', 'zebra', 'tiger',

    // Simple words (original set)
    'cat', 'dog', 'sun', 'mom', 'dad', 'cup', 'hat', 'bed', 'red', 'big'
];

// Game state
let currentWordIndex = 0;
let shuffledWords = [];

// DOM elements
const targetWordEl = document.getElementById('target-word');
const wordInput = document.getElementById('word-input');
const messageEl = document.getElementById('message');
const speakBtn = document.getElementById('speak-btn');
const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');

// Resize canvas to full window
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Shuffle array using Fisher-Yates algorithm
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Text-to-speech function
function speak(text, rate = 0.8) {
    // Cancel any ongoing speech
    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = 1.1;
    utterance.volume = 1;

    // Try to use a friendly voice
    const voices = speechSynthesis.getVoices();
    const preferredVoice = voices.find(voice =>
        voice.name.includes('Samantha') ||
        voice.name.includes('Google US English') ||
        voice.name.includes('Microsoft Zira') ||
        voice.lang.startsWith('en')
    );
    if (preferredVoice) {
        utterance.voice = preferredVoice;
    }

    speechSynthesis.speak(utterance);
}

// Speak the current word
function speakCurrentWord() {
    const word = shuffledWords[currentWordIndex];
    speak(word, 0.7);
}

// Show new word
function showWord() {
    const word = shuffledWords[currentWordIndex];
    targetWordEl.textContent = word;
    targetWordEl.style.animation = 'none';
    // Trigger reflow to restart animation
    targetWordEl.offsetHeight;
    targetWordEl.style.animation = 'popIn 0.5s ease-out';

    // Clear input and message
    wordInput.value = '';
    messageEl.textContent = '';
    messageEl.className = '';

    // Focus input
    wordInput.focus();

    // Speak the word after a short delay
    setTimeout(speakCurrentWord, 300);
}

// Check the answer
function checkAnswer() {
    const userAnswer = wordInput.value.trim().toLowerCase();
    const correctAnswer = shuffledWords[currentWordIndex].toLowerCase();

    if (userAnswer === correctAnswer) {
        // Correct!
        messageEl.textContent = 'Great job! ⭐';
        messageEl.className = 'success';

        // Celebration
        speak('Yay! Great job!', 1);
        launchConfetti();

        // Move to next word after celebration
        setTimeout(() => {
            currentWordIndex++;
            if (currentWordIndex >= shuffledWords.length) {
                // All words completed - reshuffle and start over
                shuffledWords = shuffleArray(words);
                currentWordIndex = 0;
                messageEl.textContent = 'Amazing! All done! Let\'s play again!';
                speak('Amazing! You finished all the words! Let\'s play again!', 0.9);
                setTimeout(showWord, 3000);
            } else {
                showWord();
            }
        }, 2500);
    } else {
        // Wrong - gentle encouragement
        messageEl.textContent = 'Try again! You can do it!';
        messageEl.className = 'error';

        // Clear input for retry
        wordInput.value = '';
        wordInput.focus();

        // Replay the word
        setTimeout(() => {
            speak('Try again. The word is: ' + correctAnswer, 0.8);
        }, 500);
    }
}

// Confetti system
const confettiParticles = [];
// Pink, purple, and rainbow colors!
const confettiColors = ['#ff69b4', '#ff1493', '#da70d6', '#ba55d3', '#9370db', '#ff6b9d', '#ffd700', '#00ff00', '#00bfff', '#ff4500'];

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
        this.speedY += 0.1; // gravity

        // Fade out near bottom
        if (this.y > canvas.height - 100) {
            this.opacity -= 0.02;
        }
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
    // Clear any existing confetti
    confettiParticles.length = 0;

    // Create burst of confetti
    for (let i = 0; i < 100; i++) {
        setTimeout(() => {
            confettiParticles.push(new ConfettiParticle());
        }, i * 20);
    }

    // Start animation if not already running
    if (!confettiAnimationId) {
        animateConfetti();
    }
}

function animateConfetti() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const particle = confettiParticles[i];
        particle.update();
        particle.draw();

        // Remove particles that are off screen or faded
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

// Event listeners
wordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        checkAnswer();
    }
});

speakBtn.addEventListener('click', speakCurrentWord);

// GO button - same as pressing Enter
const goBtn = document.getElementById('go-btn');
goBtn.addEventListener('click', () => {
    checkAnswer();
    wordInput.focus(); // Keep focus on input after clicking
});

// Initialize the game when voices are loaded
function initGame() {
    shuffledWords = shuffleArray(words);
    currentWordIndex = 0;
    showWord();
}

// Wait for voices to be loaded (some browsers load them async)
if (speechSynthesis.getVoices().length > 0) {
    initGame();
} else {
    speechSynthesis.addEventListener('voiceschanged', initGame, { once: true });
    // Fallback if voiceschanged never fires
    setTimeout(initGame, 1000);
}

// Keep input focused
document.addEventListener('click', () => {
    wordInput.focus();
});
