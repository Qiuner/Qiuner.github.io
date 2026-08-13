// Archipelago UI 的浏览器动作接缝；Vue 只表达用户意图，不持有 Runtime Portal。
// World Module 在 Session 安装期间注入实现，销毁后立即撤销。
import type { KnownWorldId } from "../worlds.config";

interface ArchipelagoUiActions {
  openProject(href: string): void;
  requestPortal(targetWorldId: KnownWorldId): void;
}

let actions: ArchipelagoUiActions | null = null;

export function installArchipelagoUiActions(
  next: ArchipelagoUiActions,
): () => void {
  actions = next;
  return () => {
    if (actions === next) actions = null;
  };
}

export function openArchipelagoProject(href: string): void {
  actions?.openProject(href);
}

export function requestArchipelagoPortal(targetWorldId: KnownWorldId): void {
  actions?.requestPortal(targetWorldId);
}
