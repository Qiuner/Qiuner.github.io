import type { Registration } from "./contracts";

interface ImmersiveEnvironment {
  document: Document;
  window: Window;
  requestFullscreen?: () => Promise<void>;
}

export function installImmersiveMode(
  environment: ImmersiveEnvironment = { document, window },
): Registration {
  const targetDocument = environment.document;
  const targetWindow = environment.window;
  const enterFullscreen =
    environment.requestFullscreen ??
    (() =>
      targetDocument.documentElement.requestFullscreen({
        navigationUI: "hide",
      }));

  const dispose = () => {
    targetWindow.removeEventListener("click", requestImmersiveMode);
    targetWindow.removeEventListener("keyup", requestImmersiveMode);
    targetWindow.removeEventListener("wheel", requestImmersiveMode);
  };

  const requestImmersiveMode = async () => {
    if (targetDocument.fullscreenElement) {
      dispose();
      return;
    }

    try {
      await enterFullscreen();
      dispose();
    } catch {
      // Keep the remaining one-shot fallbacks alive when one event type is not
      // accepted as browser user activation.
    }
  };

  // Click bubbles after the target control's own handler, so Portal and other
  // interactions commit their animation intent before fullscreen resizes the view.
  targetWindow.addEventListener("click", requestImmersiveMode, { once: true });
  targetWindow.addEventListener("keyup", requestImmersiveMode, { once: true });
  targetWindow.addEventListener("wheel", requestImmersiveMode, {
    once: true,
    passive: true,
  });

  return { dispose };
}
