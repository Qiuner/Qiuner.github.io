import { installImmersiveMode } from "./runtime/immersive-mode";

const canvas = document.querySelector<HTMLCanvasElement>("#world");

installImmersiveMode();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  // The service worker is intentionally minimal: it enables installed-app
  // behavior without taking ownership of the site's asset caching policy.
  void navigator.serviceWorker.register("./sw.js").catch(() => undefined);
}

document.querySelector<HTMLElement>("[data-year]")!.textContent = String(
  new Date().getFullYear(),
);

if (canvas) {
  void Promise.all([
    import("./runtime/experience-runtime"),
    import("./worlds/cosmic"),
    import("./worlds/registry"),
  ])
    .then(([runtime, cosmic, registry]) =>
      runtime.startExperience(
        canvas,
        cosmic.cosmicWorld,
        registry.worldRegistry,
      ),
    )
    .catch((error) => {
      console.error("[portfolio] Experience failed to start:", error);
    });
}
