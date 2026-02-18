/**
 * Turn manager for game flow
 */

export const GameState = {
    MENU: 'menu',
    PLAYER_AIM: 'playerAim',
    PLAYER_FIRE: 'playerFire',
    AI_THINK: 'aiThink',
    AI_FIRE: 'aiFire',
    RESOLUTION: 'resolution',
    GAME_OVER: 'gameOver'
};

export class TurnManager {
    constructor() {
        this.state = GameState.MENU;
        this.isPlayerTurn = true;
        this.turnNumber = 0;

        this.stateTimer = 0;
        this.delayDuration = 0;

        this.onStateChange = null;
    }

    startGame() {
        this.state = GameState.PLAYER_AIM;
        this.isPlayerTurn = true;
        this.turnNumber = 1;
        this.updateTurnIndicator();
    }

    setState(newState, delay = 0) {
        if (delay > 0) {
            this.delayDuration = delay;
            this.stateTimer = 0;
            this.pendingState = newState;
        } else {
            this.state = newState;
            this.pendingState = null;

            if (this.onStateChange) {
                this.onStateChange(this.state);
            }
        }
    }

    update(dt) {
        if (this.pendingState) {
            this.stateTimer += dt * 1000;
            if (this.stateTimer >= this.delayDuration) {
                this.state = this.pendingState;
                this.pendingState = null;

                if (this.onStateChange) {
                    this.onStateChange(this.state);
                }
            }
        }
    }

    playerFired() {
        this.setState(GameState.PLAYER_FIRE);
    }

    projectileLanded() {
        this.setState(GameState.RESOLUTION);
    }

    resolutionComplete() {
        if (this.state !== GameState.GAME_OVER) {
            if (this.isPlayerTurn) {
                // Switch to AI turn
                this.isPlayerTurn = false;
                this.setState(GameState.AI_THINK);
            } else {
                // Switch to player turn
                this.isPlayerTurn = true;
                this.turnNumber++;
                this.setState(GameState.PLAYER_AIM);
            }
            this.updateTurnIndicator();
        }
    }

    aiFired() {
        this.setState(GameState.AI_FIRE);
    }

    gameOver(playerWon) {
        this.setState(GameState.GAME_OVER);
        this.playerWon = playerWon;
    }

    updateTurnIndicator() {
        const indicator = document.getElementById('turn-indicator');
        if (indicator) {
            indicator.textContent = this.isPlayerTurn ? 'Your Turn' : 'Enemy Turn';
            indicator.style.color = this.isPlayerTurn ? '#d4af37' : '#ff4757';
            indicator.style.borderColor = this.isPlayerTurn ? '#d4af37' : '#ff4757';
        }
    }

    canPlayerAct() {
        return this.state === GameState.PLAYER_AIM;
    }

    isWaitingForAI() {
        return this.state === GameState.AI_THINK;
    }

    reset() {
        this.state = GameState.MENU;
        this.isPlayerTurn = true;
        this.turnNumber = 0;
        this.stateTimer = 0;
        this.delayDuration = 0;
        this.pendingState = null;
    }
}
