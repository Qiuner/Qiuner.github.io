import type { Registration, ResourceScope } from "./contracts";

export class RuntimeResourceScope implements ResourceScope {
  private cleanups: Array<() => void> = [];
  private disposed = false;

  defer(cleanup: () => void): Registration {
    if (this.disposed) {
      // Late registrations cannot outlive an already-disposed World.
      cleanup();
      return { dispose: () => undefined };
    }

    let active = true;
    this.cleanups.push(cleanup);

    return {
      dispose: () => {
        if (!active) return;
        active = false;
        const index = this.cleanups.indexOf(cleanup);
        if (index >= 0) this.cleanups.splice(index, 1);
        cleanup();
      },
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    // Unwind in reverse registration order, mirroring nested resource setup.
    for (const cleanup of this.cleanups.splice(0).reverse()) {
      try {
        cleanup();
      } catch (error) {
        console.error("[runtime] Resource cleanup failed:", error);
      }
    }
  }
}
