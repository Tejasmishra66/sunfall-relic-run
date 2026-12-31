const BEST_KEY = 'sunfall-best-score';
const LEGACY_DISTANCE_KEY = 'sunfall-best-distance';

export class UI {
  constructor(state) {
    this.overlay = document.querySelector('#overlay');
    this.title = document.querySelector('#overlay-title');
    this.copy = document.querySelector('#overlay-copy');
    this.controls = document.querySelector('#overlay-controls');
    this.primary = document.querySelector('#primary-button');
    this.hud = document.querySelector('#hud');
    this.touchControls = document.querySelector('#touch-controls');
    this.score = document.querySelector('#score');
    this.coinCount = document.querySelector('#coin-count');
    this.distance = document.querySelector('#distance');
    this.best = document.querySelector('#best');
    this.pauseButton = document.querySelector('#pause-button');
    this.graphicsButton = document.querySelector('#graphics-button');
    this.bestScore = this.loadBest();
    this.coins = 0;
    this.lowGraphics = this.loadLowGraphics();
    this.best.textContent = String(this.bestScore);
    this.updateGraphicsButton();

    this.primary.addEventListener('click', () => this.primaryAction?.());
    this.pauseButton.addEventListener('click', () => this.pause());
    this.graphicsButton.addEventListener('click', () => {
      this.lowGraphics = !this.lowGraphics;
      this.saveLowGraphics();
      this.updateGraphicsButton();
      this.graphicsHandler?.(this.lowGraphics);
    });
    document.querySelectorAll('[data-action]').forEach((button) => {
      button.addEventListener('click', () => this.actionHandler?.(button.dataset.action));
    });
    state.subscribe((value) => this.onStateChange(value));
  }

  loadBest() {
    try {
      const savedScore = Number.parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
      const previousDistance = Number.parseInt(localStorage.getItem(LEGACY_DISTANCE_KEY) || '0', 10) || 0;
      return Math.max(savedScore, previousDistance);
    } catch (error) {
      console.warn('Could not read the saved best score.', error);
      return 0;
    }
  }

  saveBest(value) {
    try {
      localStorage.setItem(BEST_KEY, String(value));
    } catch (error) {
      console.warn('Could not save the best score.', error);
    }
  }

  loadLowGraphics() {
    try {
      return localStorage.getItem('sunfall-low-graphics') === 'true';
    } catch (error) {
      console.warn('Could not read the graphics preference.', error);
      return false;
    }
  }

  saveLowGraphics() {
    try {
      localStorage.setItem('sunfall-low-graphics', String(this.lowGraphics));
    } catch (error) {
      console.warn('Could not save the graphics preference.', error);
    }
  }

  updateGraphicsButton() {
    this.graphicsButton.textContent = `LOW GRAPHICS: ${this.lowGraphics ? 'ON' : 'OFF'}`;
    this.graphicsButton.setAttribute('aria-pressed', String(this.lowGraphics));
  }

  setOnStart(callback) {
    this.startHandler = callback;
    this.primaryAction = callback;
  }

  setOnRestart(callback) {
    this.restartHandler = callback;
  }

  setOnPause(callback) {
    this.pauseHandler = callback;
  }

  setOnResume(callback) {
    this.resumeHandler = callback;
  }

  setOnAction(callback) {
    this.actionHandler = callback;
  }

  setOnGraphics(callback) {
    this.graphicsHandler = callback;
    callback(this.lowGraphics);
  }

  showStart() {
    this.title.innerHTML = 'SUNFALL<br /><span>RELIC RUN</span>';
    this.copy.textContent = 'Run the overgrown causeway as Mira, outrunning the last light of day.';
    this.controls.classList.remove('is-hidden');
    this.graphicsButton.classList.remove('is-hidden');
    this.primary.textContent = 'BEGIN RUN';
    this.primaryAction = this.startHandler;
    this.overlay.classList.remove('is-hidden');
  }

  onStateChange(value) {
    const overlayHidden = value === 'playing' || value === 'crashing';
    this.hud.classList.toggle('is-hidden', value === 'menu');
    this.touchControls.classList.toggle('is-hidden', value !== 'playing');
    this.overlay.classList.toggle('is-hidden', overlayHidden);
    if (value === 'menu') this.showStart();
    if (value === 'paused') {
      this.title.innerHTML = 'RUN<br /><span>PAUSED</span>';
      this.copy.textContent = 'Catch your breath. The causeway will be waiting.';
      this.controls.classList.add('is-hidden');
      this.graphicsButton.classList.add('is-hidden');
      this.primary.textContent = 'RESUME';
      this.primaryAction = this.resumeHandler;
    }
    if (value === 'gameover') {
      this.title.innerHTML = 'RUN<br /><span>OVER</span>';
      this.copy.textContent = `You collected ${this.coins} relics. Score: ${this.score.textContent}.`;
      this.controls.classList.add('is-hidden');
      this.graphicsButton.classList.add('is-hidden');
      this.primary.textContent = 'RUN AGAIN';
      this.primaryAction = this.restartHandler;
    }
  }

  pause() {
    this.pauseHandler?.();
  }

  resume() {
    this.resumeHandler?.();
  }

  restart() {
    this.restartHandler?.();
  }

  update(distance, coins) {
    const roundedDistance = Math.floor(distance);
    this.coins = coins;
    const score = roundedDistance + coins * 50;
    this.distance.textContent = `${roundedDistance} m`;
    this.score.textContent = String(score);
    this.coinCount.textContent = String(coins);
    if (score > this.bestScore) {
      this.bestScore = score;
      this.best.textContent = String(score);
      this.saveBest(score);
    }
  }
}
