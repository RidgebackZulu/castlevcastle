/**
 * Castle v Castle - Main Game Entry Point
 * A 2D artillery game with WebGL rendering
 */

import { Renderer } from './renderer.js';
import { Terrain } from './entities/terrain.js';
import { Castle } from './entities/castle.js';
import { Projectile } from './entities/projectile.js';
import { ParticleSystem, ScreenShake } from './vfx/particles.js';
import { AIPlayer } from './ai/aiPlayer.js';
import { TurnManager, GameState } from './game/turnManager.js';
import { Controls } from './game/controls.js';

class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.renderer = new Renderer(this.canvas);

        // Game objects
        this.terrain = null;
        this.playerCastle = null;
        this.enemyCastle = null;
        this.projectile = null;

        // Systems
        this.particles = new ParticleSystem();
        this.screenShake = new ScreenShake();
        this.turnManager = new TurnManager();
        this.controls = new Controls();
        this.ai = null;

        // Visual elements
        this.stars = this.generateStars(100);

        // Timing
        this.lastTime = 0;
        this.aiThinkTimer = 0;

        // UI references
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.playerHealthBar = document.getElementById('player-health');
        this.enemyHealthBar = document.getElementById('enemy-health');

        this.setupEventListeners();
        this.setupGameCallbacks();

        // Start render loop (shows menu)
        requestAnimationFrame((t) => this.gameLoop(t));
    }

    generateStars(count) {
        const stars = [];
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight * 0.6,
                size: 0.5 + Math.random() * 1.5,
                brightness: 0.3 + Math.random() * 0.7,
                offset: Math.random() * Math.PI * 2
            });
        }
        return stars;
    }

    setupEventListeners() {
        // Difficulty buttons
        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const difficulty = btn.dataset.difficulty;
                this.startGame(difficulty);
            });
        });

        // Restart button
        document.getElementById('restart-btn')?.addEventListener('click', () => {
            this.restartGame();
        });

        // Handle resize
        window.addEventListener('resize', () => {
            this.stars = this.generateStars(100);
            if (this.terrain) {
                this.terrain = new Terrain(this.renderer.width, this.renderer.height);
                this.repositionCastles();
            }
        });
    }

    setupGameCallbacks() {
        // Fire callback from controls
        this.controls.onFire = (angle, power) => {
            if (this.turnManager.canPlayerAct()) {
                this.fireProjectile(angle, power, true);
                this.turnManager.playerFired();
                this.controls.setEnabled(false);
            }
        };

        // State change callback
        this.turnManager.onStateChange = (state) => {
            this.handleStateChange(state);
        };
    }

    startGame(difficulty) {
        this.startScreen.classList.add('hidden');

        // Initialize game objects
        this.terrain = new Terrain(this.renderer.width, this.renderer.height);

        const groundY = this.terrain.groundLevel;
        this.playerCastle = new Castle(this.renderer.width * 0.12, groundY, true);
        this.enemyCastle = new Castle(this.renderer.width * 0.88, groundY, false);

        this.ai = new AIPlayer(difficulty);
        this.projectile = null;

        // Reset systems
        this.particles.clear();
        this.controls.reset();
        this.controls.setEnabled(true);
        this.turnManager.startGame();

        this.updateHealthBars();
    }

    repositionCastles() {
        if (this.playerCastle && this.enemyCastle) {
            const groundY = this.terrain.groundLevel;
            this.playerCastle.x = this.renderer.width * 0.12;
            this.playerCastle.groundY = groundY;
            this.enemyCastle.x = this.renderer.width * 0.88;
            this.enemyCastle.groundY = groundY;
        }
    }

    handleStateChange(state) {
        switch (state) {
            case GameState.PLAYER_AIM:
                this.controls.setEnabled(true);
                break;

            case GameState.AI_THINK:
                this.aiThinkTimer = 0;
                break;

            case GameState.RESOLUTION:
                // Short delay then continue
                setTimeout(() => {
                    if (this.turnManager.state === GameState.RESOLUTION) {
                        this.turnManager.resolutionComplete();
                    }
                }, 500);
                break;

            case GameState.GAME_OVER:
                this.showGameOver();
                break;
        }
    }

    fireProjectile(angle, power, isPlayer) {
        let startX, startY;

        if (isPlayer) {
            startX = this.playerCastle.x + 40;
            startY = this.playerCastle.groundY - 100;
            this.particles.createMuzzleFlash(startX, startY, angle);
        } else {
            startX = this.enemyCastle.x - 40;
            startY = this.enemyCastle.groundY - 100;
            this.particles.createMuzzleFlash(startX, startY, 180 - angle);
        }

        this.projectile = new Projectile(startX, startY, angle, power, isPlayer);
        this.screenShake.trigger(5, 0.2);
    }

    updateAI(dt) {
        if (this.turnManager.state !== GameState.AI_THINK) return;

        if (!this.ai) return;

        // Calculate the shot
        const shot = this.ai.calculateShot(this.enemyCastle, this.playerCastle, this.terrain);

        this.aiThinkTimer += dt * 1000;

        if (this.aiThinkTimer >= shot.thinkTime) {
            this.fireProjectile(shot.angle, shot.power, false);
            this.turnManager.aiFired();
        }
    }

    updateProjectile(dt) {
        if (!this.projectile || !this.projectile.active) return;

        this.projectile.update(dt, this.terrain);

        // Check castle collision
        const targetCastle = this.projectile.isPlayer ? this.enemyCastle : this.playerCastle;

        if (this.projectile.checkCastleCollision(targetCastle)) {
            // Hit!
            const damage = 15 + Math.random() * 10;
            const impact = this.projectile.getImpactPosition();
            const destroyed = targetCastle.takeDamage(damage, impact.x, impact.y);

            // Effects
            this.particles.createExplosion(impact.x, impact.y, '#ff6b35', 40);
            this.particles.createDebris(impact.x, impact.y, targetCastle.baseColor, 20);
            this.screenShake.trigger(15, 0.4);

            // Record for AI learning
            if (!this.projectile.isPlayer) {
                this.ai.recordShotResult(impact.x, impact.y, true);
            }

            this.updateHealthBars();

            if (destroyed) {
                this.turnManager.gameOver(this.projectile.isPlayer);
            } else {
                this.turnManager.projectileLanded();
            }
        } else if (!this.projectile.active) {
            // Missed - hit ground or went out of bounds
            const impact = this.projectile.getImpactPosition();

            if (this.projectile.hasLanded) {
                this.particles.createDust(impact.x, impact.y, 30);
                this.screenShake.trigger(3, 0.1);
            }

            // Record for AI learning
            if (!this.projectile.isPlayer) {
                this.ai.recordShotResult(impact.x, impact.y, false);
            }

            this.turnManager.projectileLanded();
        }
    }

    updateHealthBars() {
        if (this.playerHealthBar && this.playerCastle) {
            const percent = (this.playerCastle.health / this.playerCastle.maxHealth) * 100;
            this.playerHealthBar.style.width = `${percent}%`;
        }

        if (this.enemyHealthBar && this.enemyCastle) {
            const percent = (this.enemyCastle.health / this.enemyCastle.maxHealth) * 100;
            this.enemyHealthBar.style.width = `${percent}%`;
        }
    }

    showGameOver() {
        const title = document.getElementById('game-over-title');
        const message = document.getElementById('game-over-message');

        if (this.turnManager.playerWon) {
            title.textContent = 'Victory!';
            title.style.background = 'linear-gradient(135deg, #2ed573, #7bed9f)';
            title.style.webkitBackgroundClip = 'text';
            title.style.webkitTextFillColor = 'transparent';
            message.textContent = 'You destroyed the enemy castle!';
        } else {
            title.textContent = 'Defeat';
            title.style.background = 'linear-gradient(135deg, #ff4757, #ff6b81)';
            title.style.webkitBackgroundClip = 'text';
            title.style.webkitTextFillColor = 'transparent';
            message.textContent = 'Your castle was destroyed!';
        }

        this.gameOverScreen.classList.remove('hidden');
    }

    restartGame() {
        this.gameOverScreen.classList.add('hidden');
        this.startScreen.classList.remove('hidden');

        this.terrain = null;
        this.playerCastle = null;
        this.enemyCastle = null;
        this.projectile = null;

        this.particles.clear();
        this.turnManager.reset();
        this.controls.reset();

        if (this.ai) {
            this.ai.reset();
        }
    }

    renderAimingIndicator() {
        if (!this.turnManager.canPlayerAct() || !this.playerCastle) return;

        const angle = this.controls.getAimAngle();
        const power = this.controls.getAimPower();

        const startX = this.playerCastle.x + 40;
        const startY = this.playerCastle.groundY - 100;

        // Draw trajectory preview
        const radians = angle * Math.PI / 180;
        const speed = power * 15;
        const vx = Math.cos(radians) * speed;
        const vy = -Math.sin(radians) * speed;

        const points = [];
        let px = startX;
        let py = startY;
        let pvx = vx;
        let pvy = vy;

        // Predict trajectory
        for (let i = 0; i < 50; i++) {
            points.push({ x: px, y: py });

            pvy += 400 * 0.03; // gravity * dt
            px += pvx * 0.03;
            py += pvy * 0.03;

            // Stop at ground
            if (py > this.terrain.getHeightAt(px)) break;
        }

        // Draw dotted trajectory
        for (let i = 0; i < points.length - 1; i += 2) {
            const alpha = 1 - (i / points.length);
            this.renderer.fillCircle(points[i].x, points[i].y, 3, '#4a9eff', alpha * 0.6);
        }

        // Draw cannon
        const cannonLength = 30;
        const cannonX = startX + Math.cos(radians) * cannonLength;
        const cannonY = startY - Math.sin(radians) * cannonLength;

        this.renderer.drawLine(startX, startY, cannonX, cannonY, '#6a9fd5', 8);
        this.renderer.fillCircle(startX, startY, 10, '#4a6fa5');
    }

    renderEnemyCannon() {
        if (!this.enemyCastle) return;

        const startX = this.enemyCastle.x - 40;
        const startY = this.enemyCastle.groundY - 100;

        // Static cannon pointing left
        const angle = 135 * Math.PI / 180;
        const cannonLength = 30;
        const cannonX = startX + Math.cos(angle) * cannonLength;
        const cannonY = startY - Math.sin(angle) * cannonLength;

        this.renderer.drawLine(startX, startY, cannonX, cannonY, '#a55a5a', 8);
        this.renderer.fillCircle(startX, startY, 10, '#8b4a4a');
    }

    gameLoop(currentTime) {
        // Calculate delta time
        const dt = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.lastTime = currentTime;

        // Update
        this.turnManager.update(dt);
        this.controls.update(dt);
        this.updateAI(dt);
        this.updateProjectile(dt);
        this.particles.update(dt);
        this.screenShake.update(dt);

        // Render
        this.render();

        // Continue loop
        requestAnimationFrame((t) => this.gameLoop(t));
    }

    render() {
        this.renderer.clear();

        // Apply screen shake to canvas if using 2D context
        if (!this.renderer.useWebGL && this.renderer.ctx) {
            this.renderer.ctx.save();
            this.screenShake.apply(this.renderer.ctx);
        }

        // Draw sky gradient
        this.renderer.drawSky();

        // Draw stars
        this.renderer.drawStars(this.stars);

        // Draw game objects if game started
        if (this.terrain) {
            this.terrain.render(this.renderer);
        }

        if (this.playerCastle) {
            this.playerCastle.render(this.renderer);
            this.renderAimingIndicator();
        }

        if (this.enemyCastle) {
            this.enemyCastle.render(this.renderer);
            this.renderEnemyCannon();
        }

        if (this.projectile && this.projectile.active) {
            this.projectile.render(this.renderer);
        }

        // Draw particles on top
        this.particles.render(this.renderer);

        // Flush WebGL batch
        this.renderer.flush();

        // Restore canvas transform
        if (!this.renderer.useWebGL && this.renderer.ctx) {
            this.renderer.ctx.restore();
        }
    }
}

// Start game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
