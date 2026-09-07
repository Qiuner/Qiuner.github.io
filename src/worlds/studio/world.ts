// Qiuner’s Room 把原创 3D 房间、物件交互和 Portal 安装到 Runtime Scope。
// Runtime 继续独占 renderer、RAF、URL 切换与跨世界资源回收。
import * as THREE from "three";
import type {
  ActivityLevel,
  PortalDescriptor,
  PortalJourneyState,
  PortalRegistration,
  QualityBudget,
  WorldModule,
} from "../../runtime/contracts";
import { installFullscreenEscapeLock } from "../../runtime/immersive-mode";
import { WORLD_PORTALS } from "../portals.config";
import { studioBinding, type StudioExhibitId } from "./binding";
import { studioManifest } from "./manifest";
import {
  isStudioPortalTarget,
  StudioRoom,
  type StudioPortalTargetId,
} from "./scene/studio-room";
import { createStudioOverlay } from "./ui/studio-overlay";
import "./ui/style.css";
import { createQiunerComputer } from "../computer/qiuner-os";
import "../computer/style.css";

const STUDIO_PORTALS = {
  "portal-cosmic": WORLD_PORTALS.studioToCosmic,
  "portal-linework": WORLD_PORTALS.studioToLinework,
  "portal-archipelago": WORLD_PORTALS.studioToArchipelago,
} satisfies Record<StudioPortalTargetId, PortalDescriptor>;

export const studioWorld: WorldModule = {
  manifest: studioManifest,
  async install(scope) {
    const renderer = scope.rendering.renderer;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0xdedbd3, 1);

    let activity: ActivityLevel = scope.lifecycle.activity;
    let quality: QualityBudget = scope.lifecycle.quality;
    let selected: StudioExhibitId | null = null;
    let computerOpen = false;
    const escapeLock = installFullscreenEscapeLock(() => selected !== null || computerOpen);
    let dragMoved = false;
    let pinchDistance = 0;
    let bikeSteeringPointer: number | null = null;
    const pointers = new Map<number, { x: number; y: number }>();
    const room = new StudioRoom(studioBinding, scope.loader.manager);
    room.resize(window.innerWidth, window.innerHeight);
    let resolveAbort: (ready: boolean) => void = () => undefined;
    const aborted = new Promise<boolean>((resolve) => {
      resolveAbort = resolve;
    });
    const handleInstallAbort = (): void => resolveAbort(false);
    scope.signal.addEventListener("abort", handleInstallAbort, { once: true });
    const roomReady = await Promise.race([
      room.ready().then(() => true),
      aborted,
    ]);
    scope.signal.removeEventListener("abort", handleInstallAbort);
    if (!roomReady) {
      room.dispose();
      return;
    }

    let portal: PortalRegistration | null = null;
    let portalTarget: StudioPortalTargetId | null = null;
    const setPortal = (target: StudioPortalTargetId): PortalRegistration => {
      if (portal && portalTarget === target) return portal;
      portal?.dispose();
      portalTarget = target;
      room.setActivePortalTarget(target);
      portal = scope.portals.register({
        ...STUDIO_PORTALS[target],
        getTransitionOrigin: () => room.getPortalTransitionOrigin(
          target,
          window.innerWidth,
          window.innerHeight,
        ),
        onStateChange: (state: PortalJourneyState) => room.setPortalState(state, target),
      });
      portal.setProximity(activity === "active" ? 1 : 0);
      return portal;
    };
    setPortal("portal-cosmic");
    const computer = createQiunerComputer({
      onOpenChange(open) {
        computerOpen = open;
        escapeLock.sync();
      },
    });

    const overlay = createStudioOverlay({
      bindings: studioBinding,
      onEnter: () => {
        renderer.domElement.focus();
      },
      onSelect: (id) => {
        selected = id;
        escapeLock.sync();
        room.select(id);
        const binding = studioBinding.find((item) => item.id === id);
        scope.focus.commit(
          binding
            ? binding.kind === "project"
              ? binding.portfolioId
              : binding.entryId
            : null,
        );
      },
      onNightChange: (night) => room.setNight(night),
    });
    document.body.append(overlay.root);
    document.body.append(computer.root);
    overlay.setActivity(activity === "active");
    computer.setActivity(activity === "active");
    overlay.focusEntry();
    const focusRegistration = scope.focus.register((focusId) => {
      if (!focusId) {
        if (selected) overlay.hide();
        return true;
      }
      const binding = studioBinding.find((item) =>
        item.kind === "project"
          ? item.portfolioId === focusId
          : item.entryId === focusId,
      );
      if (!binding) return false;
      overlay.enter();
      overlay.show(binding.id);
      return true;
    });

    const activateAtPointer = (): void => {
      const target = room.hitTest(scope.input.pointer);
      if (isStudioPortalTarget(target)) {
        setPortal(target).request();
        return;
      }
      if (target === "computer") {
        computer.open("studio");
        return;
      }
      if (!target || room.activateControl(target)) return;
      const exhibit = studioBinding.find((item) => item.id === target);
      if (exhibit) overlay.show(exhibit.id);
    };

    const handlePointerDown = (event: PointerEvent): void => {
      if (!overlay.hasEntered() || activity !== "active" || event.button !== 0) return;
      const wasEmpty = pointers.size === 0;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      dragMoved = false;
      // 车把只独占首个单指；第二指介入时立即恢复房间的双指缩放语义。
      if (wasEmpty) {
        const bounds = renderer.domElement.getBoundingClientRect();
        const target = room.hitTestViewport(
          event.clientX - bounds.left,
          event.clientY - bounds.top,
          bounds.width,
          bounds.height,
        );
        if (target === "bike-handlebar") bikeSteeringPointer = event.pointerId;
      }
      if (pointers.size === 2) {
        bikeSteeringPointer = null;
        const [first, second] = [...pointers.values()];
        pinchDistance = Math.hypot(second.x - first.x, second.y - first.y);
      }
      renderer.domElement.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent): void => {
      const previous = pointers.get(event.pointerId);
      if (!previous || activity !== "active") return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size >= 2) {
        const [first, second] = [...pointers.values()];
        const nextDistance = Math.hypot(second.x - first.x, second.y - first.y);
        if (pinchDistance > 0) room.zoom((pinchDistance - nextDistance) * 2.2);
        pinchDistance = nextDistance;
        dragMoved = true;
        return;
      }
      const deltaX = event.clientX - previous.x;
      const deltaY = event.clientY - previous.y;
      if (Math.abs(deltaX) + Math.abs(deltaY) > 2) dragMoved = true;
      if (bikeSteeringPointer === event.pointerId) {
        room.steerBike(deltaX);
        return;
      }
      room.orbit(deltaX, deltaY);
    };

    const handlePointerUp = (event: PointerEvent): void => {
      const wasTracking = pointers.has(event.pointerId);
      const wasTap = wasTracking && pointers.size === 1 && !dragMoved;
      const wasBikeSteering = bikeSteeringPointer === event.pointerId;
      if (wasBikeSteering) bikeSteeringPointer = null;
      pointers.delete(event.pointerId);
      pinchDistance = 0;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
      if (wasTap && !wasBikeSteering) activateAtPointer();
    };

    const handleWheel = (event: WheelEvent): void => {
      if (!overlay.hasEntered() || activity !== "active") return;
      event.preventDefault();
      room.zoom(event.deltaY);
    };
    const handleKeydown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      if (computer.isOpen()) {
        event.preventDefault();
        event.stopPropagation();
        computer.close();
        return;
      }
      if (!selected) return;
      event.preventDefault();
      event.stopPropagation();
      overlay.hide();
    };
    const handleResize = (): void => room.resize(window.innerWidth, window.innerHeight);

    const previousTouchAction = renderer.domElement.style.touchAction;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("pointercancel", handlePointerUp);
    renderer.domElement.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("keydown", handleKeydown, { capture: true });
    window.addEventListener("resize", handleResize);

    const applyQuality = (budget: QualityBudget): void => {
      quality = budget;
      renderer.shadowMap.enabled = quality.shadows !== "off";
      renderer.shadowMap.type = THREE.PCFShadowMap;
      room.setQuality(quality);
    };
    applyQuality(quality);

    const activityRegistration = scope.lifecycle.onActivity((level) => {
      activity = level;
      const active = level === "active";
      overlay.setActivity(active);
      computer.setActivity(active);
      computerOpen = active && computer.isOpen();
      portal?.setProximity(active ? 1 : 0);
      if (!active) {
        pointers.clear();
        bikeSteeringPointer = null;
        renderer.domElement.style.cursor = "";
      }
    });
    const qualityRegistration = scope.lifecycle.onQuality(applyQuality);
    const frameRegistration = scope.frame.add("animation", (frame) => {
      if (activity !== "active" && activity !== "near") return;
      const hovered = room.update(
        frame.elapsed,
        scope.input.pointer,
        scope.reducedMotion.matches,
      );
      if (isStudioPortalTarget(hovered) && portalTarget !== hovered) {
        setPortal(hovered).preload();
      }
      if (activity === "active" && overlay.hasEntered()) {
        overlay.setHovered(hovered);
        renderer.domElement.style.cursor = pointers.size > 0
          ? "grabbing"
          : hovered === "bike-handlebar"
            ? "grab"
            : hovered
              ? "pointer"
              : "grab";
      }
    });

    scope.resources.defer(() => {
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("pointercancel", handlePointerUp);
      renderer.domElement.removeEventListener("wheel", handleWheel);
      renderer.domElement.style.touchAction = previousTouchAction;
      renderer.domElement.style.cursor = "";
      window.removeEventListener("keydown", handleKeydown, { capture: true });
      window.removeEventListener("resize", handleResize);
      frameRegistration.dispose();
      activityRegistration.dispose();
      qualityRegistration.dispose();
      focusRegistration.dispose();
      escapeLock.dispose();
      portal?.dispose();
      computer.dispose();
      overlay.dispose();
      room.dispose();
    });

    // Portal Journey 只能在目标世界已经提交首帧之后交换 Session 所有权。
    room.update(0, scope.input.pointer, scope.reducedMotion.matches);
    scope.render.publish({ scene: room.scene, camera: room.camera });
    scope.loader.hide();
  },
};
