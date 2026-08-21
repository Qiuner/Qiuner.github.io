// 线稿桌面资产负责工作桌、显示器、键盘和鼠标几何。
// 它只返回显示器动画所需引用，不持有房间交互状态。
import * as THREE from "three";
import type { LineworkExhibitBinding } from "../../binding";
import {
  createLineworkDeskLeg,
  createLineworkDeskSurface,
  createLineworkKeyboard,
  createLineworkMonitor,
  createLineworkMonitorContent,
  createLineworkMouse,
} from "./elements/desk-elements";
import { type LineworkPropKit } from "./linework-prop-kit";

export interface LineworkDeskParts {
  readonly monitorContent: THREE.Group;
  readonly monitorScanLine: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
}

export function createLineworkDesk(
  kit: LineworkPropKit,
  group: THREE.Group,
  binding: LineworkExhibitBinding,
  ink: THREE.LineBasicMaterial,
): LineworkDeskParts {
  group.position.set(-2.6, 0, -2.6);
  createLineworkDeskSurface(kit, group, ink);
  for (const position of [
    [-1.3, 0.88, -0.45],
    [1.3, 0.88, -0.45],
    [-1.3, 0.88, 0.45],
    [1.3, 0.88, 0.45],
  ] as const) {
    createLineworkDeskLeg(kit, group, position, ink);
  }
  createLineworkMonitor(kit, group, ink);
  createLineworkKeyboard(kit, group, ink);
  createLineworkMouse(kit, group, ink);
  const { monitorContent, monitorScanLine } = createLineworkMonitorContent(kit);
  group.add(monitorContent);
  kit.addHitTarget(group, "monitor", [2.12, 1.42, 0.38], [-0.2, 2.63, -0.34], "control");
  kit.addHitTarget(group, binding.id, [3.4, 3.2, 1.8], [0, 1.6, 0]);
  return { monitorContent, monitorScanLine };
}
