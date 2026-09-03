// Studio 照片墙资产负责左墙三张骑行照片的相框布局。
// 图片资源查找由调用方传入，避免 prop 层读取 Content Kernel。
import * as THREE from "three";
import type { StudioExperienceBinding } from "../../binding";
import type { StudioPropKit } from "./studio-prop-kit";

interface StudioPhotoWallMedia {
  readonly id: string;
  readonly src: string;
}

export function createStudioPhotoWall(
  kit: StudioPropKit,
  binding: StudioExperienceBinding,
  media: readonly StudioPhotoWallMedia[],
): THREE.Group {
  const mediaById = new Map(media.map((item) => [item.id, item]));
  const group = new THREE.Group();
  group.position.set(-5.84, 3.12, -0.2);
  const slots: readonly [number, number, number][] = [
    [0, 0.83, -1.9],
    [0, 0, 0],
    [0, -0.78, 1.9],
  ];
  binding.mediaIds.forEach((id, index) => {
    const item = mediaById.get(id);
    if (!item) return;
    kit.imagePanel(group, item.src, [1.42, 0.92], slots[index], [0, Math.PI / 2, 0]);
  });
  kit.scene.add(group);
  kit.registerExhibit(binding, group);
  kit.addHitTarget("photo-wall", [0.38, 3.25, 5.2], [-5.67, 3.12, -0.2]);
  return group;
}
