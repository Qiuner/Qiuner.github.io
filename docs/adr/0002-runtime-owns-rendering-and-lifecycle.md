# ADR-0002: Runtime Owns Rendering and Lifecycle

[中文版](0002-runtime-owns-rendering-and-lifecycle.zh-CN.md)

- Status: Accepted
- Date: 2026-08-02

## Context

The current Cosmic experience and Archipelago implementation both create a
renderer, browser frame loop, event listeners, and long-lived GPU resources.
Loading them together would produce conflicting ownership and unreliable
cleanup.

## Decision

The Runtime exclusively owns the canvas, renderer, browser frame loop, input
routing, World activation, and top-level Resource Scopes. Each World Module
installs its behavior into a Runtime-owned World Scope and runs only when
invoked by the Runtime.

## Consequences

- Cross-World transitions have one place to coordinate ownership.
- Frame order, pause behavior, and quality sampling gain locality.
- Existing Worlds must be adapted rather than embedded unchanged.
- World-specific render pipelines may use the shared renderer but may not resize,
  replace, loop, or dispose it.
