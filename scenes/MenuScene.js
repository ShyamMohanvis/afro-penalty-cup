// ============================================
// Afro Penalty Cup — Main Menu Scene
// ============================================

import { Ease } from '../utils/math.js';

export class MenuScene {
    constructor() {
        this.game = null;
        this.buttons = [];
        this.titleY = -100;
        this.fadeAlpha = 1;
        this.ballAngle = 0;
        this.hoveredButton = -1;
        this._bgParticles = [];
    }

    enter() {
        this.fadeAlpha = 1;
        this.titleY = -100;

        // Generate floating background particles
        this._bgParticles = [];
        for (let i = 0; i < 30; i++) {
            this._bgParticles.push({
                x: Math.random() * 1280,
                y: Math.random() * 720,
                size: Math.random() * 3 + 1,
                speed: Math.random() * 20 + 5,
                alpha: Math.random() * 0.3 + 0.1
            });
        }

        // Animate title entrance
        const titleObj = { y: -100 };
        this.game.tweens.add(titleObj, { y: 120 }, 1.0, Ease.outBack, () => {
            this._titleObj = titleObj;
        });
        this._titleObj = titleObj;

        // Fade in
        const fadeObj = { alpha: 1 };
        this.game.tweens.add(fadeObj, { alpha: 0 }, 0.5, Ease.outQuad);
        this._fadeObj = fadeObj;
    }

    update(dt, time) {
        this.ballAngle += dt * 2;
        this.hoveredButton = -1;

        // Update background particles
        for (const p of this._bgParticles) {
            p.y -= p.speed * dt;
            if (p.y < -10) {
                p.y = 730;
                p.x = Math.random() * 1280;
            }
        }

        // Check button hover
        const mx = this.game.input.mouseX;
        const my = this.game.input.mouseY;

        const buttonDefs = this._getButtonDefs();
        for (let i = 0; i < buttonDefs.length; i++) {
            const b = buttonDefs[i];
            if (this.game.hitTest(mx, my, { x: b.x, y: b.y, w: b.w, h: b.h })) {
                this.hoveredButton = i;
            }
        }

        // Check clicks
        if (this.game.input.clicked) {
            const cx = this.game.input.clickX;
            const cy = this.game.input.clickY;

            for (let i = 0; i < buttonDefs.length; i++) {
                const b = buttonDefs[i];
                if (this.game.hitTest(cx, cy, { x: b.x, y: b.y, w: b.w, h: b.h })) {
                    this.game.audio.click();
                    this._onButtonClick(i);
                    break;
                }
            }
        }
    }

    _getButtonDefs() {
        const cx = 640;
        const bw = 320;
        const bh = 52;
        const startY = 300;
        const gap = 65;
        return [
            { x: cx - bw / 2, y: startY, w: bw, h: bh, text: 'Quick Match', icon: '⚡' },
            { x: cx - bw / 2, y: startY + gap, w: bw, h: bh, text: 'Tournament', icon: '🏆' },
            { x: cx - bw / 2, y: startY + gap * 2, w: bw, h: bh, text: 'Practice (1 Player)', icon: '🎯' }
        ];
    }

    _onButtonClick(index) {
        switch (index) {
            case 0: // Quick Match
                this.game.switchScene('teamSelect', { mode: 'quickmatch' });
                break;
            case 1: // Tournament
                this.game.switchScene('teamSelect', { mode: 'tournament' });
                break;
            case 2: // Practice
                this.game.switchScene('teamSelect', { mode: 'practice' });
                break;
        }
    }

    render(r, time) {
        const ctx = r.ctx;

        // Dark background
        const bg = ctx.createLinearGradient(0, 0, 0, r.H);
        bg.addColorStop(0, '#0a0e27');
        bg.addColorStop(0.5, '#1a1a3e');
        bg.addColorStop(1, '#0d1117');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, r.W, r.H);

        // Background particles
        for (const p of this._bgParticles) {
            ctx.fillStyle = `rgba(255, 215, 0, ${p.alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Decorative pitch lines at bottom
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(640, 800, 200, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 680);
        ctx.lineTo(1280, 680);
        ctx.stroke();

        // Animated soccer ball
        const ballX = 640 + Math.sin(time * 0.8) * 200;
        const ballY = 650 + Math.cos(time * 1.2) * 15;
        r.drawBall(ballX, ballY, 0.8, this.ballAngle);

        // Title
        const ty = this._titleObj ? this._titleObj.y : -100;
        ctx.save();

        // Title glow
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 30;
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 56px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('AFRO PENALTY CUP', 640, ty);
        ctx.shadowBlur = 0;

        // Subtitle
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '18px "Outfit", sans-serif';
        ctx.fillText('⚽  THE ULTIMATE AFRICAN FOOTBALL CHALLENGE  ⚽', 640, ty + 50);

        // Trophy icon
        ctx.font = '40px sans-serif';
        ctx.fillText('🏆', 640, ty - 55);

        ctx.restore();

        // Buttons
        const buttonDefs = this._getButtonDefs();
        for (let i = 0; i < buttonDefs.length; i++) {
            const b = buttonDefs[i];
            r.drawButton(b.x, b.y, b.w, b.h, b.text, {
                hovered: this.hoveredButton === i,
                icon: b.icon,
                fontSize: 20
            });
        }

        // Version / credits
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.font = '12px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('v1.0 • Afro Penalty Cup', 640, r.H - 15);

        // Fade overlay
        if (this._fadeObj && this._fadeObj.alpha > 0) {
            r.drawFade(this._fadeObj.alpha);
        }
    }

    exit() {}
}
