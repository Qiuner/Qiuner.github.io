# Portfolio 跨世界覆盖实施方案

状态：已实施

日期：2026-08-27

完成日期：2026-08-27

## 1. 背景

[ADR-0001](adr/0001-content-is-independent-of-worlds.zh-CN.md) 已确定：
Portfolio 语义只在 Content Kernel 中维护一次，各 World 通过稳定 ID 和
World Binding 生成各自的视觉诠释。

当前实现只完成了“内容不重复”这一半：

- Cosmic Binding 已映射开源、协作、骑行和项目集合，但骑行目前只是集合媒体，
  不是可独立投影的 Experience Entry；
- Archipelago Binding 只枚举三个开源项目；
- Jianghu 没有正式 Binding，人物与对话独立硬编码；
- Linework 与 Qiuner’s Room 映射了三个项目和部分骑行媒体；
- Content Kernel 只校验 ID 与内部关系，不校验新增内容是否被各 World 响应。

结果是：新增 Portfolio 内容后，只有被手工修改的 World 会变化。Content Kernel
统一了事实来源，却没有形成跨世界覆盖的不变量。

## 2. 目标

1. 每个需要公开呈现的 Portfolio Entry，必须被五个 World 分别覆盖，
   或由某个 World 给出明确的省略原因。
2. Project 与 Experience 都是一等 Portfolio Entry；Collection 只负责分组和导航。
3. 新增 Entry 后，各 World Adapter 必须通过默认投影策略自动生成本世界角色，
   特殊条目才需要显式视觉覆盖。
4. 坐标、材质、角色、岛屿主题、镜头和对话方式仍由所属 World 拥有。
5. 覆盖缺口、重复映射、失效 ID 和无理由省略必须在测试或构建阶段失败。
6. Runtime、World Session、Portal Journey 和 Resource Scope 不因本方案改变。

## 3. 非目标

- 不让 Content Kernel 保存岛屿主题、人物身份或 Three.js 坐标。
- 不为每个条目手写一套重复场景代码；Adapter 提供可用的默认投影，并允许少量
  世界特有覆盖承担精细设计。
- 不要求一张骑行照片在每个 World 中单独出现。
- 不一次性重写五个 World 的渲染实现。
- 不引入 CMS、数据库或运行时网络请求。
- 不把覆盖校验放进 Runtime；它属于构建期内容关系。

## 4. 核心规则

### 4.1 覆盖对象

Portfolio Entry 是强制覆盖对象，当前包括 `project` 与 `experience`：

- `present`：World Adapter 使用默认策略或显式覆盖生成本世界角色；
- `omit`：World 有意不呈现该条目，必须填写稳定、可审查的原因。

Portfolio Collection 只负责把 Entry 分组为开源、协作、生活和在建项目等导航章节，
不再代替真实经历。现有 `life` 集合中的骑行内容要迁移为
`ride-to-shaoshan` Experience Entry，七张照片继续作为该条目的媒体。

媒体不单独进入覆盖矩阵。World Binding 可以选择全部、部分或不使用媒体；所选媒体
ID 仍需进行引用完整性校验。

### 4.2 验收不变量

对每个 Portfolio Entry 和每个正式 World：

```text
恰好一个 present
或恰好一个带原因的 omit
```

下面情况必须失败：

- Entry 在某个 World 中既不能由默认策略投影，也没有显式记录；
- 同一 Entry 在同一 World 中重复投影；
- Binding 引用不存在的 Collection、Entry 或 Media；
- Collection 的 `entryIds` 引用不存在的 Entry；
- `omit` 原因是空字符串；
- World 配置存在，但没有纳入覆盖校验。

## 5. 目标结构

```mermaid
flowchart TD
  Kernel[Content Kernel]
  Coverage[World Binding Coverage Module]
  Cosmic[Cosmic Binding Adapter]
  Sea[Archipelago Binding Adapter]
  Jianghu[Jianghu Binding Adapter]
  Linework[Linework Binding Adapter]
  Studio[Qiuner's Room Binding Adapter]
  Tests[Build-time contract tests]

  Kernel --> Coverage
  Cosmic --> Coverage
  Sea --> Coverage
  Jianghu --> Coverage
  Linework --> Coverage
  Studio --> Coverage
  Coverage --> Tests

  Kernel --> Cosmic
  Kernel --> Sea
  Kernel --> Jianghu
  Kernel --> Linework
  Kernel --> Studio
```

`World Binding Coverage Module` 是纯数据模块，不创建 DOM、Three.js 对象或资源。
它的作用是把五个 Binding 的覆盖声明与 Content Kernel 对齐，并返回可测试的错误。

建议目录：

```text
src/
  content/
    portfolio.ts
    types.ts
  worlds/
    binding-coverage.ts
    cosmic/binding.ts
    archipelago/binding.ts
    jianghu/binding.ts
    linework/binding.ts
    studio/binding.ts
tests/
  contracts/
    world-binding-coverage.test.ts
```

该模块放在 `src/worlds/`，因为“有哪些 World、各 World 如何响应内容”不是
Content Kernel 的知识。

## 6. 数据设计

覆盖声明使用判别联合，避免 `mode` 与字段组合出无效状态：

```ts
type WorldEntryCoverage =
  | {
      readonly entryId: PortfolioEntryId;
      readonly mode: "present";
      readonly role: string;
    }
  | {
      readonly entryId: PortfolioEntryId;
      readonly mode: "omit";
      readonly reason: string;
    };

interface WorldBindingCoverage {
  readonly worldId: WorldId;
  readonly entries: readonly WorldEntryCoverage[];
}
```

`role` 只表示 World 内部可识别的视觉职责，例如 `station-cluster`、
`island-chain`、`storyteller` 或 `room-exhibit`。具体坐标、材质和构造参数继续留在
对应 Binding 的实现中。

Content Kernel 增加 Experience Entry，但不加入世界字段：

```ts
interface PortfolioExperience {
  readonly id: string;
  readonly kind: "experience";
  readonly title: string;
  readonly summary: string;
  readonly description: string;
  readonly media: readonly PortfolioMedia[];
  readonly tags: readonly string[];
}

type PortfolioEntry = PortfolioProject | PortfolioExperience;
type PortfolioEntryId = PortfolioEntry["id"];
```

每个 Adapter 为 `project` 和 `experience` 定义默认投影策略。Binding 只保存例外覆盖；
因此新增 Experience 后，不需要先手工补五份 ID 清单，也能让五个 World 发生变化。

每个 World 的覆盖声明必须从现有 Binding 数据导出，不能再维护一份平行 ID 清单。
例如 Archipelago 的集合映射既生成岛屿来源，也生成覆盖声明；删除该映射后，覆盖
测试应立即失败。

## 7. 各 World 的预期投影

| Portfolio Entry | Cosmic | Archipelago | Jianghu | Linework | Qiuner’s Room |
| --- | --- | --- | --- | --- | --- |
| Project | 项目站 | 项目岛 | 项目讲述者 | 项目陈设 | 工作物件或屏幕 |
| Experience | 经历站或航线 | 经历岛 | 经历讲述者 | 记忆陈设 | 真实物件与照片 |
| `ride-to-shaoshan` | 骑行航线 | “韶山远行岛” | 骑行讲述者 | 骑行照片墙 | 自行车与照片墙 |

表中的角色是实施起点，不是最终美术命名。只要覆盖粒度不变，每个 World 可以继续
调整自己的角色、模型和叙事方式。

## 8. Adapter 改造

### 8.1 Cosmic

- 保留现有章节与项目 Binding。
- 从 Binding 导出 Collection 覆盖，不再由测试猜测 `world.ts` 中有哪些站点。
- 把骑行媒体选择从 `world.ts` 的固定数组逐步收回 Binding 实现。
- Manifest 的骑行资源由已选媒体生成，避免新增照片后遗漏预加载声明。

### 8.2 Archipelago

- 将当前三个 Project 的平铺映射改为 Entry 投影。
- 每个 Project 默认生成一座项目岛，每个 Experience 默认生成一座经历岛。
- 主题使用稳定 ID 推导默认值，并允许 Binding 提供少量显式覆盖；新增项目不需要先
  手工选主题才能出现。
- `ride-to-shaoshan` 生成一座“韶山远行岛”。靠岸后在岛内查看路线、照片和故事，
  不把同一次骑行拆成多个海上停靠点。
- 未来新增另一条独立经历时，自动增加另一座经历岛。

### 8.3 Jianghu

- 新建 `src/worlds/jianghu/binding.ts`。
- 默认只保留一名常驻引路人，同时承担世界说明与 Portal 引导。
- 每个 Portfolio Entry 动态生成一名讲述者；没有对应经历或项目时，不提前摆放人物。
- 人物配置只保留 sprite 选择、自动排布、颜色和动作等 World 呈现数据。
- 人物的姓名、主题、摘要和对话事实通过 Portfolio Entry ID 解析。
- 现有泛化人物逐步删除；只有具备独立 Portfolio Entry 的人物才转为内容讲述者。

### 8.4 Linework

- 保留现有三个 Project 展品和骑行照片墙。
- 为 `internship` 与 `projects` 增加集合级陈设，或明确记录 `omit`。
- 展品详情继续通过 Portfolio ID 读取，场景 prop 不直接读取 Content Kernel。

### 8.5 Qiuner’s Room

- 保留工作台、路线图、贡献框、自行车和照片墙。
- 将自行车与照片墙共同声明为 `life` 的一个集合级投影，避免覆盖重复计数。
- 为 `internship` 与 `projects` 增加集合级物件，或明确记录 `omit`。

## 9. 实施阶段

### S1：覆盖模型与只读审计

- 新增 Experience Entry 类型，将现有骑行内容迁移为 `ride-to-shaoshan`。
- 新增 `binding-coverage.ts` 的类型、纯校验函数和错误格式。
- 为五个 World 导出当前覆盖声明。
- 新增合同测试，先打印并固定当前缺口，不改变场景行为。

验收：能够精确列出“哪个 Entry 在哪个 World 缺失”，且不产生运行时代码。

### S2：群岛条目投影

- 把 Archipelago 改为 Entry 驱动的默认岛屿投影。
- 添加“韶山远行岛”，承载整条骑行经历。
- 添加“临时加入 Project 或 Experience 后自动多一座岛”的测试。

验收：新增开源 Project 只修改 Content Kernel，群岛自动出现新岛；已有岛坐标保持稳定。

### S3：江湖 Portfolio Binding

- 新建 Jianghu Binding，将默认人物收缩为一名常驻引路人。
- Project 与 Experience 通过默认策略各生成一名内容讲述者。
- 增加“新增 Entry 后讲述者数量增加一名”的测试。

验收：新增或修改 Collection 文案后，江湖角色读取到同一份事实；人物坐标与 sprite
仍由 Jianghu 拥有。

### S4：其余 World 收口

- Cosmic、Linework、Qiuner’s Room 导出完整覆盖。
- 收回 Cosmic 场景中的媒体选择泄漏。
- 统一从投影结果生成需要预加载的 Portfolio 媒体资源。

验收：五个 World 的覆盖声明全部来自各自实际 Binding，没有平行清单。

### S5：严格门禁

- 删除 S1 的临时缺口基线。
- 合同测试对所有缺失、重复和无理由省略直接失败。
- 在 `npm run check` 与 `npm test` 中保持纯静态、确定性验证。

验收：添加新 Collection 后，若未处理五个 World，测试必然失败并列出缺失 World。

## 10. 测试策略

### 纯数据测试

- 所有 Portfolio Entry 在五个 World 中可被默认策略投影或明确 `omit`；
- `present` 与 `omit` 状态互斥；
- Collection 的 `entryIds` 只引用有效 Entry；
- 所有 Project、Experience、Media 和 Collection 引用存在；
- 所有 `omit` 都有非空原因；
- `WORLD_NAMING` 中每个正式 World 都存在覆盖 Adapter。

### World 合同测试

- Archipelago：新增 Entry 会新增岛源，旧岛位置不变；
- Jianghu：新增 Entry 会新增讲述者，销毁 World Session 后 DOM 清理；
- Cosmic：Collection 导航与投影数量一致；
- Linework / Qiuner’s Room：展品 ID、Portfolio ID 和场景命中目标一致。

### 浏览器验收

分别进入五个 URL，检查同一经历是否采用各自语言呈现：

- `?world=cosmic`
- `?world=archipelago`
- `?world=jianghu`
- `?world=linework`
- `?world=studio`

浏览器验收只确认构图、可达性和交互，不代替覆盖合同测试。

## 11. 性能与资源约束

- 覆盖校验只在模块初始化和测试期间处理小型只读数组，不进入帧循环。
- Entry Adapter 只生成当前 World 需要的投影描述，不提前创建其他 World 的对象。
- 目标 World 的媒体仍受 Asset Manifest、Quality Budget 和 Resource Scope 管理。
- 覆盖完整不等于同时加载完整；Runtime 同时只允许当前 World 与一个 Portal 目标持有
  昂贵资源。

## 12. 风险与控制

| 风险 | 控制 |
| --- | --- |
| 覆盖矩阵变成第二份内容数据库 | 只保存 ID、mode、role 和省略原因，不保存语义文案 |
| 自动岛屿或人物导致美术质量下降 | 稳定默认造型 + 少量 World 内覆盖，不阻塞内容出现 |
| 每张媒体都要求五份实现 | 只强制 Entry 覆盖，媒体由条目投影选择 |
| 一次改五个 World 难以回归 | 按 S1-S5 分阶段，每阶段独立测试和提交 |
| `omit` 被滥用成永久忽略 | 原因必须可审查；正式 Entry 优先使用 `present` |
| Binding 与场景再次分叉 | 覆盖声明从实际 Binding 导出，不维护平行 ID 清单 |

## 13. 完成定义

本方案完成必须同时满足：

1. 五个 World 都接入覆盖合同；
2. 群岛能为新增 Project 或 Experience 自动增加岛屿；
3. 江湖默认只有一名引路人，并为每个 Portfolio Entry 动态增加讲述者；
4. 骑行经历在五个 World 中均有可找到的本世界化投影；
5. 新增 Entry 后，五个 World 都会产生默认投影，无法投影时测试失败；
6. Content Kernel 中没有新增任何世界坐标或视觉角色；
7. Runtime、Portal Journey 和资源生命周期合同全部保持通过。

## 14. 已确认的产品决定

1. `ride-to-shaoshan` 在 Archipelago 中是一座“韶山远行岛”；照片和路线属于岛内
   内容，不拆成多个海上停靠点。
2. Jianghu 默认只有一名常驻引路人；新增 Portfolio Entry 时才动态增加一名对应
   讲述者，不预先保留大量泛化人物。

## 15. 实施结果

S1-S5 已全部实施：

- Content Kernel 已加入 `PortfolioExperience` 与统一的 `PortfolioEntry` 查询，骑行迁移为
  `ride-to-shaoshan` Experience Entry；首页和五个 World 不再各自维护骑行事实。
- Archipelago 已按 Entry 自动生成项目岛和经历岛，`ride-to-shaoshan` 投影为
  “韶山远行岛”。
- Jianghu 已收缩为一名常驻引路人，并为每个 Portfolio Entry 自动生成一名讲述者。
- Cosmic、Linework 与 Qiuner’s Room 已从各自 Binding 读取同一 Entry，并由实际投影
  派生骑行媒体资源。
- `World Binding Coverage Module` 已从五个 World 的实际 Binding 收集覆盖结果；合同测试
  会拒绝未知 Entry、重复覆盖、无理由省略和缺失 World。
- Linework 与 Qiuner’s Room 暂未投影三个 DSH 协作项目，当前通过带原因的 `omit`
  明确记录，不作为隐式遗漏处理。

实施验收：`npm run check` 通过（0 errors、0 warnings）；`npm test -- --run` 通过
（24 个测试文件、78 项测试）；五个 World 已完成浏览器验收，骑行经历分别以航线、
经历岛、讲述者和照片墙形式可找到。构建结果见本次交付记录。
