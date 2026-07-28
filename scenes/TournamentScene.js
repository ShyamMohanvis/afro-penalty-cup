// ============================================
// Afro Penalty Cup — Tournament Scene
// ============================================

import { updateSave } from '../utils/storage.js';

export class TournamentScene {
    constructor() {
        this.game = null;
    }

    enter(data) {
        this.playerTeam = data.playerTeam;
        this.difficulty = data.difficulty;
        this.bracket = data.bracket || [];
        this.round = data.round || 0; // 0=Ro16, 1=QF, 2=SF, 3=Final, 4=Champion
        
        // Match simulation from previous round
        if (data.matchResult) {
            if (data.matchResult === 'win') {
                this._advanceBracket();
            } else {
                this.state = 'eliminated';
                return;
            }
        }
        
        if (this.round === 4) {
            this.state = 'champion';
            updateSave({ tournamentsWon: this.game.data.tournamentsWon + 1 || 1 });
            this.game.audio.goal(); // cheer
        } else {
            this.state = 'viewing';
            // Find who player plays next
            const nextOpponent = this._findNextOpponent();
            this.nextOpponent = nextOpponent;
        }
    }

    _advanceBracket() {
        this.round++;
        
        // Simulate other matches in the bracket
        // For round 0 (16 teams), we need 8 winners.
        // The player is at an unknown index, but we just simulate pairs.
        const newBracket = [];
        for (let i = 0; i < this.bracket.length; i += 2) {
            const team1 = this.bracket[i];
            const team2 = this.bracket[i + 1];
            
            if (team1 === this.playerTeam) {
                newBracket.push(team1);
            } else if (team2 === this.playerTeam) {
                newBracket.push(team2);
            } else {
                // AI vs AI — higher rating has better chance
                const chance = 0.5 + ((team1.rating - team2.rating) * 0.02);
                newBracket.push(Math.random() < chance ? team1 : team2);
            }
        }
        this.bracket = newBracket;
    }

    _findNextOpponent() {
        const playerIndex = this.bracket.indexOf(this.playerTeam);
        // Opponent is the other team in the pair
        const oppIndex = playerIndex % 2 === 0 ? playerIndex + 1 : playerIndex - 1;
        return this.bracket[oppIndex];
    }

    update(dt) {
        if (this.game.input.clicked) {
            const cx = this.game.input.clickX;
            const cy = this.game.input.clickY;
            
            if (this.state === 'viewing') {
                if (this.game.hitTest(cx, cy, { x: 490, y: 610, w: 300, h: 55 })) {
                    this.game.audio.click();
                    this.game.switchScene('match', {
                        playerTeam: this.playerTeam,
                        opponentTeam: this.nextOpponent,
                        difficulty: this.difficulty,
                        mode: 'tournament',
                        bracket: this.bracket,
                        round: this.round
                    });
                }
            } else if (this.state === 'eliminated' || this.state === 'champion') {
                if (this.game.hitTest(cx, cy, { x: 490, y: 610, w: 300, h: 55 })) {
                    this.game.audio.click();
                    this.game.switchScene('menu');
                }
            }
        }
    }

    render(r) {
        const ctx = r.ctx;
        
        // Background
        const bg = ctx.createLinearGradient(0, 0, 0, r.H);
        bg.addColorStop(0, '#0a0e27');
        bg.addColorStop(1, '#0d1117');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, r.W, r.H);
        
        // Title
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 36px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        
        let title = 'TOURNAMENT';
        if (this.round === 0) title = 'ROUND OF 16';
        if (this.round === 1) title = 'QUARTER FINALS';
        if (this.round === 2) title = 'SEMI FINALS';
        if (this.round === 3) title = 'FINAL';
        
        if (this.state === 'champion') title = 'CHAMPION!';
        if (this.state === 'eliminated') title = 'ELIMINATED';
        
        ctx.fillText(`🏆 ${title} 🏆`, r.W / 2, 60);

        // Draw bracket visualization
        if (this.state !== 'champion' && this.state !== 'eliminated') {
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.font = '24px "Outfit", sans-serif';
            ctx.fillText('Next Match:', r.W / 2, 200);
            
            // Player vs Opponent
            this._drawTeamCard(ctx, r.W / 2 - 250, 250, this.playerTeam);
            ctx.fillStyle = '#FFF';
            ctx.font = 'bold 30px "Outfit", sans-serif';
            ctx.fillText('VS', r.W / 2, 300);
            this._drawTeamCard(ctx, r.W / 2 + 50, 250, this.nextOpponent);
            
            // Play Button
            r.drawButton(490, 610, 300, 55, 'PLAY MATCH', {
                hovered: this.game.hitTest(this.game.input.mouseX, this.game.input.mouseY, { x: 490, y: 610, w: 300, h: 55 })
            });
        } else {
            // End state
            ctx.fillStyle = '#FFF';
            ctx.font = '24px "Outfit", sans-serif';
            const msg = this.state === 'champion' ? 'Congratulations! You won the Afro Penalty Cup!' : 'Better luck next time.';
            ctx.fillText(msg, r.W / 2, 300);
            
            r.drawButton(490, 610, 300, 55, 'MAIN MENU', {
                hovered: this.game.hitTest(this.game.input.mouseX, this.game.input.mouseY, { x: 490, y: 610, w: 300, h: 55 })
            });
        }
    }

    _drawTeamCard(ctx, x, y, team) {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.roundRect(x, y, 200, 100, 10);
        ctx.fill();
        
        ctx.strokeStyle = team === this.playerTeam ? '#FFD700' : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = team.colors.primary;
        ctx.beginPath();
        ctx.roundRect(x + 10, y + 25, 30, 50, 4);
        ctx.fill();
        
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 20px "Outfit", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(team.name, x + 50, y + 55);
    }
}
