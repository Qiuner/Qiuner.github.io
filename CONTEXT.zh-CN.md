# 领域上下文

[English](CONTEXT.md)

本仓库正在从一个 3D 个人作品集页面，演化为一个多世界个人作品集。同一份个人经历可以被多个视觉世界诠释，而不重复或扭曲底层内容。

## 领域语言

### Portfolio（个人资料集）

网站呈现的完整个人记录：身份信息、项目、奖项、能力、时间线条目、链接与媒体。

### Portfolio Entry（个人资料条目）

个人资料集中的稳定语义条目。项目、奖项、时间线条目或能力都属于个人资料条目。每个条目都有永久 ID，不依赖页面顺序或视觉呈现。

### Content Kernel（内容内核）

个人资料集的唯一事实来源。它包含文本、关系、链接与媒体引用；绝不包含 Three.js 坐标、相机位置、岛屿主题、房间编号，或其他世界特有的呈现信息。

### World（世界）

个人资料集的一种可独立加载的视觉和交互诠释。当前的太空体验是 Cosmic World；可航行的海洋体验将成为 Archipelago World。

### World Binding（世界映射）

个人资料条目 ID 到某个世界内角色的映射。一个项目在 Archipelago World 中可以是一座岛，在 Cosmic World 中可以是一座空间站。坐标、材质、相机路径与交互角色都放在这里。

### World Module（世界模块）

一个世界的可加载定义。它声明 World Manifest，并将自己的行为一次性安装到由 Runtime 拥有的 World Scope 中。

### World Session（世界会话）

由 Runtime 根据一次 World Module 安装生成的、已经挂载的一段世界生命期。它包含该世界的场景对象、已注册帧任务、渲染管线、可选 UI 与 Resource Scope。被销毁的会话不可复用。

### Runtime（运行时）

所有活跃 World Session 的唯一协调者。它拥有 canvas、renderer、帧调度、输入路由、转场编排、质量策略与资源所有权。

### Portal（门）

世界中的可交互地标，提供前往另一个世界的路线。Portal 只描述意图与表现，不能自行加载目标世界或改变 Runtime 所有权。

### Portal Journey（穿门旅程）

从一个世界到另一个世界的事务性转场。它准备目标世界，用恰当的视觉处理覆盖所有权交换，只在目标世界能够渲染后提交；若准备失败则回滚。

### Activity Level（活动级别）

一个区域或世界允许执行的工作量：

- `active`：可见、可交互，并按需逐帧更新。
- `near`：已准备并渲染，但以更低频率更新。
- `distant`：简化呈现，大部分逻辑停止。
- `dormant`：只保留语义数据，不存在活跃的 Three.js 对象。

### Quality Budget（质量预算）

Runtime 授予 World Session 的渲染和模拟预算。它控制像素比、阴影、后处理、特效密度、更新频率、转场模式和预加载深度。

### Asset Manifest（资源清单）

构建期生成的、某个世界所需代码和媒体资源的库存。资源按关键性和质量档位分组，并带有体积与所有权元数据。

### Resource Scope（资源作用域）

为某个 Runtime 关注点、World Session 或 Portal Journey 创建的 CPU/GPU 资源所有权记录。销毁作用域会释放其中仍归它所有的一切资源。

## 架构不变量

1. 个人资料的语义只在 Content Kernel 中编写一次。
2. 世界通过稳定 ID 引用 Portfolio Entry，绝不依赖数组下标。
3. Runtime 是 renderer 和浏览器帧循环的唯一所有者。
4. World Session 必须可以被完整销毁。
5. Portal Journey 必须要么完整提交，要么回到来源世界。
6. 世界接收 Quality Budget，不自行推断设备性能。
7. 同一时间，只有当前世界与一个可能的 Portal 目标可以持有昂贵的活跃资源。
8. WebGL 或 JavaScript 失败时，静态个人资料内容仍然必须可读。
9. 代码变更必须在必要处补充注释：当意图、所有权、生命周期、性能取舍或
   非直观不变量无法从代码本身清晰得出时，应解释“为什么”，而不是重复代码
   已经表达的“做什么”。
10. 未来提交遵循 Conventional Commits，根据变更性质选择 `feat`、`fix`、
    `docs`、`refactor`、`test`、`chore` 等准确类型，并可使用
    `type(scope):` 格式标明范围。提交标题和重要变更说明同时提供中文与英文
    版本；中文先写清用户可见变化，英文随后描述同一组变更。
