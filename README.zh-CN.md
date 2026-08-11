# Qiuner.github.io

[English](README.md)

Qiuner 的个人作品集，发布于 GitHub Pages。

线上站点：https://qiuner.github.io/

## 本地预览

```powershell
npm install
npm run dev
```

然后访问 Astro 输出的本地地址，通常是 `http://localhost:4321`。

## 内容

- `src/content/portfolio.ts`：共享的个人资料内容内核
- `src/worlds/*/binding.ts`：各个世界对共享内容的表现映射
- `src/pages/index.astro`：静态页面宿主
- `src/runtime/`：渲染器、帧调度与世界生命周期
- `src/worlds/`：视觉世界适配器
- `public/assets/`：本地托管的个人资料和项目媒体
- `CONTEXT.zh-CN.md`：多世界个人作品集的共享领域语言；`CONTEXT.md` 仅保留英文入口
- `docs/ARCHITECTURE.zh-CN.md`：已实现架构与迁移计划；`docs/ARCHITECTURE.md` 仅保留英文入口
- `docs/MIGRATION-DEBT.md`：剩余迁移债与偿还顺序
- `docs/adr/`：已接受的架构决策，包含 Portal Journey 的原子事务规则

所有生产资源与 Three.js 运行时都存放在此仓库中。GitHub Actions 会构建并
将 Astro 网站部署到 GitHub Pages。

构建并预览生产版本：

```powershell
npm run build
npm run preview
```
