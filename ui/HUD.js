// ============================================
// Afro Penalty Cup — Heads Up Display
// ============================================

export class HUD {
    constructor(game) {
        this.game = game;
    }

    render(r, state) {
        const ctx = r.ctx;
        const match = state;
        
        if (match.mode === 'practice') {
            // Practice Scoreboard
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.beginPath();
            ctx.roundRect(r.W / 2 - 150, 10, 300, 70, 10);
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 24px "Outfit", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`GOALS: ${match.playerScore}`, r.W / 2, 40);
            
            ctx.fillStyle = '#FFD700';
            ctx.font = '14px "Outfit", sans-serif';
            ctx.fillText(`Total Kicks: ${match.playerKicks.length}`, r.W / 2, 65);

            this._drawKickIndicators(r, r.W / 2, r.H - 50, match.playerKicks, 'center');
        } else {
            // Scoreboard Background
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.beginPath();
            ctx.roundRect(r.W / 2 - 200, 10, 400, 70, 10);
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Team (Player)
            this._drawTeamScore(r, r.W / 2 - 120, 20, match.playerTeam, match.playerScore, 'left');

            // Center Target Info
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 24px "Outfit", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${match.playerScore} / ${match.targetScore}`, r.W / 2 + 50, 40);
            
            ctx.fillStyle = '#FFD700';
            ctx.font = '14px "Outfit", sans-serif';
            ctx.fillText(`TARGET`, r.W / 2 + 50, 65);

            // Penalty indicators (bottom of screen)
            this._drawKickIndicators(r, r.W / 2, r.H - 50, match.playerKicks, 'center');
        }
        
        // State messaging
        if (state.message && state.messageAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = state.messageAlpha;
            ctx.shadowColor = '#000';
            ctx.shadowBlur = 10;
            ctx.fillStyle = state.messageColor || '#FFD700';
            ctx.font = `bold ${state.messageSize || 48}px "Outfit", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(state.message, r.W / 2, r.H / 2 - 100);
            ctx.restore();
        }
    }

    _drawTeamScore(r, x, y, team, score, align) {
        const ctx = r.ctx;
        
        // Flag/Color swatch
        const flagX = align === 'left' ? x : x - 30;
        ctx.fillStyle = team.colors.primary;
        ctx.fillRect(flagX, y, 30, 20);
        ctx.fillStyle = team.colors.secondary;
        ctx.fillRect(flagX, y + 20, 30, 10);
        
        // Name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px "Outfit", sans-serif';
        ctx.textAlign = align;
        const textX = align === 'left' ? x + 40 : x - 40;
        ctx.fillText(team.shortName, textX, y + 15);
    }

    _drawKickIndicators(r, cx, y, kicks, align) {
        const ctx = r.ctx;
        const radius = 8;
        const gap = 24;
        
        const numKicks = Math.max(5, kicks.length);
        let startX;
        if (align === 'left') startX = cx - (5 * gap) + gap/2;
        else if (align === 'right') startX = cx - gap/2;
        else startX = cx - (numKicks * gap) / 2 + gap/2; // center
        
        for (let i = 0; i < numKicks; i++) {
            let x;
            if (align === 'left') x = startX + i * gap;
            else if (align === 'right') x = startX - (Math.max(4, kicks.length - 1) - i) * gap;
            else x = startX + i * gap; // center
            
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            
            if (i < kicks.length) {
                if (kicks[i] === 'goal') {
                    ctx.fillStyle = '#2ECC71'; // Green
                    ctx.fill();
                } else {
                    ctx.fillStyle = '#E74C3C'; // Red
                    ctx.fill();
                    // Draw X
                    ctx.strokeStyle = '#FFFFFF';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(x - 3, y - 3);
                    ctx.lineTo(x + 3, y + 3);
                    ctx.moveTo(x + 3, y - 3);
                    ctx.lineTo(x - 3, y + 3);
                    ctx.stroke();
                }
            } else {
                ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        }
    }
}
