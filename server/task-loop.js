// Self-scheduling tasks: never overlap, stop without rearming.
export class TaskLoop {
  constructor(name, period, run) {
    Object.assign(this, { name, period, run, active: false, timer: null, pending: null });
  }
  start() {
    if (this.active) return;
    this.active = true;
    this.arm();
  }
  arm() {
    if (!this.active) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.pending = Promise.resolve().then(() => this.run()).catch(error => {
        console.error('[' + this.name + ']', error.message);
      }).finally(() => { this.pending = null; this.arm(); });
    }, this.period);
  }
  async stop() {
    this.active = false;
    clearTimeout(this.timer);
    this.timer = null;
    await this.pending;
  }
}
