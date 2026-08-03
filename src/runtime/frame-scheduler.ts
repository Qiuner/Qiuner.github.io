import type {
  FrameContext,
  FramePhase,
  FramePort,
  Registration,
} from "./contracts";

// Stable phases make cross-World frame behavior deterministic. Rendering stays
// last so every animation, camera, effect, and route update is visible at once.
const PHASE_ORDER: Record<FramePhase, number> = {
  animation: 10,
  camera: 20,
  effects: 30,
  route: 40,
  render: 100,
};

interface FrameTask {
  phase: FramePhase;
  priority: number;
  run: (frame: FrameContext) => void;
}

export class FrameScheduler implements FramePort {
  private tasks: FrameTask[] = [];
  private frame = 0;
  private animationFrame = 0;
  private lastTime = performance.now();
  private startTime = this.lastTime;
  private started = false;
  private running = false;

  add(
    phase: FramePhase,
    task: (frame: FrameContext) => void,
    priority = 0,
  ): Registration {
    const entry = { phase, priority, run: task };
    this.tasks.push(entry);
    this.tasks.sort(
      (left, right) =>
        PHASE_ORDER[left.phase] - PHASE_ORDER[right.phase] ||
        left.priority - right.priority,
    );

    return {
      dispose: () => {
        const index = this.tasks.indexOf(entry);
        if (index >= 0) this.tasks.splice(index, 1);
      },
    };
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    if (!this.started) {
      this.started = true;
      this.startTime = this.lastTime;
    }
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
  }

  private tick = (now: number): void => {
    if (!this.running) return;

    const rawDelta = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const frame: FrameContext = {
      frame: this.frame,
      elapsed: (now - this.startTime) / 1000,
      // Clamp long background-tab gaps so resumed animations do not jump.
      delta: Math.min(rawDelta, 1 / 30),
    };

    for (const task of this.tasks) task.run(frame);

    this.frame += 1;
    this.animationFrame = requestAnimationFrame(this.tick);
  };
}
