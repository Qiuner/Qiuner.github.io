import type {
  CollectionNavigationPort,
  CollectionNavigationSnapshot,
  Registration,
} from "./contracts";

type CollectionListener = (snapshot: CollectionNavigationSnapshot) => void;

const OVERVIEW: CollectionNavigationSnapshot = {
  mode: "overview",
  collectionId: null,
  itemIndex: 0,
  itemCount: 0,
};

// Collection navigation is a lateral branch off the vertical overview story.
// It owns DOM state and input interpretation; the World only reads the snapshot
// to decide where the camera should travel.
export class CollectionDirector implements CollectionNavigationPort {
  private readonly enterButtons = [
    ...document.querySelectorAll<HTMLButtonElement>("[data-collection-enter]"),
  ];
  private readonly layer = document.querySelector<HTMLElement>(
    "[data-collection-detail]",
  );
  private readonly panels = [
    ...document.querySelectorAll<HTMLElement>("[data-collection-item]"),
  ];
  private readonly backButton = document.querySelector<HTMLButtonElement>(
    "[data-collection-exit]",
  );
  private readonly previousButton = document.querySelector<HTMLButtonElement>(
    "[data-collection-previous]",
  );
  private readonly nextButton = document.querySelector<HTMLButtonElement>(
    "[data-collection-next]",
  );
  private readonly currentLabel = document.querySelector<HTMLElement>(
    "[data-collection-current]",
  );
  private readonly totalLabel = document.querySelector<HTMLElement>(
    "[data-collection-total]",
  );
  private readonly status = document.querySelector<HTMLElement>(
    "[data-collection-status]",
  );
  private readonly listeners = new Set<CollectionListener>();
  private readonly pageLinks = [
    ...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'),
  ];
  private snapshot: CollectionNavigationSnapshot = { ...OVERVIEW };
  private returnFocus: HTMLElement | null = null;
  private wheelCooldown = 0;
  private touchStartY: number | null = null;

  constructor() {
    this.enterButtons.forEach((button) =>
      button.addEventListener("click", this.handleEnter),
    );
    this.backButton?.addEventListener("click", this.handleExit);
    this.previousButton?.addEventListener("click", this.handlePrevious);
    this.nextButton?.addEventListener("click", this.handleNext);
    this.pageLinks.forEach((link) =>
      link.addEventListener("click", this.handlePageLink),
    );
    document.addEventListener("keydown", this.handleKeydown);
    window.addEventListener("wheel", this.handleWheel, { passive: false });
    window.addEventListener("touchstart", this.handleTouchStart, {
      passive: true,
    });
    window.addEventListener("touchend", this.handleTouchEnd, {
      passive: true,
    });
    this.render();
  }

  read(): CollectionNavigationSnapshot {
    return { ...this.snapshot };
  }

  subscribe(listener: CollectionListener): Registration {
    this.listeners.add(listener);
    listener(this.read());
    return {
      dispose: () => this.listeners.delete(listener),
    };
  }

  exit(): void {
    if (this.snapshot.mode === "overview") return;
    this.snapshot = { ...OVERVIEW };
    document.body.classList.remove("collection-detail-active");
    delete document.documentElement.dataset.collectionMode;
    this.render();
    this.emit();
    this.returnFocus?.focus({ preventScroll: true });
    this.returnFocus = null;
  }

  dispose(): void {
    this.exit();
    this.enterButtons.forEach((button) =>
      button.removeEventListener("click", this.handleEnter),
    );
    this.backButton?.removeEventListener("click", this.handleExit);
    this.previousButton?.removeEventListener("click", this.handlePrevious);
    this.nextButton?.removeEventListener("click", this.handleNext);
    this.pageLinks.forEach((link) =>
      link.removeEventListener("click", this.handlePageLink),
    );
    document.removeEventListener("keydown", this.handleKeydown);
    window.removeEventListener("wheel", this.handleWheel);
    window.removeEventListener("touchstart", this.handleTouchStart);
    window.removeEventListener("touchend", this.handleTouchEnd);
    this.listeners.clear();
  }

  private handleEnter = (event: Event): void => {
    const button = event.currentTarget as HTMLButtonElement;
    const collectionId = button.dataset.collectionEnter;
    const itemCount = this.panels.filter(
      (panel) => panel.dataset.collectionItem === collectionId,
    ).length;
    if (!collectionId || itemCount === 0) return;

    this.returnFocus = button;
    this.snapshot = {
      mode: "detail",
      collectionId,
      itemIndex: 0,
      itemCount,
    };
    document.body.classList.add("collection-detail-active");
    document.documentElement.dataset.collectionMode = collectionId;
    this.render();
    this.emit();
    window.setTimeout(() => this.backButton?.focus({ preventScroll: true }), 450);
  };

  private handleExit = (): void => this.exit();

  private handlePrevious = (): void => this.step(-1);

  private handleNext = (): void => this.step(1);

  private handlePageLink = (): void => {
    if (this.snapshot.mode === "detail") this.exit();
  };

  private handleKeydown = (event: KeyboardEvent): void => {
    if (this.snapshot.mode !== "detail") return;
    if (event.key === "Escape") this.exit();
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      this.step(-1);
    }
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      this.step(1);
    }
  };

  private handleWheel = (event: WheelEvent): void => {
    if (this.snapshot.mode !== "detail") return;
    event.preventDefault();
    if (Math.abs(event.deltaY) < 18 || performance.now() < this.wheelCooldown) {
      return;
    }
    // One physical wheel gesture should select one project, not race through all
    // panels as the browser emits the gesture's remaining wheel events.
    this.wheelCooldown = performance.now() + 620;
    this.step(event.deltaY > 0 ? 1 : -1);
  };

  private handleTouchStart = (event: TouchEvent): void => {
    if (this.snapshot.mode !== "detail") return;
    this.touchStartY = event.changedTouches[0]?.clientY ?? null;
  };

  private handleTouchEnd = (event: TouchEvent): void => {
    if (this.snapshot.mode !== "detail" || this.touchStartY === null) return;
    const endY = event.changedTouches[0]?.clientY;
    if (endY === undefined) return;
    const distance = endY - this.touchStartY;
    this.touchStartY = null;
    if (Math.abs(distance) < 54) return;
    this.step(distance > 0 ? -1 : 1);
  };

  private step(direction: -1 | 1): void {
    if (this.snapshot.mode !== "detail") return;
    // Reversing past the first project returns to the collection entrance,
    // preserving the mental model of leaving a side branch.
    if (direction === -1 && this.snapshot.itemIndex === 0) {
      this.exit();
      return;
    }
    const nextIndex = Math.min(
      this.snapshot.itemCount - 1,
      Math.max(0, this.snapshot.itemIndex + direction),
    );
    if (nextIndex === this.snapshot.itemIndex) return;
    this.snapshot = { ...this.snapshot, itemIndex: nextIndex };
    this.render();
    this.emit();
  }

  private render(): void {
    const isDetail = this.snapshot.mode === "detail";
    if (this.layer) {
      this.layer.setAttribute("aria-hidden", String(!isDetail));
      this.layer.toggleAttribute("inert", !isDetail);
    }

    let visibleIndex = 0;
    this.panels.forEach((panel) => {
      const belongs =
        panel.dataset.collectionItem === this.snapshot.collectionId;
      const active = isDetail && belongs && visibleIndex === this.snapshot.itemIndex;
      panel.classList.toggle("is-active", active);
      panel.setAttribute("aria-hidden", String(!active));
      if (belongs) visibleIndex += 1;
    });

    const current = this.snapshot.itemIndex + 1;
    if (this.currentLabel) {
      this.currentLabel.textContent = String(current).padStart(2, "0");
    }
    if (this.totalLabel) {
      this.totalLabel.textContent = String(this.snapshot.itemCount).padStart(2, "0");
    }
    if (this.previousButton) this.previousButton.disabled = current <= 1;
    if (this.nextButton) {
      this.nextButton.disabled = current >= this.snapshot.itemCount;
    }
    if (this.status && isDetail) {
      const activePanel = this.panels.find((panel) =>
        panel.classList.contains("is-active"),
      );
      this.status.textContent =
        activePanel?.dataset.collectionLabel ?? `项目 ${current}`;
    }
  }

  private emit(): void {
    const snapshot = this.read();
    this.listeners.forEach((listener) => listener(snapshot));
  }
}
