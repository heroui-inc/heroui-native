import { createContext } from 'react'
import type { ReactRoot } from 'nitro-ui-renderer'
import type { ViewController } from 'nitro-ui-renderer/hybrids'

/** A mounted `PortalHost`: the independent React root its portals render into. */
export interface PortalHostEntry {
  root: ReactRoot
  /** The controller the host's content belongs to (safe area, keyboard, size). */
  controller: ViewController
  requestLayout: () => void
  /** A portal started rendering into the host; call the returned function when it stops. */
  retain: () => () => void
}

/** The hosts and removed portals of one `PortalProvider`. */
export class PortalRegistry {
  private readonly hosts = new Map<string, PortalHostEntry>()
  private readonly removed = new Map<string, Set<string>>()
  private readonly backHandlers: (() => boolean)[] = []
  private readonly listeners = new Set<() => void>()
  private version = 0

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  readonly getVersion = () => this.version

  addHost(name: string, entry: PortalHostEntry) {
    if (__DEV__ && this.hosts.has(name)) {
      console.warn(`[heroui-nitro-teleport] A PortalHost named "${name}" is already mounted; the newest one is used.`)
    }
    this.hosts.set(name, entry)
    this.changed()
    return () => {
      if (this.hosts.get(name) !== entry) return
      this.hosts.delete(name)
      this.changed()
    }
  }

  getHost(name: string) {
    return this.hosts.get(name)
  }

  removePortal(hostName: string, name: string) {
    let names = this.removed.get(hostName)
    if (!names) this.removed.set(hostName, (names = new Set()))
    if (names.has(name)) return
    names.add(name)
    this.changed()
  }

  /** A new portal with this name mounted: it shows again. */
  restorePortal(hostName: string, name: string) {
    if (this.removed.get(hostName)?.delete(name) === true) this.changed()
  }

  isRemoved(hostName: string, name: string) {
    return this.removed.get(hostName)?.has(name) === true
  }

  addBackHandler(handler: () => boolean) {
    this.backHandlers.push(handler)
    return () => {
      const index = this.backHandlers.lastIndexOf(handler)
      if (index !== -1) this.backHandlers.splice(index, 1)
    }
  }

  /** The newest handler first; true once one handles Back. */
  handleBackPress() {
    for (let index = this.backHandlers.length - 1; index >= 0; index--) {
      if (this.backHandlers[index]!() === true) return true
    }
    return false
  }

  private changed() {
    this.version++
    for (const listener of this.listeners) listener()
  }
}

export const PortalContext = createContext<PortalRegistry | undefined>(undefined)

/** The full-window host above everything that `PortalProvider` mounts. */
export const ROOT_HOST_NAME = 'root'
