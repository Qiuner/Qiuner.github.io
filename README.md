# Qiuner.github.io

[中文版](README.zh-CN.md)

Qiuner's personal portfolio, published with GitHub Pages.

Live site: https://qiuner.github.io/

## Local preview

```powershell
npm install
npm run dev
```

Then visit the local URL printed by Astro, usually `http://localhost:4321`.

## Content

- `src/content/portfolio.ts`: shared portfolio content kernel
- `src/worlds/*/binding.ts`: World-specific presentation of shared content
- `src/pages/index.astro`: static page shell
- `src/runtime/`: renderer, frame scheduling and world lifecycle
- `src/worlds/`: visual world adapters
- `public/assets/`: locally hosted profile and project media
- `CONTEXT.md`: shared domain language for the multi-world portfolio
- `docs/ARCHITECTURE.md`: implemented architecture and migration plan
- `docs/MIGRATION-DEBT.md`: remaining migration debt and repayment order
- `docs/adr/`: accepted architectural decisions, including atomic Portal Journeys

All production assets and the Three.js runtime are stored in this repository.
GitHub Actions builds and deploys the Astro site to GitHub Pages.

For a production build and local preview:

```powershell
npm run build
npm run preview
```
