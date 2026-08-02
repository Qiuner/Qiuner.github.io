import type * as THREE from "three";

export type FramePhase =
  | "animation"
  | "camera"
  | "effects"
  | "route"
  | "render";

export interface FrameContext {
  frame: number;
  elapsed: number;
  delta: number;
}

export interface Registration {
  dispose(): void;
}

export interface FramePort {
  add(
    phase: FramePhase,
    task: (frame: FrameContext) => void,
    priority?: number,
  ): Registration;
}

export interface ResourceScope {
  defer(cleanup: () => void): Registration;
  dispose(): void;
}

export interface StoryProgressSnapshot {
  progress: number;
  activeId: string;
}

export interface StoryProgressPort {
  read(): StoryProgressSnapshot;
  refresh(): void;
}

export interface InputPort {
  readonly pointer: THREE.Vector2;
}

export interface LoaderPort {
  readonly manager: THREE.LoadingManager;
  hide(): void;
}

export type PortalJourneyState =
  | "dormant"
  | "hinted"
  | "armed"
  | "preparing"
  | "crossing"
  | "unavailable"
  | "rollback";

export interface PortalDescriptor {
  id: string;
  targetWorldId: string;
  eyebrow: string;
  label: string;
  targetLabel: string;
  onStateChange?(state: PortalJourneyState): void;
}

export interface PortalRegistration extends Registration {
  setProximity(value: number): void;
}

export interface PortalPort {
  register(descriptor: PortalDescriptor): PortalRegistration;
}

export interface RendererHost {
  readonly renderer: THREE.WebGLRenderer;
  readonly isMobile: boolean;
  resize(): void;
  dispose(): void;
}

export interface RenderView {
  scene: THREE.Scene;
  camera: THREE.Camera;
  render?: () => void;
}

export interface RenderPort {
  publish(view: RenderView): void;
  current(): RenderView | null;
}

export interface WorldScope {
  readonly frame: FramePort;
  readonly resources: ResourceScope;
  readonly story: StoryProgressPort;
  readonly input: InputPort;
  readonly loader: LoaderPort;
  readonly portals: PortalPort;
  readonly rendering: RendererHost;
  readonly render: RenderPort;
  readonly reducedMotion: MediaQueryList;
}

export interface WorldModule {
  install(scope: WorldScope): Promise<void>;
}
