// ============================================
// Afro Penalty Cup — Canvas Renderer
// ============================================

import { lerp, clamp } from '../utils/math.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.W = 1280;
        this.H = 720;
        this._resize();
        window.addEventListener('resize', () => this._resize());
    }

    _resize() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.ctx.setTransform(dpr * rect.width / this.W, 0, 0, dpr * rect.height / this.H, 0, 0);
        this.scaleX = rect.width / this.W;
        this.scaleY = rect.height / this.H;
        this.dpr = dpr;
    }

    /** Convert screen (mouse/touch) coords to game coords */
    screenToGame(sx, sy) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: (sx - rect.left) / rect.width * this.W,
            y: (sy - rect.top) / rect.height * this.H
        };
    }

    clear() {
        this.ctx.clearRect(0, 0, this.W, this.H);
    }

    // ---- Stadium Drawing ----

    drawSky() {
        const ctx = this.ctx;
        const grad = ctx.createLinearGradient(0, 0, 0, this.H * 0.5);
        grad.addColorStop(0, '#0a0e27');
        grad.addColorStop(0.4, '#1a1a3e');
        grad.addColorStop(0.7, '#2d1b4e');
        grad.addColorStop(1, '#1a2332');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.W, this.H * 0.5);

        // Stars
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        const starPositions = [
            [100, 30], [250, 60], [400, 25], [550, 55], [700, 35],
            [850, 50], [1000, 28], [1150, 65], [180, 80], [650, 75],
            [900, 20], [1100, 45], [350, 90], [500, 15], [750, 85]
        ];
        for (const [sx, sy] of starPositions) {
            ctx.beginPath();
            ctx.arc(sx, sy, 1, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawStadiumLights() {
        const ctx = this.ctx;
        // Four floodlight towers
        const lightPositions = [
            { x: 80, y: 50 }, { x: 300, y: 30 },
            { x: 980, y: 30 }, { x: 1200, y: 50 }
        ];
        for (const lp of lightPositions) {
            // Tower
            ctx.fillStyle = '#444';
            ctx.fillRect(lp.x - 3, lp.y, 6, 130);

            // Light glow
            const glow = ctx.createRadialGradient(lp.x, lp.y, 5, lp.x, lp.y, 80);
            glow.addColorStop(0, 'rgba(255,248,220,0.4)');
            glow.addColorStop(0.5, 'rgba(255,248,220,0.1)');
            glow.addColorStop(1, 'rgba(255,248,220,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(lp.x - 80, lp.y - 80, 160, 160);

            // Light fixtures
            ctx.fillStyle = '#FFF8DC';
            ctx.fillRect(lp.x - 10, lp.y - 5, 20, 10);
        }
    }

    drawStadiumStands(time) {
        const ctx = this.ctx;
        // Upper stands
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.moveTo(0, 100);
        ctx.lineTo(this.W, 100);
        ctx.lineTo(this.W, 200);
        ctx.lineTo(0, 200);
        ctx.fill();

        // Stand sections with team colors
        ctx.fillStyle = '#252540';
        ctx.fillRect(0, 100, this.W, 100);

        // Advertising boards
        const boardY = 195;
        ctx.fillStyle = '#111';
        ctx.fillRect(150, boardY, this.W - 300, 22);
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 12px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚽ AFRO PENALTY CUP ⚽', this.W / 2, boardY + 15);
        ctx.fillStyle = '#00B4D8';
        ctx.fillText('★ AFRICAN FOOTBALL ★', this.W / 2 - 300, boardY + 15);
        ctx.fillText('★ AFRICAN FOOTBALL ★', this.W / 2 + 300, boardY + 15);
    }

    drawPitch() {
        const ctx = this.ctx;
        // Main pitch gradient
        const pitchGrad = ctx.createLinearGradient(0, 220, 0, this.H);
        pitchGrad.addColorStop(0, '#1a6b1a');
        pitchGrad.addColorStop(0.3, '#228B22');
        pitchGrad.addColorStop(0.6, '#2d9e2d');
        pitchGrad.addColorStop(1, '#35a835');
        ctx.fillStyle = pitchGrad;
        ctx.fillRect(0, 220, this.W, this.H - 220);

        // Pitch stripes
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        for (let i = 0; i < 8; i++) {
            if (i % 2 === 0) {
                const y = 220 + i * 65;
                ctx.fillRect(0, y, this.W, 65);
            }
        }

        // Penalty area lines (perspective)
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;

        // Penalty box — trapezoid
        ctx.beginPath();
        ctx.moveTo(340, 220);
        ctx.lineTo(260, 480);
        ctx.lineTo(1020, 480);
        ctx.lineTo(940, 220);
        ctx.closePath();
        ctx.stroke();

        // Penalty spot
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(this.W / 2, 520, 4, 0, Math.PI * 2);
        ctx.fill();

        // Center line (6-yard box)
        ctx.beginPath();
        ctx.moveTo(460, 220);
        ctx.lineTo(420, 350);
        ctx.lineTo(860, 350);
        ctx.lineTo(820, 220);
        ctx.closePath();
        ctx.stroke();
    }

    // ---- Goal Drawing ----

    /** Draw the goal frame and net in perspective */
    drawGoal() {
        const ctx = this.ctx;
        const goal = this.getGoalRect();

        // Net mesh (behind goal)
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 0.5;
        const netDepth = 30;
        const meshSize = 12;

        // Vertical net lines
        for (let x = goal.left; x <= goal.left + goal.width; x += meshSize) {
            ctx.beginPath();
            ctx.moveTo(x, goal.top);
            ctx.lineTo(x + (x < goal.left + goal.width / 2 ? -netDepth * 0.3 : netDepth * 0.3), goal.top - netDepth);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(x, goal.top);
            ctx.lineTo(x, goal.top + goal.height);
            ctx.stroke();
        }

        // Horizontal net lines
        for (let y = goal.top; y <= goal.top + goal.height; y += meshSize) {
            ctx.beginPath();
            ctx.moveTo(goal.left, y);
            ctx.lineTo(goal.left + goal.width, y);
            ctx.stroke();
        }

        // Back of net (horizontal lines going back)
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        for (let y = goal.top; y <= goal.top + goal.height; y += meshSize) {
            ctx.beginPath();
            ctx.moveTo(goal.left - netDepth * 0.3, y - netDepth * 0.3);
            ctx.lineTo(goal.left + goal.width + netDepth * 0.3, y - netDepth * 0.3);
            ctx.stroke();
        }

        // Goal frame — posts and crossbar
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';

        // Left post
        ctx.beginPath();
        ctx.moveTo(goal.left, goal.top);
        ctx.lineTo(goal.left, goal.top + goal.height);
        ctx.stroke();

        // Right post
        ctx.beginPath();
        ctx.moveTo(goal.left + goal.width, goal.top);
        ctx.lineTo(goal.left + goal.width, goal.top + goal.height);
        ctx.stroke();

        // Crossbar
        ctx.beginPath();
        ctx.moveTo(goal.left, goal.top);
        ctx.lineTo(goal.left + goal.width, goal.top);
        ctx.stroke();

        // Post highlights
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(goal.left + 1, goal.top + 5);
        ctx.lineTo(goal.left + 1, goal.top + goal.height - 5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(goal.left + goal.width - 1, goal.top + 5);
        ctx.lineTo(goal.left + goal.width - 1, goal.top + goal.height - 5);
        ctx.stroke();
    }

    /** Get goal rectangle in canvas coordinates */
    getGoalRect() {
        return {
            left: 430,
            top: 130,
            width: 420,
            height: 90,
            centerX: 640,
            centerY: 175,
            bottom: 220
        };
    }

    // ---- Entity Drawing ----

    /**
     * Draw a procedural player figure.
     * @param {number} x — canvas x
     * @param {number} y — canvas y
     * @param {object} colors — { primary, secondary }
     * @param {number} scale — size scale
     * @param {string} animation — 'idle' | 'runup' | 'kick' | 'celebrate' | 'disappoint'
     * @param {number} animFrame — animation progress (0-1)
     * @param {boolean} facingAway — true if facing away from camera
     */
    drawPlayer(x, y, colors, scale = 1, animation = 'idle', animFrame = 0, facingAway = true) {
        const ctx = this.ctx;
        const s = scale;
        ctx.save();
        ctx.translate(x, y);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18 * s, 6 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        let bodyOffsetY = 0;
        let leftLegAngle = 0;
        let rightLegAngle = 0;
        let leftArmAngle = 0;
        let rightArmAngle = 0;
        let headBob = 0;

        // Animation calculations
        switch (animation) {
            case 'runup':
                bodyOffsetY = -Math.abs(Math.sin(animFrame * Math.PI * 6)) * 4 * s;
                leftLegAngle = Math.sin(animFrame * Math.PI * 6) * 0.6;
                rightLegAngle = -leftLegAngle;
                leftArmAngle = -leftLegAngle * 0.5;
                rightArmAngle = leftLegAngle * 0.5;
                break;
            case 'kick':
                rightLegAngle = lerp(0, -1.2, Math.min(animFrame * 2, 1));
                leftArmAngle = lerp(0, 0.5, Math.min(animFrame * 2, 1));
                bodyOffsetY = -3 * s;
                if (animFrame > 0.5) {
                    rightLegAngle = lerp(-1.2, 0.8, (animFrame - 0.5) * 2);
                }
                break;
            case 'celebrate':
                bodyOffsetY = -Math.abs(Math.sin(animFrame * Math.PI * 4)) * 12 * s;
                leftArmAngle = -2.5 + Math.sin(animFrame * Math.PI * 8) * 0.3;
                rightArmAngle = -2.5 + Math.sin(animFrame * Math.PI * 8 + 1) * 0.3;
                break;
            case 'disappoint':
                bodyOffsetY = 3 * s;
                headBob = 5 * s;
                leftArmAngle = 0.3;
                rightArmAngle = 0.3;
                break;
            case 'idle':
            default:
                bodyOffsetY = Math.sin(Date.now() / 500) * 1.5 * s;
                break;
        }

        const bodyY = bodyOffsetY;

        // Legs
        ctx.strokeStyle = colors.secondary || '#FFFFFF';
        ctx.lineWidth = 5 * s;
        ctx.lineCap = 'round';

        // Left leg
        ctx.save();
        ctx.translate(-6 * s, bodyY + 5 * s);
        ctx.rotate(leftLegAngle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 30 * s);
        ctx.stroke();
        // Boot
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(-3 * s, 27 * s, 8 * s, 5 * s);
        ctx.restore();

        // Right leg
        ctx.save();
        ctx.translate(6 * s, bodyY + 5 * s);
        ctx.rotate(rightLegAngle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 30 * s);
        ctx.stroke();
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(-3 * s, 27 * s, 8 * s, 5 * s);
        ctx.restore();

        // Torso (jersey)
        ctx.fillStyle = colors.primary;
        ctx.beginPath();
        ctx.roundRect(-14 * s, bodyY - 28 * s, 28 * s, 35 * s, 4 * s);
        ctx.fill();

        // Jersey number (if facing away)
        if (facingAway) {
            ctx.fillStyle = colors.secondary || '#FFFFFF';
            ctx.font = `bold ${14 * s}px "Outfit", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('10', 0, bodyY - 5 * s);
        }

        // Arms
        ctx.strokeStyle = '#8B6914';
        ctx.lineWidth = 4 * s;

        // Left arm
        ctx.save();
        ctx.translate(-14 * s, bodyY - 20 * s);
        ctx.rotate(leftArmAngle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-6 * s, 22 * s);
        ctx.stroke();
        ctx.restore();

        // Right arm
        ctx.save();
        ctx.translate(14 * s, bodyY - 20 * s);
        ctx.rotate(rightArmAngle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(6 * s, 22 * s);
        ctx.stroke();
        ctx.restore();

        // Head
        ctx.fillStyle = '#8B6914';
        ctx.beginPath();
        ctx.arc(0, bodyY - 38 * s + headBob, 10 * s, 0, Math.PI * 2);
        ctx.fill();

        // Hair
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.arc(0, bodyY - 42 * s + headBob, 10 * s, Math.PI, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Draw the goalkeeper.
     */
    drawGoalkeeper(x, y, colors, scale = 0.5, diveState = 'idle', diveProgress = 0) {
        const ctx = this.ctx;
        const s = scale;
        ctx.save();
        ctx.translate(x, y);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 5 * s, 14 * s, 4 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        let bodyX = 0;
        let bodyY = 0;
        let bodyAngle = 0;
        let armExtend = 0;

        switch (diveState) {
            case 'dive_left':
                bodyX = lerp(0, -60 * s, diveProgress);
                bodyY = lerp(0, -10 * s, Math.min(diveProgress * 2, 1));
                bodyAngle = lerp(0, -0.8, diveProgress);
                armExtend = diveProgress;
                break;
            case 'dive_right':
                bodyX = lerp(0, 60 * s, diveProgress);
                bodyY = lerp(0, -10 * s, Math.min(diveProgress * 2, 1));
                bodyAngle = lerp(0, 0.8, diveProgress);
                armExtend = diveProgress;
                break;
            case 'jump':
                bodyY = -Math.sin(diveProgress * Math.PI) * 40 * s;
                armExtend = diveProgress;
                break;
            case 'ready':
                bodyY = Math.sin(Date.now() / 300) * 2 * s;
                break;
        }

        ctx.translate(bodyX, bodyY);
        ctx.rotate(bodyAngle);

        // Body (goalkeeper jersey)
        ctx.fillStyle = colors.primary;
        ctx.beginPath();
        ctx.roundRect(-10 * s, -22 * s, 20 * s, 28 * s, 3 * s);
        ctx.fill();

        // Number on jersey
        ctx.fillStyle = colors.secondary;
        ctx.font = `bold ${10 * s}px "Outfit", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('1', 0, -5 * s);

        // Shorts
        ctx.fillStyle = '#222';
        ctx.fillRect(-8 * s, 4 * s, 16 * s, 10 * s);

        // Legs
        ctx.strokeStyle = '#8B6914';
        ctx.lineWidth = 3.5 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-5 * s, 14 * s);
        ctx.lineTo(-6 * s, 28 * s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(5 * s, 14 * s);
        ctx.lineTo(6 * s, 28 * s);
        ctx.stroke();

        // Arms with gloves
        const gloveColor = '#00FF88';
        ctx.strokeStyle = '#8B6914';
        ctx.lineWidth = 3 * s;

        // Left arm
        ctx.beginPath();
        ctx.moveTo(-10 * s, -16 * s);
        ctx.lineTo(-18 * s - armExtend * 15 * s, -20 * s - armExtend * 10 * s);
        ctx.stroke();
        // Glove
        ctx.fillStyle = gloveColor;
        ctx.beginPath();
        ctx.arc(-18 * s - armExtend * 15 * s, -20 * s - armExtend * 10 * s, 4 * s, 0, Math.PI * 2);
        ctx.fill();

        // Right arm
        ctx.beginPath();
        ctx.moveTo(10 * s, -16 * s);
        ctx.lineTo(18 * s + armExtend * 15 * s, -20 * s - armExtend * 10 * s);
        ctx.stroke();
        ctx.fillStyle = gloveColor;
        ctx.beginPath();
        ctx.arc(18 * s + armExtend * 15 * s, -20 * s - armExtend * 10 * s, 4 * s, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = '#8B6914';
        ctx.beginPath();
        ctx.arc(0, -30 * s, 7 * s, 0, Math.PI * 2);
        ctx.fill();

        // Cap
        ctx.fillStyle = colors.primary;
        ctx.beginPath();
        ctx.arc(0, -33 * s, 8 * s, Math.PI, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Draw the soccer ball.
     */
    drawBall(x, y, scale = 1, rotation = 0) {
        const ctx = this.ctx;
        const r = 12 * scale;

        ctx.save();
        ctx.translate(x, y);

        // Ball shadow
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(3 * scale, r + 2, r * 0.8, r * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(rotation);

        // Ball body (white)
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Pentagon pattern
        ctx.fillStyle = '#222';
        const pentCount = 5;
        for (let i = 0; i < pentCount; i++) {
            const angle = (i / pentCount) * Math.PI * 2;
            const px = Math.cos(angle) * r * 0.55;
            const py = Math.sin(angle) * r * 0.55;
            ctx.beginPath();
            ctx.arc(px, py, r * 0.2, 0, Math.PI * 2);
            ctx.fill();
        }
        // Center pentagon
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
        ctx.fill();

        // Highlight
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.3, r * 0.35, 0, Math.PI * 2);
        ctx.fill();

        // Outline
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    // ---- UI Drawing ----

    /**
     * Draw a rounded rectangle button.
     */
    drawButton(x, y, w, h, text, options = {}) {
        const ctx = this.ctx;
        const {
            bgColor = 'rgba(255,255,255,0.1)',
            textColor = '#FFFFFF',
            borderColor = 'rgba(255,255,255,0.2)',
            fontSize = 20,
            hovered = false,
            pressed = false,
            icon = null
        } = options;

        ctx.save();

        // Hover scale effect
        if (hovered) {
            ctx.translate(x + w/2, y + h/2);
            ctx.scale(1.05, 1.05);
            ctx.translate(-(x + w/2), -(y + h/2));
        }

        // Button background
        if (hovered) {
            ctx.fillStyle = pressed ? 'rgba(255,215,0,0.3)' : 'rgba(255,215,0,0.15)';
        } else {
            ctx.fillStyle = bgColor;
        }
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.fill();

        // Border
        ctx.strokeStyle = hovered ? '#FFD700' : borderColor;
        ctx.lineWidth = hovered ? 3 : 1;
        ctx.stroke();

        // Glow effect on hover
        if (hovered) {
            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur = 20;
            ctx.strokeStyle = 'rgba(255,215,0,0.8)';
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        // Text
        ctx.fillStyle = hovered ? '#FFD700' : textColor;
        ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (icon) {
            ctx.fillText(icon + '  ' + text, x + w / 2, y + h / 2);
        } else {
            ctx.fillText(text, x + w / 2, y + h / 2);
        }

        ctx.restore();

        // Return hitbox for click detection
        return { x, y, w, h };
    }

    /**
     * Draw power meter bar.
     */
    drawPowerMeter(x, y, width, height, power, maxPower = 1) {
        const ctx = this.ctx;
        const ratio = power / maxPower;

        // Background
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 5);
        ctx.fill();

        // Fill with gradient (green → yellow → red)
        const grad = ctx.createLinearGradient(x, 0, x + width, 0);
        grad.addColorStop(0, '#2ECC71');
        grad.addColorStop(0.5, '#F1C40F');
        grad.addColorStop(0.85, '#E74C3C');
        grad.addColorStop(1, '#C0392B');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, (width - 4) * ratio, height - 4, 3);
        ctx.fill();

        // Border
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 5);
        ctx.stroke();
    }

    /**
     * Draw aim crosshair on the goal.
     */
    drawCrosshair(x, y, size = 20) {
        const ctx = this.ctx;
        ctx.save();
        ctx.strokeStyle = '#FF4444';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#FF0000';
        ctx.shadowBlur = 8;

        // Outer circle
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.stroke();

        // Inner dot
        ctx.fillStyle = '#FF4444';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();

        // Cross lines
        ctx.beginPath();
        ctx.moveTo(x - size - 5, y);
        ctx.lineTo(x - size / 2, y);
        ctx.moveTo(x + size / 2, y);
        ctx.lineTo(x + size + 5, y);
        ctx.moveTo(x, y - size - 5);
        ctx.lineTo(x, y - size / 2);
        ctx.moveTo(x, y + size / 2);
        ctx.lineTo(x, y + size + 5);
        ctx.stroke();

        ctx.restore();
    }

    /** Fade overlay */
    drawFade(alpha, color = '#000') {
        if (alpha <= 0) return;
        this.ctx.fillStyle = color;
        this.ctx.globalAlpha = alpha;
        this.ctx.fillRect(0, 0, this.W, this.H);
        this.ctx.globalAlpha = 1;
    }

    /** Vignette overlay */
    drawVignette() {
        const ctx = this.ctx;
        const grad = ctx.createRadialGradient(this.W/2, this.H/2, this.H * 0.4, this.W/2, this.H/2, this.W * 0.7);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.6)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.W, this.H);
    }

    /** Draw fading trail for the ball */
    drawBallTrail(history, goalRect, kickPos, color = 'rgba(255,255,255,0.5)') {
        if (!history || history.length < 2) return;
        const ctx = this.ctx;
        ctx.save();
        ctx.beginPath();
        
        // Project all points to 2D
        const points2D = history.map(p => this._projectPoint(p, goalRect, kickPos));
        
        ctx.moveTo(points2D[0].canvasX, points2D[0].canvasY);
        for (let i = 1; i < points2D.length; i++) {
            ctx.lineTo(points2D[i].canvasX, points2D[i].canvasY);
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // Gradient for fading tail
        const lastP = points2D[points2D.length - 1];
        const firstP = points2D[0];
        const grad = ctx.createLinearGradient(firstP.canvasX, firstP.canvasY, lastP.canvasX, lastP.canvasY);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, color);
        ctx.strokeStyle = grad;
        
        ctx.stroke();
        
        // Inner bright core
        ctx.lineWidth = 5;
        const grad2 = ctx.createLinearGradient(firstP.canvasX, firstP.canvasY, lastP.canvasX, lastP.canvasY);
        grad2.addColorStop(0, 'rgba(255,255,255,0)');
        grad2.addColorStop(1, 'rgba(255,255,255,0.8)');
        ctx.strokeStyle = grad2;
        ctx.stroke();

        ctx.restore();
    }

    /** Helper for 3D projection */
    _projectPoint(p, goalRect, kickPos) {
        const goalCenterX = goalRect.left + goalRect.width / 2;
        const goalCenterY = goalRect.top + goalRect.height;
        const goalX = goalCenterX + p.x * (goalRect.width / 2);
        const canvasX = lerp(kickPos.x, goalX, p.z);
        const goalY = goalRect.top + goalRect.height * (1 - p.y);
        const canvasY = lerp(kickPos.y, goalY, p.z);
        return { canvasX, canvasY };
    }

    /** Draw a dotted curved trajectory prediction line */
    drawTrajectoryArc(kickPos, goalRect, targetX, targetY, curve, power) {
        const ctx = this.ctx;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        
        const steps = 20;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            
            const p = {
                z: t,
                x: lerp(0, targetX, t) + (curve * 0.3 * Math.sin(t * Math.PI)),
                y: lerp(0, targetY, t) + (power * 0.15 * Math.sin(t * Math.PI))
            };
            
            const projected = this._projectPoint(p, goalRect, kickPos);
            
            if (i === 0) ctx.moveTo(projected.canvasX, projected.canvasY);
            else ctx.lineTo(projected.canvasX, projected.canvasY);
        }
        
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    /** Full-screen fade overlay */
    drawFade(alpha, color = '#000000') {
        if (alpha <= 0) return;
        const ctx = this.ctx;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, this.W, this.H);
        ctx.restore();
    }

    /** Cinematic vignette (darkened edges) */
    drawVignette() {
        const ctx = this.ctx;
        const cx = this.W / 2;
        const cy = this.H / 2;
        const radius = Math.max(this.W, this.H) * 0.7;
        const grad = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.W, this.H);
    }
}
