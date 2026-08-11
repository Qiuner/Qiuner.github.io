import {
  ARCHIPELAGO_MESSAGE_PROTOCOL,
  isArchipelagoBridgeMessage,
  type ArchipelagoToHostMessage,
} from '../../../src/worlds/archipelago/messages'
import type { World } from './three/world'

function postToHost(message: ArchipelagoToHostMessage): boolean {
  if (window.parent === window) return false
  window.parent.postMessage(message, window.location.origin)
  return true
}

export function notifyReady(): void {
  postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: 'archipelago.ready',
  })
}

export function requestReturnToHost(fallbackHref?: string): void {
  const delivered = postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: 'archipelago.request-return',
  })
  const targetHref = fallbackHref ?? new URL('../', window.location.href).href
  if (!delivered) {
    window.location.href = targetHref
    return
  }
  if (!fallbackHref) return
  window.setTimeout(() => {
    try {
      window.parent.location.href = targetHref
    } catch {
      window.location.href = targetHref
    }
  }, 2400)
}

export function requestProjectOpen(
  islandId: string,
  projectId: string,
  href: string,
  label: string,
): void {
  const delivered = postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: 'archipelago.project-open',
    islandId,
    projectId,
    href,
    label,
  })
  if (!delivered) window.open(href, '_blank', 'noopener,noreferrer')
}

export function notifyFocusedIsland(islandId: string | null): void {
  postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: 'archipelago.focus-island',
    islandId,
  })
}

export function installHostBridge(world: World): () => void {
  const handleMessage = (event: MessageEvent) => {
    if (event.source !== window.parent) return
    if (event.origin !== window.location.origin) return
    if (!isArchipelagoBridgeMessage(event.data)) return

    if (event.data.type === 'archipelago.pause') {
      world.setPaused(true)
    } else if (event.data.type === 'archipelago.resume') {
      world.setPaused(false)
    }
  }

  window.addEventListener('message', handleMessage)
  return () => window.removeEventListener('message', handleMessage)
}
