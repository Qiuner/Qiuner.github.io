import { beforeEach, describe, expect, it, vi } from "vitest";
import { PortalDirector } from "../../src/runtime/portal-director";

const reducedMotion = {
  matches: true,
  media: "",
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
} satisfies MediaQueryList;

beforeEach(() => {
  document.body.innerHTML = `
    <div data-portal-layer hidden>
      <button data-portal-trigger>
        <span data-portal-eyebrow></span>
        <strong data-portal-label></strong>
        <small data-portal-target></small>
      </button>
      <div data-portal-transition aria-hidden="true">
        <img data-portal-snapshot>
        <p data-portal-status></p>
      </div>
    </div>
  `;
});

describe("PortalDirector", () => {
  it("rolls back to the armed source Portal when the target fails", async () => {
    vi.useFakeTimers();
    const navigate = vi.fn(async () => false);
    const director = new PortalDirector(
      async () => null,
      reducedMotion,
      navigate,
    );
    const portal = director.register({
      id: "test-portal",
      targetWorldId: "missing",
      eyebrow: "Portal",
      label: "Enter",
      targetLabel: "Missing",
    });
    portal.setProximity(1);

    portal.request();
    await vi.runAllTimersAsync();

    const root = document.querySelector<HTMLElement>("[data-portal-layer]");
    expect(navigate).toHaveBeenCalledWith("missing", expect.any(AbortSignal));
    expect(root?.dataset.state).toBe("armed");
    expect(document.body.classList.contains("portal-journey-active")).toBe(
      false,
    );
    director.dispose();
    vi.useRealTimers();
  });

  it("cancels pending journey work when disposed", async () => {
    vi.useFakeTimers();
    let resolveSnapshot: (blob: Blob | null) => void = () => undefined;
    const snapshot = new Promise<Blob | null>((resolve) => {
      resolveSnapshot = resolve;
    });
    const navigate = vi.fn(async () => true);
    const director = new PortalDirector(
      async () => snapshot,
      reducedMotion,
      navigate,
    );
    const portal = director.register({
      id: "test-portal",
      targetWorldId: "target",
      eyebrow: "Portal",
      label: "Enter",
      targetLabel: "Target",
    });
    portal.setProximity(1);
    portal.request();

    director.dispose();
    resolveSnapshot(null);
    await Promise.resolve();
    await vi.runAllTimersAsync();

    expect(navigate).not.toHaveBeenCalled();
    expect(document.body.classList.contains("portal-journey-active")).toBe(
      false,
    );
    vi.useRealTimers();
  });

  it("skips snapshot capture for the static transition budget", async () => {
    vi.useFakeTimers();
    const capture = vi.fn(async () => null);
    const director = new PortalDirector(
      capture,
      reducedMotion,
      async () => true,
      () => "static",
    );
    const portal = director.register({
      id: "test-portal",
      targetWorldId: "target",
      eyebrow: "Portal",
      label: "Enter",
      targetLabel: "Target",
    });
    portal.setProximity(1);
    portal.request();
    await vi.runAllTimersAsync();

    expect(capture).not.toHaveBeenCalled();
    director.dispose();
    vi.useRealTimers();
  });
});
