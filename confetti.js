// Confetti / particle system (shared engine).
// Two entry points share one particle array + animation loop:
//   launchConfetti()        — full-screen celebration "rain" from the top
//   launchBurst(x, y, n)    — a small puff at a point (e.g. where a balloon popped)
// Draws onto the page's #confetti-canvas overlay (pointer-events: none).

const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas ? confettiCanvas.getContext('2d') : null;

function resizeConfettiCanvas() {
    if (!confettiCanvas) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
}
resizeConfettiCanvas();
window.addEventListener('resize', resizeConfettiCanvas);

const confettiParticles = [];
const confettiColors = ['#ff69b4', '#ff1493', '#da70d6', '#ba55d3', '#9370db', '#ff6b9d', '#ffd700', '#00bfff', '#7ee8a2', '#ffb86b'];

class ConfettiParticle {
    // With no origin: rains down from a random point along the top.
    // With an (originX, originY): bursts outward from that point.
    constructor(originX, originY) {
        const isBurst = originX !== undefined;
        this.isBurst = isBurst;

        if (isBurst) {
            this.x = originX;
            this.y = originY;
            const angle = Math.random() * Math.PI * 2;
            const power = Math.random() * 6 + 2;
            this.speedX = Math.cos(angle) * power;
            this.speedY = Math.sin(angle) * power - 2; // slight upward bias
        } else {
            this.x = Math.random() * (confettiCanvas ? confettiCanvas.width : 0);
            this.y = -20;
            this.speedX = Math.random() * 4 - 2;
            this.speedY = Math.random() * 3 + 2;
        }

        this.size = Math.random() * 15 + 10;
        this.color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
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
        // Bursts fade out over their short life; rain fades only near the floor.
        if (this.isBurst) {
            this.opacity -= 0.015;
        } else if (this.y > (confettiCanvas ? confettiCanvas.height : 0) - 100) {
            this.opacity -= 0.02;
        }
    }

    draw() {
        if (!confettiCtx) return;
        confettiCtx.save();
        confettiCtx.translate(this.x, this.y);
        confettiCtx.rotate(this.rotation * Math.PI / 180);
        confettiCtx.globalAlpha = Math.max(this.opacity, 0);
        confettiCtx.fillStyle = this.color;
        if (this.shape === 'rect') {
            confettiCtx.fillRect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
        } else {
            confettiCtx.beginPath();
            confettiCtx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
            confettiCtx.fill();
        }
        confettiCtx.restore();
    }
}

let confettiAnimationId = null;

// Full-screen celebration: clears any current particles, then rains 100 down.
function launchConfetti() {
    confettiParticles.length = 0;
    for (let i = 0; i < 100; i++) {
        setTimeout(() => confettiParticles.push(new ConfettiParticle()), i * 20);
    }
    if (!confettiAnimationId) animateConfetti();
}

// Small puff at a point — additive, so rapid pops stack instead of resetting.
function launchBurst(x, y, count = 24) {
    for (let i = 0; i < count; i++) {
        confettiParticles.push(new ConfettiParticle(x, y));
    }
    if (!confettiAnimationId) animateConfetti();
}

function animateConfetti() {
    if (!confettiCtx) return;
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const particle = confettiParticles[i];
        particle.update();
        particle.draw();
        if (particle.y > confettiCanvas.height || particle.opacity <= 0) {
            confettiParticles.splice(i, 1);
        }
    }
    if (confettiParticles.length > 0) {
        confettiAnimationId = requestAnimationFrame(animateConfetti);
    } else {
        confettiAnimationId = null;
    }
}
