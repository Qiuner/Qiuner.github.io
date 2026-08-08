# Multi-World Portfolio Architecture

[中文版](ARCHITECTURE.zh-CN.md)

Status: Content Kernel and two World Bindings implemented; native Archipelago rendering migration pending
Date: 2026-08-03

## 1. Objective

Build a static-first personal site that can host many radically different
interactive Worlds while preserving one Portfolio, one deployment, one runtime,
and predictable performance on low-end devices.

The architecture must make the third and seventh World additions routine. A new
World should implement a narrow interface, provide bindings and assets, and
leave existing Worlds unchanged.

## 2. Non-Goals

The first architecture phase will not:

- create a public plugin SDK;
- load every World during the first visit;
- introduce a CMS or server database;
- require WebGPU;
- move rendering to `OffscreenCanvas`;
- create a general-purpose game engine;
- rewrite the Archipelago UI before it can be integrated;
- make every World share one visual language.

These are deliberate omissions. Two real World adapters justify the seam; future
possibilities alone do not.

## 3. System Shape

```mermaid
flowchart TD
  Browser[Browser]
  Shell[Static Portfolio Shell]
  Content[Content Kernel]
  Runtime[Experience Runtime]
  Registry[World Registry]
  Portal[Portal Director]
  Frame[Frame Scheduler]
  Quality[Performance Governor]
  Resources[Resource Registry]
  Preload[Preload Scheduler]
  Cosmic[Cosmic World Adapter]
  Sea[Archipelago World Adapter]

  Browser --> Shell
  Shell --> Content
  Shell --> Runtime
  Runtime --> Registry
  Runtime --> Portal
  Runtime --> Frame
  Runtime --> Quality
  Runtime --> Resources
  Runtime --> Preload
  Registry --> Cosmic
  Registry --> Sea
  Content --> Cosmic
  Content --> Sea
```

The Content Kernel and Runtime are deep modules:

- The Content Kernel hides validation, lookup, relationships, and static
  projection behind one semantic interface.
- The Runtime hides lifecycle ordering, cancellation, frame ownership, resource
  cleanup, quality changes, and transition recovery behind one interface.

## 4. Technology Baseline

| Concern | Choice | Reason |
| --- | --- | --- |
| Static host | Astro static output | Portfolio content exists as HTML before the 3D experience starts |
| Build | Vite | TypeScript, code splitting, hashed assets, and GitHub Pages builds |
| Language | TypeScript | Stable contracts for content, Worlds, resources, and transitions |
| 3D baseline | Three.js `WebGLRenderer` | Compatible with both current experiences and custom GLSL/post-processing |
| Archipelago World presentation | Vue adapter initially | The island World's HUD and panels use Vue while Runtime ownership stays outside Vue |
| Deployment | GitHub Actions + GitHub Pages | Pure static hosting in the account-name repository |

Astro is the host, not the visual engine. Vue is the current presentation-layer
technology for the Archipelago World, and future Worlds may use their own local
UI runtimes such as React. Those runtimes remain World-internal adapters; they
do not own site navigation, the shared renderer, the browser frame loop, Portal
Journeys, or cross-World state.

## 5. Repository Shape

```text
src/
  content/
    portfolio.ts
    media.ts
    schema.ts
    index.ts

  shell/
    layouts/
    sections/
    accessible/

  runtime/
    experience-runtime.ts
    world-registry.ts
    frame-scheduler.ts
    input-router.ts
    renderer-host.ts

  resources/
    resource-registry.ts
    asset-manifest.ts
    preload-scheduler.ts

  performance/
    capability-profiler.ts
    performance-governor.ts
    quality-budget.ts

  transitions/
    portal-director.ts
    portal-state.ts
    modes/

  worlds/
    cosmic/
      index.ts
      manifest.ts
      bindings.ts
      world.ts
      render-pipeline.ts
    archipelago/
      index.ts
      manifest.ts
      bindings.ts
      world.ts
      ui/

  platform/
    visibility.ts
    reduced-motion.ts
    webgl-support.ts

scripts/
  build-assets/
  validate-content/
  verify-budgets/

tests/
  content/
  runtime/
  contracts/
  visual/
```

Folders represent ownership, not arbitrary technical categories. World-specific
knowledge remains local to its World.

## 6. Content Kernel

Content is authored as TypeScript constants and validated during the build.

```ts
export const portfolio = {
  person: {
    id: "qiuner",
    name: "Qiuner",
    location: "Fuzhou, CN",
    summary: "...",
  },
  projects: [
    {
      id: "claude-nexus",
      title: "Claude Nexus",
      summary: "...",
      links: {
        product: "...",
        source: "...",
      },
      media: ["claude-nexus-cover"],
      metrics: [
        { label: "stars", value: 511, capturedAt: "2026-08-01" },
      ],
    },
  ],
  awards: [],
  timeline: [],
  capabilities: [],
} as const satisfies Portfolio;
```

Rules:

- IDs are permanent and human-readable.
- Display order is explicit data, never inferred from file order.
- Time-sensitive metrics include the date they were captured.
- Media entries contain semantic roles and variants, not relative layout.
- External links are validated at build time.
- World Bindings may refer only to declared IDs.

The static shell and every World read the same validated snapshot.

## 7. World Module Interface

The selected design combines two levels:

- World authors receive one installation entry point and explicit host
  capabilities.
- The Runtime converts those registrations into an internal typed lifecycle
  state machine.

This keeps the external interface deep without turning lifecycle ordering into
an untyped event protocol.

```ts
export interface WorldModule {
  readonly manifest: WorldManifest;

  install(scope: WorldScope): Promise<void>;
}

export interface WorldScope {
  readonly id: WorldId;
  readonly signal: AbortSignal;
  readonly content: PortfolioSnapshot;
  readonly binding: WorldBinding;
  readonly assets: AssetPort;
  readonly frame: FramePort;
  readonly render: RenderPort;
  readonly lifecycle: LifecyclePort;
  readonly input: InputPort;
  readonly portals: PortalPort;
  readonly overlay: OverlayPort;
  readonly resources: ResourceScope;
}
```

The World Module does not return a public session object. The Runtime records the
installed render view, frame tasks, lifecycle callbacks, input handlers, Portals,
overlays, and resources, then creates its own internal World Session.

### Ordinary World example

```ts
export default defineWorld({
  manifest: cosmicManifest,

  async install(scope) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const avatar = await scope.assets.texture("avatar");

    const world = createCosmicWorld({
      scene,
      camera,
      avatar,
      content: scope.content,
      binding: scope.binding,
    });

    scope.render.publish({ scene, camera });
    scope.frame.add("animation", world.animate);
    scope.frame.add("camera", world.updateCamera);
    scope.lifecycle.onQuality(world.setQuality);
    scope.lifecycle.onActivity(world.setActivity);
    scope.portals.register(world.archipelagoPortal);
    scope.resources.defer(world.dispose);
  },
});
```

`defineWorld` validates common requirements and turns the author-friendly
definition into the formal World Module adapter.

### Interface invariants

- `install` runs once per World Scope.
- `install` must honor the Scope's `AbortSignal`.
- `install` must publish exactly one Render View before completion.
- Frame tasks run only while the internal session state permits their phase.
- Lifecycle callbacks are idempotent and may not change Runtime ownership.
- A World never starts its own browser frame loop.
- A World never creates, resizes, replaces, or disposes the shared renderer.
- All listeners, tasks, UI mounts, workers, audio, and GPU resources belong to
  the Scope.
- If `install` fails, the Scope rolls back every registration atomically.
- After Scope disposal, late asynchronous results must be ignored.

### What the implementation hides

- scene graph structure;
- camera rigs and controls;
- optional physics;
- shaders and post-processing;
- World-specific UI framework;
- region activity calculations;
- interpretation of Quality Budgets;
- visual mapping of Portfolio Entries.

### Host capability ports

```ts
export interface FramePort {
  add(
    phase: FramePhase,
    task: (frame: FrameContext) => void,
    options?: FrameTaskOptions,
  ): Registration;
}

export interface RenderPort {
  publish(view: RenderView): void;
  installPipeline(factory: RenderPipelineFactory): Promise<void>;
}

export interface LifecyclePort {
  onEnter(callback: LifecycleCallback): Registration;
  onLeave(callback: LifecycleCallback): Registration;
  onActivity(callback: (level: ActivityLevel) => void): Registration;
  onQuality(callback: (budget: QualityBudget) => void): Registration;
}

export interface ResourceScope {
  own<T extends Disposable>(resource: T): T;
  defer(cleanup: Cleanup): Registration;
}
```

These are local-substitutable dependencies. Contract tests use in-memory ports;
production uses browser and Three.js adapters. The external World interface does
not expose the Runtime's internal modules.

### Rejected interface shapes

- A public `init/update/render/resize/pause/resume/dispose` object is too
  shallow: every new Runtime behavior expands every World's interface.
- A single `dispatch(event)` method hides the real ordering contract in strings
  and weakens static verification.
- A public typed-state chain is rigorous but makes ordinary Worlds implement
  excessive lifecycle ceremony.

The chosen hybrid keeps type states inside the Runtime and keeps installation
simple at the World seam.

## 8. World Manifest

The manifest lets the Runtime reason about a World before importing or mounting
its implementation.

```ts
export interface WorldManifest {
  id: WorldId;
  title: string;
  entryPoster: MediaId;
  supportedActivities: readonly ActivityLevel[];
  assets: {
    critical: readonly AssetId[];
    deferred: readonly AssetId[];
    quality: Partial<Record<QualityTier, readonly AssetId[]>>;
  };
  budgets: {
    initialTransferKb: number;
    estimatedGpuMb: Partial<Record<QualityTier, number>>;
  };
  features: {
    audio: boolean;
    physics: boolean;
    postProcessing: boolean;
    livePortalBlend: boolean;
  };
}
```

The build fails when a manifest references missing assets or exceeds an approved
budget without an explicit exception.

## 9. Runtime Lifecycle

```mermaid
stateDiagram-v2
  [*] --> unloaded
  unloaded --> preparing: import + install
  preparing --> ready: first pipeline ready
  preparing --> unloaded: abort or failure
  ready --> entering
  entering --> active: enter succeeds
  entering --> disposing: failure
  active --> suspended: tab hidden or ownership parked
  suspended --> active: resume
  active --> leaving: Portal Journey starts
  leaving --> active: rollback
  leaving --> disposing: commit
  disposing --> disposed
  disposed --> [*]
```

Only the Runtime changes session state. A World may emit intent, such as
`portal.requested`, but cannot activate another World.

Failure policy:

- Target installation fails: source remains active and the Portal reports failure.
- Target first render fails: transition rolls back before ownership commit.
- Source `leave` animation fails: Runtime forces cleanup after the target is ready.
- WebGL context is lost: stop frames, retain Portfolio shell, attempt one restore,
  then fall back to static mode.
- Navigation changes during preparation: abort the obsolete target.
- `dispose` throws: continue releasing the remaining Resource Scope and report
  the faulty disposer.

Every Portal Journey receives a monotonically increasing navigation generation.
An asynchronous result may attach resources only when its generation is still
current and its Scope has not been aborted. A newer Portal request cancels an
older uncommitted journey.

## 10. Frame Scheduler

The Runtime owns one browser frame source. Tasks run by phase and priority:

```text
00 input snapshot
10 fixed-step simulation, when a World needs it
20 interaction and navigation
30 camera
40 visual animation
50 effects and uniforms
60 low-frequency UI snapshot
90 quality sampling
100 render
```

Rules:

- Visual `delta` is capped at `1 / 30` second.
- Physics Worlds may maintain a private fixed-step accumulator.
- A hidden document stops rendering and nonessential updates.
- `near` and `distant` activities use lower update frequencies.
- Frame tasks return no newly allocated collections in hot paths.
- The scheduler records phase timings for the Performance Governor.

## 11. Performance Governor

Startup signals select an initial Quality Budget. Real frame timing then becomes
the source of truth.

```ts
export interface QualityBudget {
  tier: "high" | "balanced" | "low" | "static";
  pixelRatioCap: number;
  shadows: "dynamic" | "reduced" | "off";
  postProcessing: "full" | "reduced" | "off";
  effectDensity: number;
  animationRate: 60 | 30 | 15;
  portalMode: "live-dual" | "snapshot" | "static";
  preloadDepth: "next-world" | "critical-only" | "none";
}
```

Policy:

- Degrade quickly after sustained slow frames.
- Upgrade slowly after a long stable interval.
- Use hysteresis to prevent quality oscillation.
- Never switch multiple expensive features in one frame.
- Respect reduced motion and data-saving preferences.
- Persist only a conservative hint; re-measure every visit.

Every World translates the same semantic budget into local decisions.

## 12. Activity Management

Activity is separate from Three.js visibility:

| Level | Objects | Logic | Interaction | Typical use |
| --- | --- | --- | --- | --- |
| active | full | normal | enabled | current camera region |
| near | full or reduced | throttled | optional | next island or chapter |
| distant | simplified | mostly stopped | disabled | far scenery |
| dormant | absent | stopped | disabled | unloaded region or World |

Spatial Worlds may use grids or distance rings. Narrative Worlds may use chapter
indices. The Runtime understands only the Activity Level, not the calculation.

Repeated objects should use instancing or merged geometry when doing so preserves
regional lifecycle. Infinite-looking surfaces and effects should use
camera-centered finite windows.

## 13. Resource and Asset Model

Every Runtime concern creates a Resource Scope:

```text
runtime
world:cosmic/session:42
world:archipelago/session:43
journey:cosmic-to-archipelago/17
shared:font-atlas
```

A Resource Scope can own:

- geometry, material, texture, and render targets;
- event listeners and observers;
- Frame Scheduler registrations;
- timers and animation handles;
- mounted UI roots;
- audio nodes and decoded buffers;
- object URLs and worker handles.

Disposal walks every registered resource even if one disposer fails. Shared
resources use explicit reference counts.

### Build-time work

- generate AVIF/WebP variants for Portfolio media;
- generate KTX2 textures where GPU upload savings justify them;
- compress and validate GLB assets;
- generate LODs and static spatial data;
- hash production filenames;
- emit Asset Manifests with byte sizes;
- reject unused originals from production output;
- enforce per-World budgets.

### Runtime loading order

1. Static Portfolio shell and first poster.
2. Runtime bootstrap.
3. Current World's critical code and assets.
4. Current World's deferred assets during idle time.
5. Likely Portal target's code and low-cost assets when nearby.
6. Target high-quality assets only after stronger entry intent.
7. Release the source World's expensive resources after commit.

Do not preload all Worlds, even on high-end devices.

## 14. Portal Journey

The Portal Director owns the cross-World transaction:

```mermaid
sequenceDiagram
  participant S as Source World
  participant P as Portal Director
  participant T as Target World
  participant R as Runtime

  S->>P: portal.requested(target)
  P->>T: install(scope)
  T-->>P: ready
  P->>S: leave preview
  P->>T: enter preview
  P->>T: render first frame
  T-->>P: frame accepted
  P->>R: commit ownership
  R->>S: dispose
  R->>T: active
```

Transition modes:

- `live-dual`: source and target render to separate targets and are composited.
- `snapshot`: source freezes to a texture while only the target remains live.
- `static`: poster/CSS transition without two live 3D Worlds.

The selected mode comes from the Quality Budget. A Portal does not choose it.

The commit point is strict: the target has completed installation, received an
update, rendered at least one accepted frame, and the transition cover is
sufficient to hide the source. Only then do URL state, input focus, and active
World ownership change together.

URL state changes only when the journey commits:

```text
/?world=cosmic
/?world=archipelago&focus=claude-nexus
```

Back/forward navigation starts the same transaction and can fall back to the
static Portfolio shell.

## 15. Static Shell and Accessibility

The Astro output contains the complete Portfolio:

- identity and introduction;
- project summaries and links;
- awards;
- timeline;
- contact links;
- posters for available Worlds.

The 3D experience enhances this document but is not the only route to content.
Keyboard navigation, reduced motion, WebGL failure, search indexing, and link
sharing continue to work without entering a World.

World UI may visually transform, but a minimal host-controlled escape path,
focus management, and accessible Portfolio view remain available.

## 16. Tests

### Content tests

- IDs are unique and stable.
- World Bindings reference existing Portfolio Entries.
- links and media references are valid.
- time-sensitive metrics include capture dates.

### Runtime contract tests

Run every World Adapter through the same harness:

- installation can be aborted;
- no private frame loop is started;
- registered tasks and callbacks follow Runtime ordering;
- repeated quality and activity changes are safe;
- Scope disposal is terminal and idempotent;
- all Resource Scope registrations are released.

### Portal tests

- successful atomic commit;
- target import failure;
- target asset failure;
- cancellation during preparation;
- rollback before commit;
- source disposal failure after commit;
- history navigation during a journey.

### Performance tests

- Quality Budget hysteresis;
- page-hidden suspension;
- no monotonic GPU resource growth across repeated journeys;
- desktop and mobile visual screenshots for every tier;
- frame-time and draw-call budgets for representative scenes.

## 17. Initial Budgets

Budgets are guardrails, not promises of identical hardware performance.

| Metric | Initial target |
| --- | --- |
| Static shell usable | under 1 second on a warm local connection |
| Initial JavaScript gzip | under 250 KB before current World |
| Current World critical transfer | under 5 MB |
| Balanced desktop frame time P95 | under 20 ms |
| Balanced mobile frame time P95 | under 34 ms |
| Portal target live resources | one target maximum |
| Hidden-page rendering | stopped |
| Repeated journey resource growth | no continuing upward trend |

Every exception is recorded next to the relevant World Manifest.

## 18. Migration Plan

### Phase 0: Preserve

- Keep the current deployed site working.
- Add architecture and contract tests without changing production behavior.

### Phase 1: Static host and Content Kernel

- Introduce Astro, Vite, and TypeScript.
- Move all Portfolio text and links into validated constants.
- Generate the current HTML presentation from the Content Kernel.

### Phase 2: First Runtime adapter

- Create Renderer Host, Frame Scheduler, and Resource Registry.
- Wrap the current space experience as the Cosmic World Adapter.
- Prove mount, suspend, resume, and disposal.

### Phase 3: Performance foundation

- Add Asset Manifests, staged loading, and Performance Governor.
- Remove per-frame scene traversal and temporary allocations from the Cosmic
  World.

### Phase 4: Archipelago adapter

- Preserve the original application behind a temporary iframe adapter.
- Feed Portfolio Projects into the copied application through the
  Archipelago World Binding.
- Align the Three.js version.
- Move renderer, browser frame loop, input ownership, and global store access out
  of the imported Archipelago implementation.
- Retain its Vue HUD as an internal UI adapter initially.
- Add instancing and activity regions where measurements justify them.

### Phase 5: First Portal Journey

- Implement snapshot transition first.
- Add live-dual transition only for the high Quality Budget.
- Verify rollback, history navigation, and resource release.

### Phase 6: World authoring template

- Extract a small example World only after Cosmic and Archipelago both satisfy
  the interface.
- Document art assets, bindings, budgets, and contract tests required for a new
  World.

## 19. Architecture Fitness Rules

The architecture is healthy when:

- changing a project description touches the Content Kernel once;
- adding a World does not edit existing World implementations;
- a failed Portal target leaves the source World usable;
- repeated World switching does not grow memory indefinitely;
- one quality decision changes every active World consistently;
- removing Astro still leaves Runtime complexity, proving the host is not a
  shallow pass-through;
- removing the Runtime would spread lifecycle and resource complexity into every
  World, proving the Runtime earns its depth.
