import { describe, expect, it, vi } from "vitest";
import {
  installFullscreenEscapeLock,
  installImmersiveMode,
} from "../../src/runtime/immersive-mode";

describe("installImmersiveMode", () => {
  it("lets the clicked control run before requesting fullscreen", async () => {
    const order: string[] = [];
    const button = document.createElement("button");
    document.body.append(button);
    button.addEventListener("click", () => order.push("control"));
    const requestFullscreen = vi.fn(async () => {
      order.push("fullscreen");
    });
    const registration = installImmersiveMode({
      document,
      window,
      requestFullscreen,
    });

    button.click();
    await Promise.resolve();

    expect(order).toEqual(["control", "fullscreen"]);
    expect(requestFullscreen).toHaveBeenCalledOnce();
    registration.dispose();
    button.remove();
  });

  it("keeps click fallback available when wheel activation is rejected", async () => {
    const requestFullscreen = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new DOMException("Not allowed", "NotAllowedError"))
      .mockResolvedValueOnce();
    const registration = installImmersiveMode({
      document,
      window,
      requestFullscreen,
    });

    window.dispatchEvent(new WheelEvent("wheel"));
    await Promise.resolve();
    window.dispatchEvent(new MouseEvent("click"));
    await Promise.resolve();

    expect(requestFullscreen).toHaveBeenCalledTimes(2);
    registration.dispose();
  });
});

describe("installFullscreenEscapeLock", () => {
  it("locks Escape after fullscreen starts while a modal layer is active", async () => {
    let active = true;
    const keyboard = {
      lock: vi.fn(async () => undefined),
      unlock: vi.fn(),
    };
    const registration = installFullscreenEscapeLock(() => active, {
      document,
      keyboard,
    });

    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: document.documentElement,
    });
    document.dispatchEvent(new Event("fullscreenchange"));
    await Promise.resolve();

    expect(keyboard.lock).toHaveBeenCalledWith(["Escape"]);

    active = false;
    registration.sync();
    expect(keyboard.unlock).toHaveBeenCalledOnce();
    registration.dispose();
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: null,
    });
  });

  it("does not lock Escape when the modal layer is closed", () => {
    const keyboard = {
      lock: vi.fn(async () => undefined),
      unlock: vi.fn(),
    };
    const registration = installFullscreenEscapeLock(() => false, {
      document,
      keyboard,
    });

    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: document.documentElement,
    });
    document.dispatchEvent(new Event("fullscreenchange"));

    expect(keyboard.lock).not.toHaveBeenCalled();
    registration.dispose();
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: null,
    });
  });
});
