// ============================================
// Afro Penalty Cup — Game Manager
// ============================================

import { Renderer } from './Renderer.js';
import { Audio } from './Audio.js';
import { TweenManager, ParticleSystem, ScreenEffects } from './Animation.js';
import { Ease } from '../utils/math.js';

export class Game {
    constructor(canvas) {
        this.renderer = new Renderer(canvas);
        this.audio = new Audio();
        this.tweens = new TweenManager();
        this.particles = new ParticleSystem();
        this.effects = new ScreenEffects();

        this.scenes = {};
        this.currentScene = null;
        this.sceneStack = [];

        this.running = false;
        this.paused = false;
        this.lastTime = 0;
        this.dt = 0;
        this.time = 0;
        this.fps = 0;
        this._fpsFrames = 0;
        this._fpsTime = 0;

        // Transition state
        this.fadeAlpha = 0;
        this.isTransitioning = false;

        // Input state
        this.input = {
            mouseX: 0,
            mouseY: 0,
            mouseDown: false,
            clicked: false,
            clickX: 0,
            clickY: 0,
            touches: [],
            keys: new Set()
        };

        // Data passed between scenes
        this.data = {};

        this._setupInput(canvas);
    }

    // ---- Scene Management ----

    addScene(name, scene) {
        this.scenes[name] = scene;
        scene.game = this;
    }

    switchScene(name, data = {}) {
        if (this.isTransitioning) return;
        
        if (!this.currentScene) {
            // First scene load, no fade needed
            this._executeSceneSwitch(name, data);
            return;
        }

        this.isTransitioning = true;
        this.tweens.add(this, { fadeAlpha: 1 }, 0.2, Ease.linear, () => {
            this._executeSceneSwitch(name, data);
            this.tweens.add(this, { fadeAlpha: 0 }, 0.2, Ease.linear, () => {
                this.isTransitioning = false;
            });
        });
    }

    _executeSceneSwitch(name, data) {
        if (this.currentScene && this.scenes[this.currentScene]?.exit) {
            this.scenes[this.currentScene].exit();
        }
        this.data = { ...this.data, ...data };
        this.currentScene = name;
        this.particles.clear();

        const scene = this.scenes[name];
        if (scene?.enter) {
            scene.enter(this.data);
        }
    }

    pushScene(name, data = {}) {
        if (this.currentScene) {
            this.sceneStack.push(this.currentScene);
        }
        this.switchScene(name, data);
    }

    popScene() {
        if (this.sceneStack.length > 0) {
            const prev = this.sceneStack.pop();
            this.switchScene(prev);
        }
    }

    // ---- Game Loop ----

    start() {
        this.running = true;
        this.lastTime = performance.now();
        this._loop(this.lastTime);
    }

    stop() {
        this.running = false;
    }

    pause() {
        this.paused = true;
    }

    resume() {
        this.paused = false;
        this.lastTime = performance.now();
    }

    _loop(timestamp) {
        if (!this.running) return;

        this.dt = Math.min((timestamp - this.lastTime) / 1000, 0.05); // cap at 50ms
        this.lastTime = timestamp;
        this.time += this.dt;

        // FPS calculation
        this._fpsFrames++;
        this._fpsTime += this.dt;
        if (this._fpsTime >= 1) {
            this.fps = this._fpsFrames;
            this._fpsFrames = 0;
            this._fpsTime = 0;
        }

        // Apply slow-mo
        const effectiveDt = this.dt * this.effects.slowMo;

        if (!this.paused) {
            // Update systems
            this.tweens.update(effectiveDt);
            this.particles.update(effectiveDt);
            this.effects.update(this.dt);

            // Update current scene
            const scene = this.scenes[this.currentScene];
            if (scene?.update) {
                scene.update(effectiveDt, this.time);
            }
        }

        // Render
        this.renderer.clear();
        const ctx = this.renderer.ctx;
        ctx.save();
        this.effects.applyShake(ctx);

        const scene = this.scenes[this.currentScene];
        if (scene?.render) {
            scene.render(this.renderer, this.time);
        }

        // Render particles on top
        this.particles.render(ctx);

        ctx.restore();

        // Screen flash
        this.effects.renderFlash(ctx, this.renderer.W, this.renderer.H);

        // Global Scene Fade Transition
        if (this.fadeAlpha > 0) {
            this.renderer.drawFade(this.fadeAlpha, '#000000');
        }

        // Reset click state
        this.input.clicked = false;

        requestAnimationFrame((t) => this._loop(t));
    }

    // ---- Input Handling ----

    _setupInput(canvas) {
        // Mouse
        canvas.addEventListener('mousemove', (e) => {
            const pos = this.renderer.screenToGame(e.clientX, e.clientY);
            this.input.mouseX = pos.x;
            this.input.mouseY = pos.y;
        });

        canvas.addEventListener('mousedown', (e) => {
            this.input.mouseDown = true;
            const pos = this.renderer.screenToGame(e.clientX, e.clientY);
            this.input.clickX = pos.x;
            this.input.clickY = pos.y;

            // Init audio on first interaction
            this.audio.init();
            this.audio.resume();
        });

        canvas.addEventListener('mouseup', (e) => {
            this.input.mouseDown = false;
            this.input.clicked = true;
            const pos = this.renderer.screenToGame(e.clientX, e.clientY);
            this.input.clickX = pos.x;
            this.input.clickY = pos.y;
        });

        // Touch
        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const pos = this.renderer.screenToGame(touch.clientX, touch.clientY);
            this.input.mouseDown = true;
            this.input.mouseX = pos.x;
            this.input.mouseY = pos.y;
            this.input.clickX = pos.x;
            this.input.clickY = pos.y;

            this.audio.init();
            this.audio.resume();
        }, { passive: false });

        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const pos = this.renderer.screenToGame(touch.clientX, touch.clientY);
            this.input.mouseX = pos.x;
            this.input.mouseY = pos.y;
        }, { passive: false });

        canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.input.mouseDown = false;
            this.input.clicked = true;
        }, { passive: false });

        // Keyboard
        window.addEventListener('keydown', (e) => {
            this.input.keys.add(e.key);
            if (e.key === 'Escape') {
                if (this.paused) this.resume();
                else this.pause();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.input.keys.delete(e.key);
        });
    }

    /** Check if a point is inside a rectangle */
    hitTest(px, py, rect) {
        return px >= rect.x && px <= rect.x + rect.w &&
               py >= rect.y && py <= rect.y + rect.h;
    }
}
