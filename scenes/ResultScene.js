// ============================================
// Afro Penalty Cup — Result Scene
// ============================================

export class ResultScene {
    constructor() {
        this.game = null;
    }

    enter(data) {
        this.playerWon = data.playerWon;
        this.playerTeam = data.playerTeam;
        this.opponentTeam = data.opponentTeam;
        this.playerScore = data.playerScore;
        this.targetScore = data.targetScore;
        this.mode = data.mode;
        
        if (this.playerWon) {
            this.game.audio.goal(); // cheer
        } else {
            this.game.audio.miss(); // groan
        }
    }

    update(dt) {
        if (this.game.input.clicked) {
            const cx = this.game.input.clickX;
            const cy = this.game.input.clickY;
            
            // Rematch
            if (this.game.hitTest(cx, cy, { x: 340, y: 550, w: 250, h: 55 })) {
                this.game.audio.click();
                this.game.switchScene('match', this.game.data);
            }
            
            // Menu
            if (this.game.hitTest(cx, cy, { x: 690, y: 550, w: 250, h: 55 })) {
                this.game.audio.click();
                this.game.switchScene('menu');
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
        
        // Particles for win
        if (this.playerWon && Math.random() < 0.1) {
            this.game.particles.sparkle(r.W / 2 + (Math.random() - 0.5) * 400, Math.random() * 300, 2);
        }
        
        // Title
        ctx.fillStyle = this.playerWon ? '#2ECC71' : '#E74C3C';
        ctx.font = 'bold 50px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.playerWon ? 'YOU WON!' : 'YOU LOST', r.W / 2, 120);

        // Score Card
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.roundRect(r.W / 2 - 300, 200, 600, 200, 15);
        ctx.fill();
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Teams & Score
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 36px "Outfit", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('GOALS', r.W / 2 - 80, 290);
        ctx.textAlign = 'left';
        ctx.fillText('TARGET', r.W / 2 + 80, 290);
        
        ctx.font = 'bold 64px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${this.playerScore} / ${this.targetScore}`, r.W / 2, 310);
        
        // Flags
        ctx.fillStyle = this.playerTeam.colors.primary;
        ctx.fillRect(r.W / 2 - 250, 260, 40, 30);
        ctx.fillStyle = this.opponentTeam.colors.primary;
        ctx.fillRect(r.W / 2 + 210, 260, 40, 30);

        // Buttons
        r.drawButton(340, 550, 250, 55, 'REMATCH', {
            hovered: this.game.hitTest(this.game.input.mouseX, this.game.input.mouseY, { x: 340, y: 550, w: 250, h: 55 })
        });
        
        r.drawButton(690, 550, 250, 55, 'MAIN MENU', {
            hovered: this.game.hitTest(this.game.input.mouseX, this.game.input.mouseY, { x: 690, y: 550, w: 250, h: 55 })
        });
    }
}
