// Studio 书架资产负责墙面搁板、支架和一排书本。
// 它是静态陈设，不参与展品选择。
import type * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export function createStudioShelf(
  kit: StudioPropKit,
  deskWoodTexture: THREE.Texture,
): void {
  const wood = kit.material({ color: 0x9d6c43, map: deskWoodTexture, roughness: 0.56 });
  const bracket = kit.material({ color: 0x2d3134, roughness: 0.28, metalness: 0.7 });
  const colors = [0x31587a, 0xd4a24c, 0x8d4a52, 0xe5e0cd, 0x445046];
  kit.roundedBox(kit.scene, [2.45, 0.17, 0.52], [0.45, 4.92, -4.55], wood, 0.055);
  for (const x of [-0.35, 1.25]) {
    kit.tubeBetween(kit.scene, [x, 4.84, -4.52], [x, 4.48, -4.7], 0.035, bracket);
    kit.tubeBetween(kit.scene, [x, 4.84, -4.52], [x, 4.48, -4.52], 0.035, bracket);
  }
  colors.forEach((color, index) => {
    kit.roundedBox(
      kit.scene,
      [0.18 + (index % 2) * 0.05, 0.74 + (index % 3) * 0.12, 0.34],
      [-0.18 + index * 0.32, 5.35, -4.5],
      kit.material({ color, roughness: 0.82 }),
      0.025,
      [0, 0, (index - 2) * 0.025],
    );
  });
}
