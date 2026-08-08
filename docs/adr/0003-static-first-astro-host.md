# ADR-0003: Use a Static-First Astro Host

[中文版](0003-static-first-astro-host.zh-CN.md)

- Status: Accepted
- Date: 2026-08-02

## Context

The Portfolio must remain readable, searchable, linkable, and deployable on
GitHub Pages even when JavaScript, WebGL, or a World fails. The interactive
experience should not force all personal content into one client-rendered
application.

## Decision

Use Astro static output as the document host, Vite for the build, and TypeScript
for the Content Kernel and Runtime. Interactive Worlds load on demand. Vue is
the current presentation-layer technology for the Archipelago World UI adapter.
Other Worlds may use different local UI runtimes, such as React, when that
runtime belongs only to the World adapter and does not own site navigation,
content, rendering, the browser frame loop, or cross-World state.

## Consequences

- GitHub Pages continues to receive ordinary static files.
- Portfolio content is present before the 3D Runtime starts.
- JavaScript is paid only by interactive areas.
- The repository gains a build step and GitHub Actions deployment.
