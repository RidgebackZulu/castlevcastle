/**
 * Player controls for aiming and firing
 */

export class Controls {
    constructor() {
        this.angle = 45;    // degrees
        this.power = 50;    // percentage

        this.minAngle = 10;
        this.maxAngle = 80;
        this.minPower = 10;
        this.maxPower = 100;

        this.angleStep = 1;
        this.powerStep = 2;

        // Key states
        this.keys = {};

        // UI elements
        this.angleDisplay = document.getElementById('angle-value');
        this.powerDisplay = document.getElementById('power-value');
        this.powerFill = document.getElementById('power-fill');
        this.fireBtn = document.getElementById('fire-btn');

        this.onFire = null;
        this.enabled = true;

        this.setupEventListeners();
        this.updateUI();
    }

    setupEventListeners() {
        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            if (e.code === 'Space' && this.enabled) {
                e.preventDefault();
                this.fire();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Fire button
        if (this.fireBtn) {
            this.fireBtn.addEventListener('click', () => {
                if (this.enabled) this.fire();
            });
        }
    }

    update(dt) {
        if (!this.enabled) return;

        let changed = false;

        // Angle control (up/down arrows)
        if (this.keys['ArrowUp'] || this.keys['KeyW']) {
            this.angle = Math.min(this.maxAngle, this.angle + this.angleStep);
            changed = true;
        }
        if (this.keys['ArrowDown'] || this.keys['KeyS']) {
            this.angle = Math.max(this.minAngle, this.angle - this.angleStep);
            changed = true;
        }

        // Power control (left/right arrows)
        if (this.keys['ArrowRight'] || this.keys['KeyD']) {
            this.power = Math.min(this.maxPower, this.power + this.powerStep);
            changed = true;
        }
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
            this.power = Math.max(this.minPower, this.power - this.powerStep);
            changed = true;
        }

        if (changed) {
            this.updateUI();
        }
    }

    updateUI() {
        if (this.angleDisplay) {
            this.angleDisplay.textContent = `${Math.round(this.angle)}°`;
        }
        if (this.powerDisplay) {
            this.powerDisplay.textContent = `${Math.round(this.power)}%`;
        }
        if (this.powerFill) {
            this.powerFill.style.width = `${this.power}%`;

            // Color based on power level
            if (this.power > 75) {
                this.powerFill.style.background = 'linear-gradient(90deg, #ff6b35, #ff4757)';
            } else if (this.power > 50) {
                this.powerFill.style.background = 'linear-gradient(90deg, #ffa502, #ff6348)';
            } else {
                this.powerFill.style.background = 'linear-gradient(90deg, #4a9eff, #74b9ff)';
            }
        }
    }

    fire() {
        if (this.onFire && this.enabled) {
            this.onFire(this.angle, this.power);
        }
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        if (this.fireBtn) {
            this.fireBtn.disabled = !enabled;
        }
    }

    getAimAngle() {
        return this.angle;
    }

    getAimPower() {
        return this.power;
    }

    reset() {
        this.angle = 45;
        this.power = 50;
        this.updateUI();
    }
}
