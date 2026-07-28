// ============================================
// Afro Penalty Cup — Entry Point
// ============================================

import { Game } from './engine/Game.js';
import { MenuScene } from './scenes/MenuScene.js';
import { TeamSelectScene } from './scenes/TeamSelectScene.js';
import { MatchScene } from './scenes/MatchScene.js';
import { TournamentScene } from './scenes/TournamentScene.js';
import { ResultScene } from './scenes/ResultScene.js';

window.onload = () => {
    // Hide loading screen
    const loader = document.getElementById('loading-screen');
    if (loader) {
        loader.classList.add('hidden');
        setTimeout(() => loader.remove(), 500);
    }

    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
        console.error('Game canvas not found!');
        return;
    }

    // Initialize Game Engine
    const game = new Game(canvas);

    // Register Scenes
    game.addScene('menu', new MenuScene());
    game.addScene('teamSelect', new TeamSelectScene());
    game.addScene('match', new MatchScene());
    game.addScene('tournament', new TournamentScene());
    game.addScene('result', new ResultScene());

    // Start Game
    game.start();
    
    // Switch to initial scene
    game.switchScene('menu');
    
    // Prevent context menu on right click
    canvas.addEventListener('contextmenu', e => e.preventDefault());
};
