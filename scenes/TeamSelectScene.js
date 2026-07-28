// ============================================
// Afro Penalty Cup — Team Selection Scene
// ============================================

import { Ease } from '../utils/math.js';
import { DIFFICULTY_KEYS, getDifficulty } from '../ai/Difficulty.js';
import { shuffle } from '../utils/random.js';
import teamsData from '../config/teams.json' with { type: 'json' };

export class TeamSelectScene {
    constructor() {
        this.game = null;
        this.teams = teamsData.teams;
        this.selectedTeam = 0;
        this.hoveredTeam = -1;
        this.selectedDifficulty = 1; // medium
        this.mode = 'quickmatch';
        this.scrollOffset = 0;
        this.phase = 'team'; // 'team' | 'confirm'
        this._fadeObj = { alpha: 1 };
    }

    enter(data) {
        this.mode = data?.mode || 'quickmatch';
        this.phase = 'team';
        this.selectedTeam = 0;
        this._fadeObj = { alpha: 1 };
        this.game.tweens.add(this._fadeObj, { alpha: 0 }, 0.4, Ease.outQuad);
    }

    update(dt, time) {
        const mx = this.game.input.mouseX;
        const my = this.game.input.mouseY;
        this.hoveredTeam = -1;

        // Team grid layout
        const cols = 5;
        const gridStartX = 120;
        const gridStartY = 140;
        const cellW = 200;
        const cellH = 100;
        const gap = 12;

        for (let i = 0; i < this.teams.length; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = gridStartX + col * (cellW + gap);
            const cy = gridStartY + row * (cellH + gap);

            if (this.game.hitTest(mx, my, { x: cx, y: cy, w: cellW, h: cellH })) {
                this.hoveredTeam = i;
            }
        }

        // Handle clicks
        if (this.game.input.clicked) {
            const cx = this.game.input.clickX;
            const cy = this.game.input.clickY;

            // Team selection
            for (let i = 0; i < this.teams.length; i++) {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const tx = gridStartX + col * (cellW + gap);
                const ty = gridStartY + row * (cellH + gap);

                if (this.game.hitTest(cx, cy, { x: tx, y: ty, w: cellW, h: cellH })) {
                    this.game.audio.click();
                    this.selectedTeam = i;
                }
            }

            // Difficulty buttons
            const diffY = 530;
            for (let i = 0; i < DIFFICULTY_KEYS.length; i++) {
                const dx = 300 + i * 180;
                if (this.game.hitTest(cx, cy, { x: dx, y: diffY, w: 160, h: 40 })) {
                    this.game.audio.click();
                    this.selectedDifficulty = i;
                }
            }

            // Play button
            if (this.game.hitTest(cx, cy, { x: 490, y: 610, w: 300, h: 55 })) {
                this.game.audio.click();
                this._startGame();
            }

            // Back button
            if (this.game.hitTest(cx, cy, { x: 30, y: 20, w: 100, h: 40 })) {
                this.game.audio.click();
                this.game.switchScene('menu');
            }
        }
    }

    _startGame() {
        const playerTeam = this.teams[this.selectedTeam];
        const difficulty = DIFFICULTY_KEYS[this.selectedDifficulty];

        if (this.mode === 'tournament') {
            // Generate tournament bracket
            const otherTeams = this.teams.filter((_, i) => i !== this.selectedTeam);
            const shuffled = shuffle([...otherTeams]);
            // Take 15 other teams for 16-team bracket
            const bracket = shuffle([playerTeam, ...shuffled.slice(0, 15)]);

            this.game.switchScene('tournament', {
                playerTeam,
                difficulty,
                bracket,
                round: 0
            });
        } else if (this.mode === 'practice') {
            // Practice — go straight to match with easy AI
            const oppIdx = (this.selectedTeam + 1) % this.teams.length;
            this.game.switchScene('match', {
                playerTeam,
                opponentTeam: this.teams[oppIdx],
                difficulty: 'easy',
                mode: 'practice'
            });
        } else {
            // Quick match — random opponent
            const opponents = this.teams.filter((_, i) => i !== this.selectedTeam);
            const opponent = opponents[Math.floor(Math.random() * opponents.length)];
            this.game.switchScene('match', {
                playerTeam,
                opponentTeam: opponent,
                difficulty,
                mode: 'quickmatch'
            });
        }
    }

    render(r, time) {
        const ctx = r.ctx;

        // Background
        const bg = ctx.createLinearGradient(0, 0, 0, r.H);
        bg.addColorStop(0, '#0a0e27');
        bg.addColorStop(1, '#0d1117');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, r.W, r.H);

        // Title
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 32px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this._getModeTitle(), r.W / 2, 50);

        // Subtitle
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '16px "Outfit", sans-serif';
        ctx.fillText('Choose your team', r.W / 2, 80);

        // Back button
        r.drawButton(30, 20, 100, 40, '← Back', {
            fontSize: 14,
            hovered: this.game.hitTest(this.game.input.mouseX, this.game.input.mouseY,
                { x: 30, y: 20, w: 100, h: 40 })
        });

        // Team grid
        const cols = 5;
        const gridStartX = 120;
        const gridStartY = 110;
        const cellW = 200;
        const cellH = 100;
        const gap = 12;

        for (let i = 0; i < this.teams.length; i++) {
            const team = this.teams[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = gridStartX + col * (cellW + gap);
            const y = gridStartY + row * (cellH + gap);

            const isSelected = i === this.selectedTeam;
            const isHovered = i === this.hoveredTeam;

            // Card background
            ctx.save();
            if (isSelected) {
                ctx.shadowColor = '#FFD700';
                ctx.shadowBlur = 15;
            }

            ctx.fillStyle = isSelected
                ? 'rgba(255,215,0,0.15)'
                : isHovered
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(255,255,255,0.03)';
            ctx.beginPath();
            ctx.roundRect(x, y, cellW, cellH, 8);
            ctx.fill();

            // Border
            ctx.strokeStyle = isSelected ? '#FFD700' : isHovered ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)';
            ctx.lineWidth = isSelected ? 2 : 1;
            ctx.stroke();
            ctx.restore();

            // Jersey color swatch
            ctx.fillStyle = team.colors.primary;
            ctx.beginPath();
            ctx.roundRect(x + 10, y + 12, 28, 36, 4);
            ctx.fill();

            // Secondary color stripe
            ctx.fillStyle = team.colors.secondary;
            ctx.fillRect(x + 10, y + 34, 28, 14);

            // Team name
            ctx.fillStyle = isSelected ? '#FFD700' : '#FFFFFF';
            ctx.font = `bold 15px "Outfit", sans-serif`;
            ctx.textAlign = 'left';
            ctx.fillText(team.name, x + 48, y + 30);

            // Short name
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.font = '12px "Outfit", sans-serif';
            ctx.fillText(team.shortName, x + 48, y + 48);

            // Rating
            ctx.fillStyle = isSelected ? '#FFD700' : 'rgba(255,255,255,0.6)';
            ctx.font = 'bold 20px "Outfit", sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(team.rating, x + cellW - 12, y + 35);

            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.font = '10px "Outfit", sans-serif';
            ctx.fillText('OVR', x + cellW - 12, y + 50);
        }

        // Selected team info panel
        const selTeam = this.teams[this.selectedTeam];
        const panelY = 455;

        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.beginPath();
        ctx.roundRect(120, panelY, r.W - 240, 65, 8);
        ctx.fill();

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 18px "Outfit", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${selTeam.name}`, 140, panelY + 22);

        // Show players
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '13px "Outfit", sans-serif';
        const playerNames = selTeam.players.map(p => p.name).join(' • ');
        ctx.fillText(`Players: ${playerNames}`, 140, panelY + 45);

        // GK
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.textAlign = 'right';
        ctx.fillText(`GK: ${selTeam.goalkeeper.name} (${selTeam.goalkeeper.overall})`, r.W - 140, panelY + 22);

        // Difficulty selection
        const diffY = 535;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DIFFICULTY', r.W / 2, diffY - 10);

        for (let i = 0; i < DIFFICULTY_KEYS.length; i++) {
            const key = DIFFICULTY_KEYS[i];
            const diff = getDifficulty(key);
            const dx = 300 + i * 180;
            const isSelected = i === this.selectedDifficulty;
            const isHovered = this.game.hitTest(this.game.input.mouseX, this.game.input.mouseY,
                { x: dx, y: diffY, w: 160, h: 40 });

            ctx.fillStyle = isSelected
                ? 'rgba(255,215,0,0.2)' : isHovered ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
            ctx.beginPath();
            ctx.roundRect(dx, diffY, 160, 40, 6);
            ctx.fill();
            ctx.strokeStyle = isSelected ? '#FFD700' : 'rgba(255,255,255,0.1)';
            ctx.lineWidth = isSelected ? 2 : 1;
            ctx.stroke();

            ctx.fillStyle = isSelected ? '#FFD700' : '#FFFFFF';
            ctx.font = 'bold 14px "Outfit", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${diff.icon} ${diff.name}`, dx + 80, diffY + 24);
        }

        // Play button
        const playHovered = this.game.hitTest(this.game.input.mouseX, this.game.input.mouseY,
            { x: 490, y: 610, w: 300, h: 55 });

        ctx.save();
        if (playHovered) {
            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur = 20;
        }
        const playGrad = ctx.createLinearGradient(490, 610, 790, 665);
        playGrad.addColorStop(0, playHovered ? '#FFD700' : '#D4A017');
        playGrad.addColorStop(1, playHovered ? '#FFA500' : '#B8860B');
        ctx.fillStyle = playGrad;
        ctx.beginPath();
        ctx.roundRect(490, 610, 300, 55, 10);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#000';
        ctx.font = 'bold 22px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚽  PLAY', 640, 642);

        // Fade
        if (this._fadeObj.alpha > 0) {
            r.drawFade(this._fadeObj.alpha);
        }
    }

    _getModeTitle() {
        switch (this.mode) {
            case 'tournament': return '🏆  TOURNAMENT MODE';
            case 'practice': return '🎯  PRACTICE MODE';
            default: return '⚡  QUICK MATCH';
        }
    }

    exit() {}
}
