import type {
  PortalDescriptor,
  PortalJourneyState,
  PortalPort,
  PortalRegistration,
  QualityBudget,
} from "./contracts";

interface PortalElements {
  root: HTMLElement;
  trigger: HTMLButtonElement;
  eyebrow: HTMLElement;
  label: HTMLElement;
  target: HTMLElement;
  transition: HTMLElement;
  snapshot: HTMLImageElement;
  status: HTMLElement;
}

type SnapshotCapture = () => Promise<Blob | null>;
type WorldNavigator = (
  targetWorldId: string,
  signal: AbortSignal,
) => Promise<boolean>;
type TransitionMode = QualityBudget["portalMode"];

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

// PortalDirector owns snapshot-backed world transitions while Runtime performs
// the actual World Session swap at the commit point.
export class PortalDirector implements PortalPort {
  private readonly elements: PortalElements | null;
  private readonly captureSnapshot: SnapshotCapture;
  private readonly reducedMotion: MediaQueryList;
  private readonly navigate: WorldNavigator;
  private readonly transitionMode: () => TransitionMode;
  private descriptor: PortalDescriptor | null = null;
  private state: PortalJourneyState = "dormant";
  private proximity = 0;
  private generation = 0;
  private journey: AbortController | null = null;
  private snapshotUrl: string | null = null;

  constructor(
    captureSnapshot: SnapshotCapture,
    reducedMotion: MediaQueryList,
    navigate: WorldNavigator,
    transitionMode: () => TransitionMode = () => "snapshot",
  ) {
    this.captureSnapshot = captureSnapshot;
    this.reducedMotion = reducedMotion;
    this.navigate = navigate;
    this.transitionMode = transitionMode;
    this.elements = this.readElements();
    this.elements?.trigger.addEventListener("click", this.handleRequest);
    document.addEventListener("keydown", this.handleKeydown);
  }

  register(descriptor: PortalDescriptor): PortalRegistration {
    if (this.descriptor && !this.isJourneyActive()) {
      throw new Error("Only one active Portal may be registered per World.");
    }

    this.descriptor = descriptor;
    if (this.elements) {
      this.elements.root.hidden = false;
      this.elements.eyebrow.textContent = descriptor.eyebrow;
      this.elements.label.textContent = descriptor.label;
      this.elements.target.textContent = descriptor.targetLabel;
      this.elements.trigger.setAttribute(
        "aria-label",
        `${descriptor.label}：${descriptor.targetLabel}`,
      );
    }
    this.setState("dormant");

    return {
      setProximity: (value) => this.setProximity(value),
      request: () => this.requestJourney(descriptor),
      dispose: () => {
        if (this.descriptor !== descriptor) return;
        this.descriptor = null;
        this.proximity = 0;
        this.setState("dormant");
        if (this.elements) this.elements.root.hidden = true;
      },
    };
  }

  dispose(): void {
    this.cancelJourney();
    this.elements?.trigger.removeEventListener("click", this.handleRequest);
    document.removeEventListener("keydown", this.handleKeydown);
    this.releaseSnapshot();
    document.body.classList.remove("portal-journey-active");
    delete document.documentElement.dataset.portalJourney;
    delete document.documentElement.dataset.portalMode;
  }

  private readElements(): PortalElements | null {
    const root = document.querySelector<HTMLElement>("[data-portal-layer]");
    const trigger =
      document.querySelector<HTMLButtonElement>("[data-portal-trigger]");
    const eyebrow = document.querySelector<HTMLElement>(
      "[data-portal-eyebrow]",
    );
    const label = document.querySelector<HTMLElement>("[data-portal-label]");
    const target = document.querySelector<HTMLElement>("[data-portal-target]");
    const transition = document.querySelector<HTMLElement>(
      "[data-portal-transition]",
    );
    const snapshot =
      document.querySelector<HTMLImageElement>("[data-portal-snapshot]");
    const status = document.querySelector<HTMLElement>("[data-portal-status]");

    if (
      !root ||
      !trigger ||
      !eyebrow ||
      !label ||
      !target ||
      !transition ||
      !snapshot ||
      !status
    ) {
      return null;
    }

    return {
      root,
      trigger,
      eyebrow,
      label,
      target,
      transition,
      snapshot,
      status,
    };
  }

  private setProximity(value: number): void {
    if (!this.descriptor || this.isJourneyActive()) return;
    this.proximity = clamp(value);
    this.elements?.root.style.setProperty(
      "--portal-proximity",
      this.proximity.toFixed(3),
    );

    if (this.proximity >= 0.82) this.setState("armed");
    else if (this.proximity >= 0.28) this.setState("hinted");
    else this.setState("dormant");
  }

  private setState(state: PortalJourneyState): void {
    this.state = state;
    if (this.elements) {
      this.elements.root.dataset.state = state;
      this.elements.trigger.disabled = state !== "armed";
      this.elements.transition.setAttribute(
        "aria-hidden",
        String(!this.isJourneyActive()),
      );
    }
    this.descriptor?.onStateChange?.(state);
  }

  private isJourneyActive(): boolean {
    return (
      this.state === "preparing" ||
      this.state === "crossing" ||
      this.state === "unavailable" ||
      this.state === "rollback"
    );
  }

  private handleRequest = (): void => {
    if (!this.descriptor || this.state !== "armed") return;
    void this.runJourney();
  };

  private requestJourney(descriptor: PortalDescriptor): void {
    if (this.descriptor !== descriptor) return;
    if (this.state !== "armed") return;
    void this.runJourney();
  }

  private handleKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.isJourneyActive()) {
      this.generation += 1;
      void this.rollback("JOURNEY CANCELLED");
    }
  };

  private async runJourney(): Promise<void> {
    // Both a generation token and AbortController are used because snapshot
    // capture cannot itself be aborted; stale async continuations must be ignored.
    const generation = ++this.generation;
    this.cancelJourney();
    const journey = new AbortController();
    this.journey = journey;

    document.body.classList.add("portal-journey-active");
    document.documentElement.dataset.portalJourney = "preparing";
    const transitionMode = this.transitionMode();
    document.documentElement.dataset.portalMode = transitionMode;
    this.updateStatus("ACQUIRING TIDAL SIGNAL");
    this.setState("preparing");

    const snapshot =
      transitionMode === "static"
        ? null
        : await this.captureSnapshot().catch(() => null);
    if (!this.isCurrent(generation, journey.signal)) return;
    this.installSnapshot(snapshot);

    await this.wait(
      this.reducedMotion.matches || transitionMode === "static" ? 20 : 260,
      journey.signal,
    );
    if (!this.isCurrent(generation, journey.signal)) return;
    document.documentElement.dataset.portalJourney = "crossing";
    this.updateStatus("CROSSING THE THRESHOLD");
    this.setState("crossing");

    await this.wait(
      this.reducedMotion.matches
        ? 40
        : transitionMode === "static"
          ? 180
          : 620,
      journey.signal,
    );
    if (!this.isCurrent(generation, journey.signal)) return;
    const targetWorldId = this.descriptor?.targetWorldId;
    if (!targetWorldId) return;
    const committed = await this.navigate(
      targetWorldId,
      journey.signal,
    ).catch((error) => {
      if (journey.signal.aborted) return false;
      console.error(`[runtime] Portal target failed: ${targetWorldId}`, error);
      return false;
    });
    if (!this.isCurrent(generation, journey.signal)) return;

    if (!committed) {
      this.updateStatus("TARGET WORLD IS STILL BEING PREPARED");
      this.setState("unavailable");
      await this.wait(this.reducedMotion.matches ? 120 : 1050, journey.signal);
      if (!this.isCurrent(generation, journey.signal)) return;
      await this.rollback("RETURNING TO SOURCE WORLD");
      return;
    }

    this.updateStatus("WORLD READY");
    await this.wait(this.reducedMotion.matches ? 20 : 320, journey.signal);
    if (!this.isCurrent(generation, journey.signal)) return;
    this.completeJourney();
  }

  private async rollback(status: string): Promise<void> {
    const journey = this.journey;
    if (!journey || journey.signal.aborted) return;
    document.documentElement.dataset.portalJourney = "rollback";
    this.updateStatus(status);
    this.setState("rollback");
    await this.wait(this.reducedMotion.matches ? 40 : 760, journey.signal);
    if (journey.signal.aborted) return;

    this.journey = null;
    document.body.classList.remove("portal-journey-active");
    delete document.documentElement.dataset.portalJourney;
    delete document.documentElement.dataset.portalMode;
    this.releaseSnapshot();
    this.setState(this.proximity >= 0.82 ? "armed" : "hinted");
    this.elements?.trigger.focus({ preventScroll: true });
  }

  private completeJourney(): void {
    this.journey = null;
    document.body.classList.remove("portal-journey-active");
    delete document.documentElement.dataset.portalJourney;
    delete document.documentElement.dataset.portalMode;
    this.releaseSnapshot();
    this.setState("dormant");
  }

  private cancelJourney(): void {
    this.journey?.abort();
    this.journey = null;
  }

  private isCurrent(generation: number, signal: AbortSignal): boolean {
    return generation === this.generation && !signal.aborted;
  }

  private updateStatus(message: string): void {
    if (this.elements) this.elements.status.textContent = message;
  }

  private installSnapshot(snapshot: Blob | null): void {
    this.releaseSnapshot();
    if (!snapshot || !this.elements) return;
    this.snapshotUrl = URL.createObjectURL(snapshot);
    this.elements.snapshot.src = this.snapshotUrl;
  }

  private releaseSnapshot(): void {
    if (this.snapshotUrl) URL.revokeObjectURL(this.snapshotUrl);
    this.snapshotUrl = null;
    if (this.elements) this.elements.snapshot.removeAttribute("src");
  }

  private wait(duration: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const timer = window.setTimeout(resolve, duration);
      signal.addEventListener(
        "abort",
        () => {
          window.clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
  }
}
