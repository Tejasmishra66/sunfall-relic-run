const SWIPE_THRESHOLD = 28;

export class Input {
  constructor(element, player, state, ui) {
    this.element = element;
    this.player = player;
    this.state = state;
    this.ui = ui;
    this.pointerStart = null;
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    element.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    element.addEventListener('pointerup', (event) => this.onPointerUp(event));
    element.addEventListener('pointercancel', () => { this.pointerStart = null; });
  }

  onKeyDown(event) {
    if (event.code === 'KeyR' && this.state.current === 'gameover') {
      this.ui.restart();
      return;
    }
    if (event.code === 'Escape' || event.code === 'KeyP') {
      if (this.state.isPlaying) this.ui.pause();
      else if (this.state.current === 'paused') this.ui.resume();
      return;
    }
    if (!this.state.isPlaying || event.repeat) return;

    const actions = {
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      ArrowUp: 'jump',
      KeyW: 'jump',
      Space: 'jump',
      ArrowDown: 'slide',
      KeyS: 'slide'
    };
    const action = actions[event.code];
    if (action) {
      event.preventDefault();
      this.perform(action);
    }
  }

  onPointerDown(event) {
    if (!this.state.isPlaying || event.target.closest('button')) return;
    this.pointerStart = { x: event.clientX, y: event.clientY };
  }

  onPointerUp(event) {
    if (!this.pointerStart || !this.state.isPlaying) return;
    const deltaX = event.clientX - this.pointerStart.x;
    const deltaY = event.clientY - this.pointerStart.y;
    this.pointerStart = null;
    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_THRESHOLD) return;
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      this.perform(deltaX < 0 ? 'left' : 'right');
    } else {
      this.perform(deltaY < 0 ? 'jump' : 'slide');
    }
  }

  perform(action) {
    if (!this.state.isPlaying) return;
    if (action === 'left') this.player.moveLane(-1);
    if (action === 'right') this.player.moveLane(1);
    if (action === 'jump') this.player.jump();
    if (action === 'slide') this.player.slide();
  }
}
