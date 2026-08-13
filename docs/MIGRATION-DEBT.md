# 迁移债清单

更新时间：2026-08-13

这份文档记录从旧版静态页面和 `island-sea` 迁移到多世界 Portfolio
架构后，仍然暂时保留的结构性问题。

迁移债不是普通 TODO。每一项都对应一个现有的 Adapter、World Session
或 Runtime 所有权问题。偿还时必须保持当前视觉效果、Portal Journey
和 GitHub Pages 静态部署可用。

## 当前状态

已经完成：

- 旧根目录 `assets/` 已删除，生产资源统一位于 `public/assets/`。
- 未使用的 GIF、海岛占位页、旧 loading 截图和空目录已删除。
- 旧训练营数据、旧后端代理和管理登录入口已移除。
- Portfolio Content Kernel 已与 Cosmic Binding、Archipelago Binding 分离；
  Jianghu World 也已通过独立 World Module 接入 Runtime。
- 原版海岛已经通过 Archipelago Binding 读取 Portfolio Project。
- Parent / Child Message Bridge 第一版已实现：ready、project-open、
  request-return、focus-island、pause 和 resume 已有正式消息入口。
- Cosmic World 已移除 `@ts-nocheck`，并在严格 TypeScript 下通过检查。
- Cosmic、Archipelago 与 Jianghu 已声明 World Manifest，并接入 Runtime
  分配的 Quality Budget 与 Activity Level。
- Runtime Contract Tests 第一批已建立，覆盖会话回滚、资源释放、
  Journey 失败与取消、质量选择和帧暂停。
- Archipelago 的视觉资源、岛屿建模、海面 Shader、小船和航行逻辑暂时保留。
- Archipelago HUD 已从深色仪表盘改为浅色航海图册方向；岛屿目录只展示
  已有作品岛，未来雾岛仍留在 3D 海域中但不进入目录。
- Archipelago 已加入巴别塔特殊地标、诺亚方舟解锁与持久化船型切换；
  特殊地标不混入 Portfolio Project 或作品岛档案。
- Archipelago 的漩涡入口已抽成可映射多个目标 World 的场景层，并为
  Cosmic 与 Jianghu 提供可见目的地标签。
- Runtime 已在目标 World Session 成功安装后同步 `?world=`；安装失败不会
  提前污染当前 URL。

当前最重要的所有权例外是：Archipelago 仍通过 Legacy Adapter 以 iframe
形式运行。

本次审计确认的未偿还债务：

| 优先级 | 债务 | 当前影响 |
| --- | --- | --- |
| `P0` | Archipelago Legacy iframe 与辅助 Renderer | 主场景、Loading 和船型预览可能同时拥有独立 renderer 与 RAF，阻碍 Runtime 单一所有权 |
| `P0` | Portal URL 与浏览器历史事务未完成 | 成功切换会同步当前 URL，但不会建立历史栈，前进、后退也不能恢复 World Session |
| `P1` | Quality Budget 缺少运行时闭环 | 当前只根据启动信号选档，不能按真实帧时间动态降级或恢复 |
| `P1` | 浏览器级 Runtime 验证不足 | 尚未覆盖 GPU 资源增长、context lost、真实 Journey 和视觉回归 |
| `P2` | Copied Source Ownership | 新能力继续落在 `vendor/island-sea`，正式 Archipelago 所有权尚未迁回 `src/worlds/archipelago` |

## 偿还顺序

顺序按照风险、Leverage 和 Locality 排列。不要跳过第一项直接重写海岛
Three.js；那会同时改变视觉、生命周期和所有权，难以判断回归来源。

## 1. Legacy iframe Adapter

状态：`P0 / 暂时保留`

涉及：

- `src/worlds/archipelago/world.ts`
- `vendor/island-sea/src/three/world.ts`
- `src/runtime/experience-runtime.ts`

当前问题：

Archipelago 通过 iframe 启动自己的 Vue 应用。这个应用拥有自己的
canvas、`WebGLRenderer`、浏览器 RAF、resize listener、keyboard listener
和 GPU 资源。船型选择面板还会为两个卡片预览各自创建低功耗 renderer 与
RAF；这些资源能随面板销毁，但仍扩大了同页并行渲染数量。

这违反 [ADR-0002](adr/0002-runtime-owns-rendering-and-lifecycle.zh-CN.md)：
Runtime 应该是 canvas、renderer、帧循环、输入和 World Session 的唯一所有者。

暂时保留原因：

- 它能完整保留原版海岛视觉效果。
- 直接拆 renderer 会同时改变海洋、后处理、相机和航行逻辑。
- 当前 iframe 是一个可回滚的 Legacy Adapter。

偿还目标：

```text
Legacy Adapter
  iframe + Vue + private renderer + private RAF
        ↓
Archipelago World Module
  shared renderer + Runtime FramePort + Runtime ResourceScope
```

完成标准：

- Archipelago 不再创建自己的 `WebGLRenderer`。
- Archipelago 不再调用自己的顶层 `requestAnimationFrame`。
- 所有 listener、timer、GPU resource 都登记到 World Resource Scope。
- 重复进入和离开 Archipelago 不产生持续的内存或 GPU 资源增长。

## 2. Parent / Child Message Bridge

状态：`P0 / 第一版已实现，待深化`

涉及：

- `src/worlds/archipelago/world.ts`
- `src/runtime/portal-director.ts`
- `vendor/island-sea/src/components/IslandPanel.vue`
- `vendor/island-sea/src/three/world/world-navigation.ts`

已完成：

- iframe 子应用会发送 `archipelago.ready`。
- 海岛打开作品时发送 `archipelago.project-open`，由宿主打开链接。
- 海岛可以发送 `archipelago.request-return`，由宿主触发 Portal Journey。
- 海岛会发送 `archipelago.focus-island`，宿主暂时记录为未来 URL 状态入口。
- 宿主会发送 `archipelago.pause` / `archipelago.resume`。
- 子应用单独打开时仍能用原来的方式打开项目链接。

剩余问题：

消息桥已经存在，但还没有把 `focus-island` 投射到 URL 状态或宿主层
Portfolio Overlay；pause/resume 也只是暂停模拟，没有停止子应用自己的 RAF。

偿还目标：

继续深化这个窄的消息 Interface：

- `archipelago.ready`
- `archipelago.request-return`
- `archipelago.project-open`
- `archipelago.focus-island`
- `archipelago.pause`
- `archipelago.resume`

消息必须带 World ID、Portfolio Entry ID 和导航 generation，避免取消后的
异步结果污染当前 World Session。

完成标准：

- 子应用不直接决定跨 World 导航。
- Runtime 统一处理返回、打开作品和 URL 状态。
- iframe 隐藏或离开时能暂停更新。
- Portal Journey 仍然满足原子提交和回滚规则。

## 3. Archipelago 辅助 Renderer

状态：`P1 / 待迁移`

涉及：

- `vendor/island-sea/index.html`
- `vendor/island-sea/src/loading-screen.ts`
- `vendor/island-sea/src/loading-scene.ts`
- `vendor/island-sea/src/three/ship/ship-card-preview.ts`

当前问题：

海岛加载页会短暂创建第二个 renderer 和第二个 RAF。巴别塔船型面板打开时，
两个船型卡片也各自创建 renderer 和 RAF。它们都能局部销毁，但与 Runtime
的单一渲染所有权冲突，也增加了低性能设备的启动成本和 GPU context 数量。

偿还目标：

- 第一阶段：保留 loading 画面，但改成静态 poster 或宿主 loader。
- 第二阶段：使用 Runtime 的 renderer 和 loading pipeline。
- 船型卡片优先改为预渲染图片、主场景快照或共享的单个预览 pipeline。
- 加载完成后只切换场景，不再创建第二个渲染循环。

完成标准：

- 页面启动期间最多存在一个浏览器 RAF。
- 页面启动期间最多存在一个 renderer。
- loading 资源由对应 Resource Scope 释放。

## 4. Cosmic World 的类型债

状态：`P1 / 已完成`

涉及：

- `src/worlds/cosmic/world.ts`

已完成：

- 已为材质参数、动画对象、浮动对象、路径和 Three.js `userData`
  建立局部类型。
- 已删除 `@ts-nocheck`。
- Cosmic World 已声明 `cosmicManifest`。
- Quality Budget 控制粒子、轨道节点、隧道密度和动画更新频率。
- Activity Level 控制 active、near、distant 状态下的更新工作量。
- Cosmic World 在严格 TypeScript 下通过检查。

完成标准：

- Cosmic World 在严格 TypeScript 下通过检查。
- 修改 Content Kernel 字段时，Cosmic Binding 能获得类型错误。
- 视觉实现不再直接承载 Portfolio 语义。

## 5. World Manifest、Quality Budget 和 Activity Level

状态：`P1 / 第一版已落地`

涉及：

- `src/runtime/contracts.ts`
- `src/runtime/experience-runtime.ts`
- `src/worlds/cosmic/`
- `src/worlds/archipelago/`
- `docs/ARCHITECTURE.zh-CN.md`

已完成：

- `WorldModule` 正式声明 `WorldManifest`。
- Cosmic、Archipelago 与 Jianghu 各自拥有 Manifest、资源分组和预算声明。
- Runtime 根据 reduced motion、save-data、设备内存、CPU 核心数和移动端
  信号选择初始 Quality Budget。
- Renderer 的 pixel ratio、Portal transition mode、World 预加载深度、
  Cosmic 特效密度和动画频率由同一份预算决定。
- Activity Level 通过 Runtime Lifecycle 传给 World。
- Archipelago 根据预算决定是否启用动态阴影，并根据 Activity Level
  暂停或恢复子应用。
- World Registry 已改为 Manifest + 延迟加载，不再在首屏导入所有 World。

仍待深化：

- 使用真实帧时间实现带滞回的动态降级与缓慢升级。
- 构建期生成带实际字节数和哈希文件名的 Asset Manifest。
- Portal 接近目标时按意图分阶段预加载，而不是只在 High 档空闲预加载代码。

完成标准：

- 新增第三个 World 不需要修改已有 World 的生命周期代码。
- 低端设备能跳过非关键资源。
- World 切换时只同时持有当前 World 与目标 World 的必要资源。

## 6. Runtime Contract Tests

状态：`P1 / 第一批已落地`

涉及：

- `src/runtime/`
- `src/worlds/cosmic/`
- `src/worlds/archipelago/`

已覆盖：

- World 安装失败后 Scope 原子回滚。
- World 必须发布且只能发布一个 Render View。
- Scope 销毁终止且幂等，延迟登记的资源会立即释放。
- 重复创建和销毁 World Session 不遗留注册资源。
- Journey 取消信号会传入目标 World 安装，阻止延迟结果复活。
- Portal 目标失败后来源 Portal 回到可用状态。
- Portal 销毁会取消未完成的异步 Journey。
- Static transition budget 会跳过 canvas snapshot。
- Frame Scheduler 停止后不再调度更新。
- Quality Budget 选择、Activity/Quality 重复通知和三个正式 World Manifest。

测试入口：

- `npm test`
- `tests/runtime/`
- `tests/contracts/`

仍待深化：

- 浏览器级 GPU resource 计数与多次真实 World Journey 压测。
- WebGL context lost / restore 契约。
- 桌面和移动端各质量档的视觉回归截图。

完成标准：

测试通过 World Module Interface，而不是深入每个 World 的内部实现。

## 7. Copied Source Ownership

状态：`P2 / 待明确`

涉及：

- `vendor/island-sea/`
- `package.json`
- `docs/ARCHITECTURE.zh-CN.md`

当前问题：

`vendor/island-sea` 是为了保留原版效果而复制进来的应用。现在它同时承担
两种角色：视觉原型的保存地，以及最终 Archipelago World 的临时实现。
如果没有同步规则，未来修改可能不知道应该改原始项目、vendor 副本还是
正式 World Module。

偿还目标：

- 在完成原版效果确认前，明确 `vendor/island-sea` 只读式保存策略。
- 迁移模块后，逐步将已迁移代码移出 vendor。
- 最终让 `src/worlds/archipelago/` 成为唯一正式实现。

完成标准：

- vendor 不再包含已经迁移完成的正式模块。
- 每次保留或替换原版实现都有明确提交说明。
- 删除 vendor 不会删除 Archipelago 的正式能力。

## 8. Archipelago Art Direction Ownership

状态：`P1 / 第一版已修正，待文档化`

涉及：

- `vendor/island-sea/src/components/Hud.vue`
- `vendor/island-sea/src/components/IslandList.vue`
- `vendor/island-sea/src/style.css`
- 未来的 `src/worlds/archipelago/` UI Binding

当前问题：

Archipelago 曾临时借用了 Cosmic World 的深色仪表盘视觉语法，导致 HUD
看起来像后台管理面板，而不是低多边形海岛世界的一部分。这类问题不是单个
样式 bug，而是 World Binding 的艺术方向所有权不清：同一份 Portfolio
Content 可以进入多个 World，但每个 World 必须拥有自己的 UI 语言。

已完成：

- 左上角进度和天色控制改为浅色纸张、细线和暖色墨迹方向。
- 岛屿目录改为“岛屿志 / 航海图册”方向。
- 目录只展示真实作品岛，不再列出 `未命名海域 01` 这类未来雾岛。
- 目录行去掉重复 builder 列，避免后台表格感和文字挤压。
- 已新增 `docs/ARCHIPELAGO-ART-DIRECTION.zh-CN.md`，记录移动端航行控件、
  AI 图片资产透明化实验和罗盘方案回退经验。

剩余问题：

- HUD 仍在 `vendor/island-sea` 内完成，后续迁移到正式 World Module 时
  可能再次丢失视觉意图。
- 需要为移动端、不同天色、已登陆岛屿状态补一组视觉回归截图。

偿还目标：

- 继续维护 `docs/ARCHIPELAGO-ART-DIRECTION.zh-CN.md`，确保 Archipelago
  的 UI 来自航海图、岛屿志、手绘边注、低多边形海岸线，而不是
  Cosmic 的深色仪表盘。
- 在正式 Archipelago UI Binding 迁移时，把这些规则作为验收标准。
- 建立至少桌面和移动端两张截图基线，避免后续 AI 或人工改动把画风带偏。

完成标准：

- Archipelago UI 修改有稳定文档可查。
- 作品内容变动不会把未来雾岛暴露成目录噪声。
- 新增 HUD 控件时先选择符合海岛世界的图册、手记、罗盘、海图语言。
- Cosmic 与 Archipelago 不共享表层视觉组件，只共享 Content Kernel
  和 Runtime Interface。

## 9. Portal URL 与浏览器历史事务

状态：`P0 / 第一阶段已实现，待补历史事务`

涉及：

- `src/entry.ts`
- `src/runtime/experience-runtime.ts`
- `src/runtime/portal-director.ts`
- `src/worlds/worlds.config.ts`

当前问题：

入口会在启动时读取 `?world=`，Runtime 也会在目标 World Session 成功安装后
使用 `replaceState` 同步当前 `?world=`。安装失败时会回滚宿主的
`data-world`，不会提前写入目标 URL。

当前仍没有 `pushState` 历史栈或 `popstate` 监听，因此浏览器前进、后退不能
恢复 World Session；直接切换使用 `replaceState` 也意味着用户无法逐步返回
之前访问的 World。Archipelago 的 `focus-island` 消息仍未投射为 URL 状态。

偿还目标：

- 只在 Portal Journey 成功提交后写入 `?world=`，准备和回滚阶段不得污染历史。
- 浏览器前进或后退必须走同一套可取消、可回滚的 Portal Journey。
- URL 中未知或失效的 World ID 回退到 Cosmic，不破坏静态 Portfolio shell。
- 为可分享的 World 内焦点定义稳定参数，例如 `focus=<portfolio-entry-id>`。

完成标准：

- Portal 成功、失败、取消和历史导航都有契约测试。
- 当前 URL、活跃 World Session、输入焦点和 Portal 状态在提交点原子一致。
- 直接打开、刷新、复制链接和前进后退都能恢复同一语义位置。

## 10. 架构文档同步

状态：`P2 / 已完成本轮同步`

涉及：

- `docs/ARCHITECTURE.zh-CN.md`
- `docs/MIGRATION-DEBT.md`
- `CONTEXT.zh-CN.md`

本轮已完成：

- 架构现状已列出 Cosmic、Archipelago 和 Jianghu 的实现形态。
- 仓库形态已改为当前真实目录，不再展示尚未落地的规划目录。
- Portal URL、历史导航和 Archipelago renderer 所有权已区分当前能力与目标。
- 后续新增、删除或重命名 World 时仍需同步检查世界命名索引、架构图和迁移债。

完成标准：

- 架构现状明确列出 Cosmic、Archipelago 和 Jianghu 的实现形态。
- 已实现能力与未来目标分开表述，不把规划中的端口写成当前事实。
- 新增、删除或重命名 World 时，同步检查世界命名索引、架构图和迁移债。

## 不要提前清理的内容

以下内容目前不是垃圾：

- `src/worlds/archipelago/world.ts` 的 iframe：它是当前可回滚的 Legacy Adapter。
- `vendor/island-sea/src/three/`：其中包含当前海岛的真实视觉实现。
- `vendor/island-sea/src/loading-scene.ts`：在 loading renderer 迁移前仍负责原版首帧。
- `public/assets/`：它是 Astro 的正式生产资源目录。
- `public/.nojekyll`：GitHub Pages 需要它保持静态部署行为。

## 下一步

优先继续第 1、第 3 和第 9 项：逐步移除 Archipelago Legacy iframe
Adapter，把 loading 与船型预览 renderer 收进 Runtime 所有的渲染流程，并
补齐 Portal URL/history 的原子提交与回滚。

第 4 项已经完成；第 5 和第 6 项已有可运行、可测试的第一版，可以为后续
renderer 与 RAF 所有权迁移提供回归保护。第 10 项已完成本轮同步，后续更新
仍不得把尚未实现的 Runtime 能力描述成当前事实。
