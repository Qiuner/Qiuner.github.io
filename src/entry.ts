const canvas = document.querySelector<HTMLCanvasElement>("#world");

document.querySelector<HTMLElement>("[data-year]")!.textContent = String(
  new Date().getFullYear(),
);

if (canvas) {
  void Promise.all([
    import("./runtime/experience-runtime"),
    import("./worlds/cosmic"),
  ])
    .then(([runtime, world]) =>
      runtime.startExperience(canvas, world.cosmicWorld),
    )
    .catch((error) => {
      console.error("[portfolio] Experience failed to start:", error);
    });
}
