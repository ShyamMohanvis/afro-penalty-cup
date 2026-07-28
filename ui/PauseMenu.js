// ============================================
// Afro Penalty Cup — Pause Menu
// ============================================

export class PauseMenu {
    constructor(game) {
        this.game = game;
        this.hoveredButton = -1;
    }

    update(dt) {
        const mx = this.game.input.mouseX;
        const my = this.game.input.mouseY;
        this.hoveredButton = -1;
        
        const cx = this.game.renderer.W / 2;
        const cy = this.game.renderer.H / 2;
        
        const buttons = [
            { id: 0, rect: { x: cx - 100, y: cy - 40, w: 200, h: 45 } },
            { id: 1, rect: { x: cx - 100, y: cy + 20, w: 200, h: 45 } },
            { id: 2, rect: { x: cx - 100, y: cy + 80, w: 200, h: 45 } }
        ];
        
        for (const b of buttons) {
            if (this.game.hitTest(mx, my, b.rect)) {
                this.hoveredButton = b.id;
            }
        }
        
        if (this.game.input.clicked) {
            const clickX = this.game.input.clickX;
            const clickY = this.game.input.clickY;
            
            for (const b of buttons) {
                if (this.game.hitTest(clickX, clickY, b.rect)) {
                    this.game.audio.click();
                    this._onButtonClick(b.id);
                }
            }
        }
    }

    _onButtonClick(id) {
        switch (id) {
            case 0: // Resume
                this.game.resume();
                break;
            case 1: // Restart
                this.game.resume();
                this.game.scenes[this.game.currentScene].enter(this.game.data);
                break;
            case 2: // Quit
                this.game.resume();
                this.game.switchScene('menu');
                break;
        }
    }

    render(r) {
        const ctx = r.ctx;
        const cx = r.W / 2;
        const cy = r.H / 2;
        
        // Dim background
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(0, 0, r.W, r.H);
        
        // Menu Box
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.roundRect(cx - 150, cy - 120, 300, 280, 12);
        ctx.fill();
        
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Title
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 28px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', cx, cy - 70);
        
        // Buttons
        r.drawButton(cx - 100, cy - 40, 200, 45, 'Resume', {
            hovered: this.hoveredButton === 0,
            fontSize: 18
        });
        r.drawButton(cx - 100, cy + 20, 200, 45, 'Restart Match', {
            hovered: this.hoveredButton === 1,
            fontSize: 18
        });
        r.drawButton(cx - 100, cy + 80, 200, 45, 'Quit to Menu', {
            hovered: this.hoveredButton === 2,
            fontSize: 18
        });
    }
}
