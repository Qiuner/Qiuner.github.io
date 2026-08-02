# ADR-0005: Portal Journeys Are Atomic

[中文版](0005-portal-journeys-are-atomic.zh-CN.md)

- Status: Accepted
- Date: 2026-08-02

## Context

A Portal Journey may temporarily hold a source World, a target World, temporary
render targets, input routing, URL state, and asynchronous asset work. A
partially completed transition must not leave the visitor on a blank page or
with the wrong address.

## Decision

The Portal Director owns each Portal Journey as a transaction with a navigation
generation and an AbortSignal. The source remains the active World until the
target installs, updates, and renders one accepted frame behind an adequate
transition cover. URL state, input focus, and active World ownership commit
together. Before that point, any failure or newer navigation request rolls back
to the source.

## Consequences

- Failed Portal targets do not damage the current experience.
- Late promises from cancelled journeys cannot attach resources.
- Two expensive Worlds may coexist only during a controlled transition window.
- Source cleanup failure after commit is reported but cannot block the target.
- Contract tests must cover rollback, cancellation, and stale-generation
  results.
