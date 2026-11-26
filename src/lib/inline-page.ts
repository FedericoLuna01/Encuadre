// Self-contained operations injected into the original page.
export function mountInlineView(controlsUrl: string, title: string, sourceUrl: string, surfaceUrl: string) {
  const scope = globalThis as typeof globalThis & { __encuadreView?: { cleanup: () => void } }
  if (scope.__encuadreView) return
  const host = document.createElement("div")
  host.id = "encuadre-simulator"
  host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;display:block!important;color-scheme:light!important"
  const root = host.attachShadow({ mode: "closed" })
  const iframe = document.createElement("iframe")
  iframe.name = "encuadre-controls"; iframe.title = title
  iframe.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;background:#252725;display:block"
  iframe.src = controlsUrl
  // Keep the site directly under its original origin. Nesting it inside the
  // extension frame makes document.cookie third-party and can log users out.
  const site = document.createElement("iframe")
  site.name = "encuadre-site"; site.title = title
  site.allow = "clipboard-read; clipboard-write; fullscreen"
  site.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;display:block;color-scheme:normal"
  // The debugger serves this empty same-origin document locally, without the
  // original page's CSP or scripts. All ancestors of the site stay same-origin.
  const surface = document.createElement("iframe")
  surface.name = "encuadre-surface"; surface.title = title
  surface.style.cssText = "position:absolute;border:0;display:none;transform-origin:0 0"
  surface.src = surfaceUrl
  surface.addEventListener("load", () => {
    if (surface.contentDocument?.body && !site.isConnected) surface.contentDocument.body.append(site)
  })
  root.append(iframe, surface)
  const style = document.createElement("style")
  style.textContent = "html { overflow:hidden!important; }"
  const bodyInert = document.body?.inert ?? false
  const originalX = scrollX, originalY = scrollY
  if (document.body) document.body.inert = true
  document.documentElement.append(style, host)
  function cleanup() {
    host.remove(); style.remove()
    if (document.body) document.body.inert = bodyInert
    scrollTo({ left: originalX, top: originalY, behavior: "instant" })
    delete scope.__encuadreView
    removeEventListener("message", close)
    removeEventListener("message", position)
  }
  scope.__encuadreView = { cleanup }
  // Only the extension frame can request the fallback cleanup.
  function close(event: MessageEvent<unknown>) {
    if (event.source !== iframe.contentWindow || event.origin !== controlsUrl.split("/").slice(0, 3).join("/") || event.data !== "encuadre-close") return
    cleanup()
  }
  addEventListener("message", close)
  function position(event: MessageEvent<unknown>) {
    if (event.source !== iframe.contentWindow || event.origin !== new URL(controlsUrl).origin) return
    const data = event.data
    if (!data || typeof data !== "object" || !("type" in data) || data.type !== "encuadre-site-position" || !("rect" in data)) return
    const rect = data.rect
    if (!rect || typeof rect !== "object") return
    const values = rect as Record<string, unknown>
    const numbers = ["x", "y", "width", "height", "scale", "maskWidth", "maskHeight", "maskX", "maskY"] as const
    if (!numbers.every(key => typeof values[key] === "number" && Number.isFinite(values[key]))) return
    const r = rect as Record<typeof numbers[number], number> & { mask?: unknown; interactive?: unknown }
    if (r.width <= 0 || r.height <= 0 || r.scale <= 0) return
    Object.assign(surface.style, {
      display: "block", left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px`, transform: `scale(${r.scale})`,
      pointerEvents: r.interactive ? "auto" : "none",
      maskImage: typeof r.mask === "string" ? r.mask : "none",
      maskSize: `${r.maskWidth}px ${r.maskHeight}px`, maskPosition: `${r.maskX}px ${r.maskY}px`, maskRepeat: "no-repeat",
    })
    if (!site.hasAttribute("src")) site.src = sourceUrl
  }
  addEventListener("message", position)
}

export function unmountInlineView() {
  const scope = globalThis as typeof globalThis & { __encuadreView?: { cleanup: () => void } }
  scope.__encuadreView?.cleanup()
}

// Extend only the extension's surface, leaving the mobile CSS viewport intact.
export function sizeInlineCapture(width?: number, height?: number) {
  const host = document.getElementById("encuadre-simulator")
  if (!host) return
  host.style.setProperty("width", width === undefined ? "100vw" : `${Math.ceil(width)}px`, "important")
  host.style.setProperty("height", height === undefined ? "100vh" : `${Math.ceil(height)}px`, "important")
  host.getBoundingClientRect()
}
