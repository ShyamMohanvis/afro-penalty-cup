// ============================================
// Afro Penalty Cup — Animation & Particle System
// ============================================

import { lerp, Ease } from '../utils/math.js';
import { randRange, randInt } from '../utils/random.js';

// ---- Tween System ----

export class Tween {
    constructor(target, props, duration, easing = Ease.outQuad, onComplete = null) {
        this.target = target;
        this.props = {};
        this.duration = duration;
        this.easing = easing;
        this.onComplete = onComplete;
        this.elapsed = 0;
        this.done = false;

        // Store start and end values
        for (const [key, endVal] of Object.entries(props)) {
            this.props[key] = {
                start: target[key] ?? 0,
                end: endVal
            };
        }
    }

    update(dt) {
        if (this.done) return;
        this.elapsed += dt;
        const rawT = Math.min(this.elapsed / this.duration, 1);
        const t = this.easing(rawT);

        for (const [key, { start, end }] of Object.entries(this.props)) {
            this.target[key] = lerp(start, end, t);
        }

        if (rawT >= 1) {
            this.done = true;
            if (this.onComplete) this.onComplete();
        }
    }
}

export class TweenManager {
    constructor() {
        this.tweens = [];
    }

    add(target, props, duration, easing = Ease.outQuad, onComplete = null) {
        const tw = new Tween(target, props, duration, easing, onComplete);
        this.tweens.push(tw);
        return tw;
    }

    /** Chain tweens sequentially */
    sequence(steps) {
        let i = 0;
        const runNext = () => {
            if (i >= steps.length) return;
            const { target, props, duration, easing } = steps[i];
            i++;
            this.add(target, props, duration, easing || Ease.outQuad, runNext);
        };
        runNext();
    }

    update(dt) {
        const currentTweens = [...this.tweens];
        for (let i = 0; i < currentTweens.length; i++) {
            currentTweens[i].update(dt);
        }
        // Safely filter done tweens, preserving any new tweens added during callbacks
        this.tweens = this.tweens.filter(t => !t.done);
    }

    clear() {
        this.tweens = [];
    }
}

// ---- Particle System ----

class Particle {
    constructor(x, y, vx, vy, size, color, life, gravity = 0, shrink = true) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.maxSize = size;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.gravity = gravity;
        this.shrink = shrink;
        this.alpha = 1;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotSpeed = randRange(-3, 3);
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += this.gravity * dt;
        this.life -= dt;
        const lifeRatio = Math.max(0, this.life / this.maxLife);
        this.alpha = lifeRatio;
        if (this.shrink) this.size = this.maxSize * lifeRatio;
        this.rotation += this.rotSpeed * dt;
    }

    get dead() { return this.life <= 0; }
}

export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    /** Confetti burst for goals */
    confetti(x, y, count = 60) {
        const colors = ['#FFD700', '#FF6B35', '#00B4D8', '#E63946', '#2ECC71', '#FFFFFF', '#FF69B4'];
        for (let i = 0; i < count; i++) {
            const angle = randRange(0, Math.PI * 2);
            const speed = randRange(100, 400);
            const size = randRange(3, 8);
            const color = colors[randInt(0, colors.length - 1)];
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed - 150,
                size, color,
                randRange(1.5, 3),
                300, // gravity
                false
            ));
        }
    }

    /** Dust puff when ball is kicked */
    dust(x, y, count = 15) {
        for (let i = 0; i < count; i++) {
            const angle = randRange(-Math.PI, 0);
            const speed = randRange(30, 100);
            this.particles.push(new Particle(
                x + randRange(-10, 10), y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                randRange(2, 5),
                `rgba(139, 119, 80, 0.6)`,
                randRange(0.3, 0.8),
                50,
                true
            ));
        }
    }

    /** Camera flash effect */
    flash(x, y) {
        this.particles.push(new Particle(
            x, y, 0, 0, 6, '#FFFFFF', 0.15, 0, true
        ));
    }

    /** Sparkle effect */
    sparkle(x, y, count = 8, color = '#FFD700') {
        for (let i = 0; i < count; i++) {
            const angle = randRange(0, Math.PI * 2);
            const speed = randRange(50, 150);
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                randRange(2, 4),
                color,
                randRange(0.4, 0.8),
                0,
                true
            ));
        }
    }

    /** Net ripple particles when ball hits net */
    netRipple(x, y) {
        for (let i = 0; i < 20; i++) {
            const angle = randRange(-Math.PI * 0.8, -Math.PI * 0.2);
            const speed = randRange(20, 80);
            this.particles.push(new Particle(
                x + randRange(-15, 15), y + randRange(-10, 10),
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                randRange(1, 3),
                'rgba(255,255,255,0.5)',
                randRange(0.3, 0.6),
                0,
                true
            ));
        }
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].dead) {
                this.particles.splice(i, 1);
            }
        }
    }

    render(ctx) {
        ctx.save();
        for (const p of this.particles) {
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            // Draw as small rectangles for confetti effect
            if (p.maxSize > 4) {
                ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    clear() {
        this.particles = [];
    }

    get count() { return this.particles.length; }
}

// ---- Screen Effects ----

export class ScreenEffects {
    constructor() {
        this.shakeAmount = 0;
        this.shakeDuration = 0;
        this.shakeElapsed = 0;
        this.offsetX = 0;
        this.offsetY = 0;
        this.flashAlpha = 0;
        this.flashColor = '#FFFFFF';
        this.slowMo = 1.0;
        this.slowMoTarget = 1.0;
    }

    shake(amount = 8, duration = 0.3) {
        this.shakeAmount = amount;
        this.shakeDuration = duration;
        this.shakeElapsed = 0;
    }

    screenFlash(color = '#FFFFFF', alpha = 0.5) {
        this.flashColor = color;
        this.flashAlpha = alpha;
    }

    setSlowMo(factor = 0.3, returnSpeed = 0.02) {
        this.slowMo = factor;
        this._slowMoReturn = returnSpeed;
    }

    update(dt) {
        // Shake
        if (this.shakeElapsed < this.shakeDuration) {
            this.shakeElapsed += dt;
            const intensity = this.shakeAmount * (1 - this.shakeElapsed / this.shakeDuration);
            this.offsetX = (Math.random() * 2 - 1) * intensity;
            this.offsetY = (Math.random() * 2 - 1) * intensity;
        } else {
            this.offsetX = 0;
            this.offsetY = 0;
        }

        // Flash fade
        if (this.flashAlpha > 0) {
            this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3);
        }

        // Slow-mo recovery
        if (this.slowMo < 1.0) {
            this.slowMo = Math.min(1.0, this.slowMo + (this._slowMoReturn || 0.02));
        }
    }

    applyShake(ctx) {
        if (this.offsetX !== 0 || this.offsetY !== 0) {
            ctx.translate(this.offsetX, this.offsetY);
        }
    }

    renderFlash(ctx, w, h) {
        if (this.flashAlpha > 0) {
            ctx.fillStyle = this.flashColor;
            ctx.globalAlpha = this.flashAlpha;
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = 1;
        }
    }
}
