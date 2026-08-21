// 线稿沙发元素定义座面、靠背、扶手、坐垫、靠垫和靠枕。
// 每个函数返回自己的 Object3D，便于资产墙按元素追踪。
import * as THREE from "three";
import { PAPER, type LineworkPropKit } from "../linework-prop-kit";

export function createLineworkSofaSeat(kit: LineworkPropKit, parent: THREE.Object3D): THREE.Group {
  return kit.box(parent, [3.0, 0.7, 1.3], [0, 0.68, 0], { color: PAPER });
}

export function createLineworkSofaBack(kit: LineworkPropKit, parent: THREE.Object3D): THREE.Group {
  return kit.box(parent, [2.65, 1.15, 0.35], [0, 1.45, -0.48], { color: PAPER });
}

export function createLineworkSofaArm(
  kit: LineworkPropKit,
  parent: THREE.Object3D,
  x: number,
): THREE.Group {
  return kit.box(parent, [0.34, 1.0, 1.4], [x, 1.02, 0], { color: PAPER });
}

export function createLineworkSofaCushion(
  kit: LineworkPropKit,
  parent: THREE.Object3D,
  x: number,
): THREE.Group {
  return kit.box(parent, [1.24, 0.16, 1.02], [x, 1.08, 0.12], { color: PAPER });
}

export function createLineworkSofaBackCushion(
  kit: LineworkPropKit,
  parent: THREE.Object3D,
  x: number,
): THREE.Group {
  return kit.box(parent, [1.18, 0.78, 0.18], [x, 1.5, -0.26], {
    color: PAPER,
    rotation: [0, 0, x < 0 ? -0.025 : 0.025],
  });
}

export function createLineworkSofaPillow(kit: LineworkPropKit, parent: THREE.Object3D): THREE.Group {
  return kit.box(parent, [0.54, 0.5, 0.2], [0.84, 1.51, -0.08], {
    color: PAPER,
    rotation: [0, 0, -0.12],
  });
}
