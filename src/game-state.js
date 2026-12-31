export class GameState {
  constructor() {
    this.current = 'menu';
    this.listeners = new Set();
  }

  get isPlaying() {
    return this.current === 'playing';
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.current);
    return () => this.listeners.delete(listener);
  }

  set(next) {
    if (this.current === next) return;
    this.current = next;
    for (const listener of this.listeners) listener(next);
  }

  start() {
    this.set('playing');
  }

  pause() {
    if (this.isPlaying) this.set('paused');
  }

  resume() {
    if (this.current === 'paused') this.set('playing');
  }

  crash() {
    if (this.isPlaying) this.set('crashing');
  }

  finish() {
    if (this.current === 'crashing') this.set('gameover');
  }
}
