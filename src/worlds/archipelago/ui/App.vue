<!-- 海岛 Vue 外壳负责挂载 legacy World、桥接 Host 消息和管理首帧就绪。 -->
<!-- 具体 Three.js 模拟、Portal 演出和跨 World 提交分别由各自所有者负责。 -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { createWorld } from "../scene/world/island-world";
import { loadPortfolioIslands } from "../portfolio-islands";
import {
  installHostBridge,
  notifyFocusedIsland,
  notifyReady,
  requestReturnToHost,
  requestProjectOpen,
} from "../host-bridge";
import { WORLD_NAMING } from "../../worlds.config";
import Hud from "./Hud.vue";
import MobileControls from "./MobileControls.vue";
import Minimap from "./Minimap.vue";
import IslandList from "./IslandList.vue";
import IslandPanel from "./IslandPanel.vue";
import LandmarkPanel from "./LandmarkPanel.vue";
import { BABEL_TOWER_LANDMARK } from "../landmarks";
import { islandById, setIslands, store } from "../store";

const glCanvas = ref<HTMLCanvasElement | null>(null);
const failed = ref(false);
const empty = ref(false);
let disposeHostBridge: (() => void) | null = null;

onMounted(() => {
  if (!glCanvas.value) return;
  try {
    const islands = loadPortfolioIslands();
    setIslands(islands);
    empty.value = islands.length === 0;
    const world = createWorld(glCanvas.value, islands);
    world.onOpenProject = (islandId, projectId) => {
      const project = islandById(islandId)?.projects.find(
        (item) => item.id === projectId,
      );
      if (project)
        requestProjectOpen(islandId, project.id, project.url, project.name);
    };
    disposeHostBridge = installHostBridge(world);
    world.onFirstFrame = () => {
      const loading = document.getElementById("loading");
      if (!loading) {
        notifyReady();
        return;
      }
      let notified = false;
      const notifyRevealReady = () => {
        if (notified) return;
        notified = true;
        notifyReady();
      };
      // Host 揭幕前先让 legacy 加载层退净；超时兜底避免 transitionend 丢失后 Journey 卡住。
      loading.addEventListener("transitionend", notifyRevealReady, {
        once: true,
      });
      window.setTimeout(notifyRevealReady, 1000);
    };
  } catch (e) {
    failed.value = true;
    // 兜底：#loading 遮罩在 #app 之外，只有首帧渲染成功才会淡出移除。
    // 若初始化在渲染器建好之后抛错（shader 编译/建岛/纹理等），首帧永不到来，
    // 这里把 loading 卡面切到失败文案，但保留整套首屏视觉。
    const el = document.getElementById("loading");
    if (el && !el.dataset.failed) {
      el.dataset.failed = "1";
      el.querySelector('[data-role="status"]')!.textContent =
        "这片海暂时起雾了";
      el.querySelector('[data-role="subtitle"]')!.textContent =
        "海岛暂时没能升起来，刷新一下或换台设备再试试。";
    }
    console.error("[island-sea] 世界初始化失败：", e);
  }
});

watch(
  () => store.dockedId ?? store.targetId,
  (islandId) => notifyFocusedIsland(islandId),
);

function enterCosmicGate() {
  requestReturnToHost({
    targetWorldId: WORLD_NAMING.cosmic.id,
    fallbackHref: new URL("../", window.location.href).href,
  });
}

onBeforeUnmount(() => {
  disposeHostBridge?.();
  disposeHostBridge = null;
});
</script>

<template>
  <div class="stage">
    <canvas ref="glCanvas" class="gl"></canvas>
    <template v-if="!failed">
      <Hud />
      <IslandList v-if="store.mode !== 'landed'" />
      <Minimap v-if="store.mode !== 'landed'" />
      <MobileControls v-if="store.mode !== 'landed'" />
      <button
        v-if="store.mode !== 'landed'"
        class="tidal-gate"
        type="button"
        aria-label="返回 Cosmic 世界"
        @click="enterCosmicGate"
      >
        <span aria-hidden="true"></span>
        <small>WORLD GATE</small>
        <strong>返回 Cosmic</strong>
      </button>
      <IslandPanel
        v-if="
          store.mode === 'landed' && store.dockedId !== BABEL_TOWER_LANDMARK.id
        "
      />
      <LandmarkPanel
        v-if="
          store.mode === 'landed' && store.dockedId === BABEL_TOWER_LANDMARK.id
        "
      />
      <div v-if="empty" class="empty-world">海面正在等待第一座岛</div>
    </template>
  </div>
</template>
