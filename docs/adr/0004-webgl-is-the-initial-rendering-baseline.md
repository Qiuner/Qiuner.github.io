# ADR-0004: WebGL Is the Initial Rendering Baseline

[中文版](0004-webgl-is-the-initial-rendering-baseline.zh-CN.md)

- Status: Accepted
- Date: 2026-08-02

## Context

The Archipelago uses custom GLSL and a WebGL post-processing pipeline. Adopting
WebGPU and TSL immediately would combine renderer migration with lifecycle,
content, performance, and Portal work.

## Decision

Use a pinned Three.js version and `WebGLRenderer` for the first multi-World
Runtime. Treat WebGPU as a future World experiment, not as a requirement for the
architecture.

## Consequences

- Both existing Worlds can migrate incrementally.
- Portal work starts on a stable common renderer.
- WebGPU-only compute effects are postponed.
- The World interface avoids WebGL-specific types where a useful semantic type
  exists, preserving room for a later renderer decision.
