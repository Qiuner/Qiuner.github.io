// 线稿沙发资产负责沙发主体、扶手、靠垫和靠枕几何。
// 它是静态陈设，不参与 Linework 的展品选择状态。
import * as THREE from "three";
import {
  createLineworkSofaArm,
  createLineworkSofaBack,
  createLineworkSofaBackCushion,
  createLineworkSofaCushion,
  createLineworkSofaPillow,
  createLineworkSofaSeat,
} from "./elements/sofa-elements";
import { type LineworkPropKit } from "./linework-prop-kit";

export function createLineworkSofa(kit: LineworkPropKit): THREE.Group {
  const group = new THREE.Group();
  group.position.set(1.65, 0, -2.55);
  kit.scene.add(group);
  createLineworkSofaSeat(kit, group);
  createLineworkSofaBack(kit, group);
  createLineworkSofaArm(kit, group, -1.42);
  createLineworkSofaArm(kit, group, 1.42);
  for (const position of [
    [-1.18, 0.2, -0.42],
    [1.18, 0.2, -0.42],
    [-1.18, 0.2, 0.42],
    [1.18, 0.2, 0.42],
  ] as const) {
    kit.box(group, [0.16, 0.55, 0.16], position);
  }
  for (const x of [-0.67, 0.67]) {
    createLineworkSofaCushion(kit, group, x);
    createLineworkSofaBackCushion(kit, group, x);
  }
  createLineworkSofaPillow(kit, group);
  return group;
}
