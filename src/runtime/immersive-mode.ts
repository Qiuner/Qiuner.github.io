// 沉浸模式负责首次手势进入 fullscreen，并为模态界面提供按需 Esc 锁定。
// 具体界面仍决定何时关闭；浏览器不支持 Keyboard Lock 时保留原生退出行为。
import type { Registration } from "./contracts";

interface ImmersiveEnvironment {
  document: Document;
  window: Window;
  requestFullscreen?: () => Promise<void>;
}

interface FullscreenKeyboard {
  lock(keys: readonly string[]): Promise<void>;
  unlock(): void;
}

interface FullscreenEscapeLockEnvironment {
  document: Document;
  keyboard?: FullscreenKeyboard;
}

export interface FullscreenEscapeLockRegistration extends Registration {
  sync(): void;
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
      // 某些事件类型可能不被浏览器视为用户激活，保留其余一次性兜底。
    }
  };

  // click 会先让目标控件处理，再冒泡到这里，避免全屏 resize 抢在 Portal 动画意图前发生。
  targetWindow.addEventListener("click", requestImmersiveMode, { once: true });
  targetWindow.addEventListener("keyup", requestImmersiveMode, { once: true });
  targetWindow.addEventListener("wheel", requestImmersiveMode, {
    once: true,
    passive: true,
  });

  return { dispose };
}

export function installFullscreenEscapeLock(
  isActive: () => boolean,
  environment: FullscreenEscapeLockEnvironment = {
    document,
    keyboard: (navigator as Navigator & { keyboard?: FullscreenKeyboard }).keyboard,
  },
): FullscreenEscapeLockRegistration {
  const targetDocument = environment.document;
  const keyboard = environment.keyboard;
  let disposed = false;
  let locked = false;
  let pending = false;
  let requestVersion = 0;

  const release = (): void => {
    requestVersion += 1;
    if (!locked || !keyboard) return;
    keyboard.unlock();
    locked = false;
  };

  const sync = (): void => {
    if (disposed || !keyboard) return;
    if (!isActive() || !targetDocument.fullscreenElement) {
      release();
      return;
    }
    if (locked || pending) return;

    pending = true;
    const version = ++requestVersion;
    void keyboard.lock(["Escape"])
      .then(() => {
        pending = false;
        if (
          disposed
          || version !== requestVersion
          || !isActive()
          || !targetDocument.fullscreenElement
        ) {
          keyboard.unlock();
          return;
        }
        locked = true;
      })
      .catch(() => {
        pending = false;
        // Keyboard Lock 是渐进增强；不支持时继续使用浏览器原生 Esc 行为。
      });
  };

  const handleFullscreenChange = (): void => sync();
  targetDocument.addEventListener("fullscreenchange", handleFullscreenChange);

  return {
    sync,
    dispose() {
      disposed = true;
      release();
      targetDocument.removeEventListener("fullscreenchange", handleFullscreenChange);
    },
  };
}
