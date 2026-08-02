# ADR-0001: Keep Portfolio Content Independent of Worlds

[中文版](0001-content-is-independent-of-worlds.zh-CN.md)

- Status: Accepted
- Date: 2026-08-02

## Context

The same project may appear as an island, a space station, a room, or another
visual form. The current site duplicates meaning between HTML, Three.js objects,
and array-indexed camera paths.

## Decision

Create one validated Content Kernel containing Portfolio meaning. Worlds refer
to Portfolio Entries by stable ID through World Bindings. Coordinates,
materials, scene order, camera paths, and interaction roles remain inside the
owning World.

## Consequences

- Portfolio changes gain locality: edit once, reflected everywhere.
- Worlds can transform presentation without changing semantic content.
- World Bindings require build-time referential validation.
- A World cannot use its own scene data as the source of Portfolio truth.
