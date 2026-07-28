// ============================================
// Afro Penalty Cup — Match Scene
// ============================================

import { HUD } from '../ui/HUD.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { BallPhysics, BouncePhysics } from '../engine/Physics.js';
import { checkGoalCollision, checkSave } from '../engine/Collision.js';
import { GoalkeeperAI } from '../ai/GoalkeeperAI.js';
import { getDifficulty } from '../ai/Difficulty.js';
import { Ease, clamp, dist, angle } from '../utils/math.js';
import { recordMatch } from '../utils/storage.js';

export class MatchScene {
    constructor() {
        this.game = null;
        this.hud = null;
        this.pauseMenu = null;
        
        this.ballPhysics = new BallPhysics();
        this.bouncePhysics = new BouncePhysics();
        
        this.gkAI = null; // Opponent's GK
        this.playerGkAI = null; // Player's GK (Automated)
        this.shooterAI = null;
        
        this._fadeObj = { alpha: 1 };
        this._resetMatch();
    }

    _resetMatch() {
        this.state = 'intro'; // intro, player_turn, ai_turn, result
        this.phase = 'setup'; // setup, action, resolution
        
        this.round = 1;
        this.isSuddenDeath = false;
        
        this.playerKicks = []; // 'goal' or 'miss'
        this.playerScore = 0;
        
        this.message = 'MATCH START';
        this.messageAlpha = 1;
        this.messageColor = '#FFD700';
        this.messageSize = 48;
        
        this.aimX = 0;
        this.aimY = 0;
        this.power = 0;
        this.powerIncreasing = true;
        this.curve = 0;
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        
        this.playerAnimState = 'idle';
        this.playerAnimFrame = 0;
        this.gkAnimState = 'idle';
        this.gkAnimFrame = 0;
    }

    enter(data) {
        this.playerTeam = data.playerTeam;
        this.opponentTeam = data.opponentTeam;
        this.difficulty = data.difficulty;
        this.mode = data.mode;
        
        this.hud = new HUD(this.game);
        this.pauseMenu = new PauseMenu(this.game);
        
        this.gkAI = new GoalkeeperAI(this.opponentTeam.goalkeeper, this.difficulty);
        this.difficultyObj = getDifficulty(this.difficulty);
        
        // Target Score based on difficulty
        const diffKey = this.difficulty; // string: 'easy', 'medium', 'hard', 'legend'
        if (diffKey === 'easy') this.targetScore = 2;
        else if (diffKey === 'medium') this.targetScore = 3;
        else if (diffKey === 'hard') this.targetScore = 4;
        else this.targetScore = 5; // legend
        
        this._resetMatch();
        this.game.audio.startCrowdAmbient();
        this.game.audio.chirp();
        
        // Intro sequence
        this.game.tweens.add(this._fadeObj, { alpha: 0 }, 0.5, Ease.linear);
        setTimeout(() => this._startNextTurn(), 2000);
    }

    _startNextTurn() {
        this.phase = 'setup';
        this.ballPhysics.reset();
        this.bouncePhysics.active = false;
        
        // Always Player's turn
        if (this.mode === 'practice') {
            this.state = 'player_turn';
            this.message = 'PRACTICE MODE';
            this.messageColor = '#2ECC71';
        } else {
            this.state = 'player_turn';
            this.message = `KICK ${this.playerKicks.length + 1}`;
            this.messageColor = '#2ECC71';
        }
        
        this.messageAlpha = 1;
        this.game.tweens.add(this, { messageAlpha: 0 }, 1.5, Ease.inQuad);
        
        this.playerAnimState = 'idle';
        this.gkAnimState = 'ready';
        this.gkAI.reset();
        
        setTimeout(() => { this.phase = 'action'; }, 1000);
    }

    update(dt, time) {
        if (this.game.paused) {
            this.pauseMenu.update(dt);
            return;
        }

        // Pause toggle
        if (this.game.input.keys.has('Escape')) {
            this.game.input.keys.delete('Escape');
            this.game.pause();
            return;
        }

        if (this.state === 'player_turn') {
            this._updatePlayerTurn(dt);
        }
        
        // Update physics
        if (this.ballPhysics.active) {
            this.ballPhysics.update(dt);
            
            // Bullet Time!
            if (this.ballPhysics.z > 0.85 && this.ballPhysics.z < 0.98 && this.game.effects.slowMo === 1.0) {
                this.game.effects.setSlowMo(0.15, 0.05); // Drop to 15% speed for dramatic effect
                this.game.effects.shake(2, 0.5); // Subtly rumble
            }

            if (this.ballPhysics.hasReachedGoal && this.phase !== 'resolution') {
                this.game.effects.setSlowMo(1.0, 1.0); // Reset slowmo immediately
                this._resolveShot();
            }
        }
        if (this.bouncePhysics.active) {
            this.bouncePhysics.update(dt);
        }
    }

    _updatePlayerTurn(dt) {
        if (this.phase === 'action') {
            // Power meter oscillation
            if (!this.isDragging) {
                if (this.powerIncreasing) {
                    this.power += dt * 1.2;
                    if (this.power >= 1) { this.power = 1; this.powerIncreasing = false; }
                } else {
                    this.power -= dt * 1.2;
                    if (this.power <= 0) { this.power = 0; this.powerIncreasing = true; }
                }
            }

            // Aiming input (drag to shoot)
            if (this.game.input.mouseDown && !this.isDragging) {
                this.isDragging = true;
                this.dragStart = { x: this.game.input.mouseX, y: this.game.input.mouseY };
            }
            
            if (this.isDragging) {
                const dx = this.game.input.mouseX - this.dragStart.x;
                const dy = this.game.input.mouseY - this.dragStart.y;
                
                // Map drag to target
                this.aimX = clamp(dx / 300, -1.2, 1.2);
                this.aimY = clamp(-dy / 250, 0, 1.2); // drag up to aim high
                this.curve = clamp(dx / 400, -1, 1);
                
                if (!this.game.input.mouseDown) { // Released
                    this.isDragging = false;
                    this._executePlayerShot();
                }
            }
        }
        
        // Goalkeeper AI update
        if (this.ballPhysics.active) {
            const gkState = this.gkAI.updateDive(dt);
            this.gkAnimState = gkState.state === 'ready' ? 'ready' : gkState.direction;
            this.gkAnimFrame = gkState.progress;
            
            // Check if GK should dive
            if (this.gkAI.diveState === 'ready' && this.ballPhysics.z > this.gkAI.difficulty.gkReactionTime) {
                this.gkAI.decide(this.ballPhysics.getGoalLinePosition().x, this.ballPhysics.getGoalLinePosition().y);
                this.gkAI.startDive();
            }
        }
    }



    _executePlayerShot() {
        this.phase = 'flying';
        this.playerAnimState = 'runup';
        this.playerAnimFrame = 0;
        
        // Runup animation
        this.game.tweens.add(this, { playerAnimFrame: 1 }, 0.4, Ease.inQuad, () => {
            this.playerAnimState = 'kick';
            this.playerAnimFrame = 0;
            this.game.audio.kick(this.power);
            
            // Kick animation
            this.game.tweens.add(this, { playerAnimFrame: 1 }, 0.3, Ease.outQuad);
            
            // Shoot physics
            // Select random player from team for stats
            const kicker = this.playerTeam.players[Math.floor(Math.random() * 5)];
            this.ballPhysics.shoot(this.aimX, this.aimY, Math.max(0.4, this.power), this.curve, kicker.accuracy);
            this.game.particles.dust(this.game.renderer.W / 2, 600);
        });
    }


    _resolveShot() {
        this.phase = 'resolution';
        const finalPos = this.ballPhysics.getGoalLinePosition();
        
        // 1. Check goal frame collision
        const frameCol = checkGoalCollision(finalPos.x, finalPos.y);
        
        // 2. Check goalkeeper save
        let isSaved = false;
        
        if (frameCol.result === 'goal') {
            // AI GK attempting save
            const reach = this.gkAI.getSaveReach();
            const qual = this.gkAI.getReactionQuality();
            isSaved = checkSave(finalPos.x, finalPos.y, this.gkAI.diveDirection, reach, qual);
            if (isSaved) this.gkAI.recordShot(finalPos.x); // learn tendency
        }

        // Result logic
        const goalRect = this.game.renderer.getGoalRect();
        const bPos = this.ballPhysics.projectToCanvas(goalRect, { x: 640, y: 650 });

        if (isSaved) {
            this._handleResult('SAVE', '#E74C3C', false);
            this.game.audio.save();
            // Bounce off keeper
            this.ballPhysics.active = false;
            this.bouncePhysics.start(bPos.canvasX, bPos.canvasY, finalPos.x < 0 ? 'right' : 'left');
            this.game.effects.shake(15, 0.3);
        } 
        else if (frameCol.result === 'post') {
            this._handleResult('WOODWORK', '#F1C40F', false);
            this.game.audio.postHit();
            this.game.audio.miss();
            this.ballPhysics.active = false;
            this.bouncePhysics.start(bPos.canvasX, bPos.canvasY, frameCol.hitSide);
            this.game.effects.shake(20, 0.4);
        }
        else if (frameCol.result === 'miss') {
            this._handleResult('MISS', '#E74C3C', false);
            this.game.audio.miss();
            this.game.effects.shake(5, 0.2);
        }
        else {
            this._handleResult('GOAL!', '#2ECC71', true);
            this.game.audio.goal();
            this.game.audio.netHit();
            this.game.effects.shake(12, 0.4);
            this.game.effects.screenFlash('#FFFFFF', 0.6);
            this.game.particles.confetti(goalRect.centerX, goalRect.centerY);
            this.game.particles.netRipple(bPos.canvasX, bPos.canvasY);
            this.game.particles.flash(goalRect.centerX - 100, goalRect.centerY);
            this.game.particles.flash(goalRect.centerX + 150, goalRect.centerY + 20);
        }
    }

    _handleResult(text, color, isGoal) {
        this.message = text;
        this.messageColor = color;
        this.messageSize = 72;
        this.messageAlpha = 0;
        this.game.tweens.add(this, { messageAlpha: 1 }, 0.2, Ease.outQuad);
        
        this.playerKicks.push(isGoal ? 'goal' : 'miss');
        if (isGoal) this.playerScore++;
        this.playerAnimState = isGoal ? 'celebrate' : 'disappoint';
        this.playerAnimFrame = 0;
        this.game.tweens.add(this, { playerAnimFrame: 1 }, 1.0, Ease.linear);
        
        setTimeout(() => this._checkMatchEnd(), 2500);
    }

    _checkMatchEnd() {
        if (this.mode === 'practice') {
            this.round = Math.floor(this.playerKicks.length / 2) + 1;
            this._startNextTurn();
            return;
        }

        // Single-player mode 5 kicks logic
        const kicksTaken = this.playerKicks.length;
        const kicksLeft = 5 - kicksTaken;
        
        let matchOver = false;
        let playerWon = false;
        
        // Did player reach the target?
        if (this.playerScore >= this.targetScore) {
            matchOver = true;
            playerWon = true;
        } 
        // Can player still reach the target?
        else if (this.playerScore + kicksLeft < this.targetScore) {
            matchOver = true;
            playerWon = false;
        }
        // Exactly 5 shots taken and didn't reach target
        else if (kicksTaken >= 5) {
            matchOver = true;
            playerWon = false;
        }
        
        if (matchOver) {
            this._endMatch(playerWon);
        } else {
            this.round = kicksTaken + 1;
            this._startNextTurn();
        }
    }

    _endMatch(playerWon) {
        this.game.audio.stopCrowdAmbient();
        this.game.audio.whistle(1.5); // long whistle
        
        // Save stats
        recordMatch(playerWon, this.playerScore, this.playerKicks.filter(k => k === 'miss').length);
        
        this.game.tweens.add(this._fadeObj, { alpha: 1 }, 1.0, Ease.linear, () => {
            if (this.mode === 'tournament') {
                this.game.switchScene('tournament', { 
                    matchResult: playerWon ? 'win' : 'loss',
                    score: `${this.playerScore} / ${this.targetScore}`
                });
            } else {
                this.game.switchScene('result', {
                    playerWon,
                    playerTeam: this.playerTeam,
                    opponentTeam: this.opponentTeam,
                    playerScore: this.playerScore,
                    targetScore: this.targetScore,
                    mode: this.mode
                });
            }
        });
    }

    render(r, time) {
        r.drawSky();
        r.drawStadiumStands(time);
        r.drawStadiumLights();
        r.drawPitch();
        r.drawGoal();
        
        r.drawVignette();

        
        const goalRect = r.getGoalRect();
        
        // Draw Kicker (Always player)
        const kickerTeam = this.playerTeam;
        const gkTeam = this.opponentTeam;
        
        // Draw GK (Always opponent AI)
        let diveStateForRender = this.gkAI.getRenderState();
        let diveProgForRender = this.gkAI.diveProgress;
        
        // Keeper is further back (z depth)
        r.drawGoalkeeper(goalRect.centerX, goalRect.centerY + 55, gkTeam.gkColors, 0.7, diveStateForRender, diveProgForRender);
        
        // Draw Ball
        if (this.ballPhysics.active) {
            r.drawBallTrail(this.ballPhysics.history, goalRect, { x: 640, y: 650 }, kickerTeam.colors.primary);
            const bp = this.ballPhysics.projectToCanvas(goalRect, { x: 640, y: 650 });
            r.drawBall(bp.canvasX, bp.canvasY, bp.scale, this.ballPhysics.rotation);
        } else if (this.bouncePhysics.active) {
            r.drawBall(this.bouncePhysics.x, this.bouncePhysics.y, this.bouncePhysics.scale, time * 10);
        } else if (this.phase !== 'resolution') {
            // Ball on spot
            r.drawBall(640, 650, 1.0, 0);
        }
        
        // Draw Kicker
        if (this.phase !== 'resolution') {
            // Kicker fades out slightly as ball flies for visibility
            r.ctx.globalAlpha = this.ballPhysics.active ? 0.3 : 1.0;
            r.drawPlayer(640, 650, kickerTeam.colors, 1.0, this.playerAnimState, this.playerAnimFrame, true);
            r.ctx.globalAlpha = 1.0;
        } else {
            // Celebration/Disappointment
            r.drawPlayer(640, 650, kickerTeam.colors, 1.0, this.playerAnimState, this.playerAnimFrame, false);
        }
        
        // UI Overlay
        if (this.phase === 'action') {
            // Aiming crosshair & arc
            if (this.isDragging) {
                r.drawTrajectoryArc({ x: 640, y: 650 }, goalRect, this.aimX, this.aimY, this.curve, Math.max(0.4, this.power));

                const aimTarget = new BallPhysics();
                aimTarget.x = this.aimX;
                aimTarget.y = this.aimY;
                aimTarget.z = 1.0;
                const p = aimTarget.projectToCanvas(goalRect, { x: 640, y: 650 });
                r.drawCrosshair(p.canvasX, p.canvasY);
            }
            
            // Power Meter
            r.drawPowerMeter(r.W / 2 - 150, 680, 300, 20, this.power, 1);
            
            r.ctx.fillStyle = '#FFF';
            r.ctx.font = '14px "Outfit"';
            r.ctx.textAlign = 'center';
            r.ctx.fillText(this.isDragging ? 'Release to Kick!' : 'Drag to Aim', r.W / 2, 715);
        }
        
        // Standard HUD
        this.hud.render(r, this);
        
        if (this.game.paused) {
            this.pauseMenu.render(r);
        }
        
        if (this._fadeObj.alpha > 0) {
            r.drawFade(this._fadeObj.alpha);
        }
    }

    exit() {
        this.game.audio.stopCrowdAmbient();
    }
}
