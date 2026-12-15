// Deterministic 1920x1080 Canvas 2D renderer for the Splatoon 1 (Inkopolis Plaza 2015) promo.
// Uses 100% authentic repo SVG squids, brushes, boot gauge, and organic ink splashes.
// Zero Math.random(); zero Date.now()/requestAnimationFrame in ?capture=1 mode.

import {
  DURATION,
  FPS,
  getS1ActiveTransition,
  getS1ShotAt,
  getS1ShotById,
  getS1TurfOrangeShare,
  HEIGHT,
  INSTALL_CMD,
  REPO_URL,
  S1_ASSET_KEYS,
  S1_PALETTE,
  S1_SHOTS,
  S1_TRANSITION_WINDOWS,
  SAFE_AREA,
  STATIC_HOLD_START,
  TOTAL_FRAMES,
  WIDTH,
} from './s1-copy.js'
import {
  applyS1TransitionClip,
  clamp,
  drawAmbientS1Particles,
  drawAuthenticBrush,
  drawAuthenticSquid,
  drawCRTScanlines,
  drawOrganicInkSplash,
  drawTintedSplash,
  drawZapfishBolt,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  getChargerSplitOffset,
  getS1TransitionShake,
  lerp,
  renderS1Transition,
} from './s1-transitions.js'

const W = WIDTH
const H = HEIGHT
const FONT_STACK = '"Nunito", "Microsoft YaHei", "PingFang SC", sans-serif'
const MONO_STACK = '"Cascadia Mono", "Consolas", "Nunito", monospace'

const canvas = document.querySelector('#stage')
const ctx = canvas.getContext('2d', { alpha: false })
const capture = new URLSearchParams(location.search).has('capture')
document.documentElement.toggleAttribute('data-capture', capture)

window.__PROMO_READY__ = false
window.PROMO_SPEC = {
  width: W,
  height: H,
  fps: FPS,
  duration: DURATION,
  totalFrames: TOTAL_FRAMES,
  staticEndStart: STATIC_HOLD_START,
  shots: S1_SHOTS,
  transitions: S1_TRANSITION_WINDOWS,
}

// ---------------- Asset Loading (Real Screenshots + Authentic Repo SVGs) ----------------

function createFallbackSurface(name) {
  const isMobile = name.includes('mobile')
  const isHero = name.includes('hero')
  const isDark = name.includes('dark')
  const isBlue = name.includes('blue')
  const off = document.createElement('canvas')
  off.width = isMobile ? 390 : 1440
  off.height = isMobile ? 844 : isHero ? 600 : 1000
  const octx = off.getContext('2d')
  octx.fillStyle = isDark ? S1_PALETTE.nightBg : S1_PALETTE.paper
  octx.fillRect(0, 0, off.width, off.height)
  octx.strokeStyle = isBlue ? S1_PALETTE.cobalt : S1_PALETTE.orange
  octx.lineWidth = 10
  octx.strokeRect(12, 12, off.width - 24, off.height - 24)
  octx.fillStyle = isDark ? S1_PALETTE.cream : S1_PALETTE.ink
  octx.font = `900 32px ${FONT_STACK}`
  octx.textAlign = 'center'
  octx.textBaseline = 'middle'
  octx.fillText(name, off.width / 2, off.height / 2)
  return off
}

async function loadImageSafe(name) {
  const img = new Image()
  img.src = `assets/${name}.png`
  try {
    await img.decode()
    if (img.naturalWidth > 0 && img.naturalHeight > 0) return img
  } catch {
    // Graceful fallback during unit tests when assets are not generated yet
  }
  return createFallbackSurface(name)
}

const S1_SPRITE_URLS = {
  brandSquid: '../../../../src/client/assets/splatoon1/s1-brand-squid.svg',
  bootSquid: '../../../../src/client/assets/splatoon1/s1-boot-squid.svg',
  squidSolid: '../../../../src/client/assets/squid-solid.svg',
  squidOutline: '../../../../src/client/assets/squid-outline.svg',
  squidWatermark: '../../../../src/client/assets/splatoon1/s1-squid-watermark.svg',
  bootGauge: '../../../../src/client/assets/splatoon1/s1-boot-gauge.svg',
  brushOrange: '../../../../src/client/assets/splatoon1/s1-brush-orange.svg',
  brushBlue: '../../../../src/client/assets/splatoon1/s1-brush-blue.svg',
  inkCornerOrange: '../../../../src/client/assets/splatoon1/s1-ink-corner-orange.svg',
  inkPourBlue: '../../../../src/client/assets/splatoon1/s1-ink-pour-blue.svg',
  inkSplashLime: '../../../../src/client/assets/ink-splash-lime.svg',
  inkSplashPink: '../../../../src/client/assets/ink-splash-pink.svg',
}

async function loadSvgSpriteSafe(relPath) {
  const img = new Image()
  img.src = new URL(relPath, import.meta.url).href
  try {
    await img.decode()
    if (img.naturalWidth > 0 && img.naturalHeight > 0) return img
  } catch {
    // Graceful fallback if SVG unavailable
  }
  return null
}

async function loadSvgImageFromMarkup(svgText) {
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`
  try {
    await img.decode()
    if (img.naturalWidth > 0 && img.naturalHeight > 0) return img
  } catch {
    // Graceful fallback
  }
  return null
}

async function buildBrandSquidTwins(relPath) {
  try {
    const res = await fetch(new URL(relPath, import.meta.url).href)
    if (!res.ok) return {}
    const src = await res.text()
    const blueMarkup = src
      .replace(/#ff8414/gi, '#2B5EFF')
      .replace(/#cc5200/gi, '#1534B0')
      .replace(/#ffd199/gi, '#9BB8FF')
    const whiteMarkup = src
      .replace(/#ff8414/gi, '#FFFBE7')
      .replace(/#cc5200/gi, '#D8D0B4')
      .replace(/#ffd199/gi, '#FFFFFF')
    const [brandSquidBlue, brandSquidWhite] = await Promise.all([loadSvgImageFromMarkup(blueMarkup), loadSvgImageFromMarkup(whiteMarkup)])
    return { brandSquidBlue, brandSquidWhite }
  } catch {
    return {}
  }
}

const [imagesEntries, spriteEntries, brandTwins] = await Promise.all([
  Promise.all(S1_ASSET_KEYS.map(async (name) => [name, await loadImageSafe(name)])),
  Promise.all(Object.entries(S1_SPRITE_URLS).map(async ([key, relPath]) => [key, await loadSvgSpriteSafe(relPath)])),
  buildBrandSquidTwins(S1_SPRITE_URLS.brandSquid),
])
const images = Object.fromEntries(imagesEntries)
const sprites = { ...Object.fromEntries(spriteEntries), ...brandTwins }

await Promise.allSettled([document.fonts.load('400 32px "Nunito"'), document.fonts.load('700 48px "Nunito"'), document.fonts.load('900 48px "Nunito"')])
await document.fonts.ready

// ---------------- Pre-rendered Offscreen Tiles ----------------

function createTile(size, drawFn) {
  const tile = document.createElement('canvas')
  tile.width = size
  tile.height = size
  const tctx = tile.getContext('2d')
  drawFn(tctx, size)
  return tile
}

/** Crisp 45-degree screen-print diagonal stripes on warm archival paper. */
const PATTERNS = {
  paperStripes: ctx.createPattern(
    createTile(32, (tctx, s) => {
      tctx.strokeStyle = 'rgba(20, 22, 31, 0.045)'
      tctx.lineWidth = 2
      tctx.beginPath()
      tctx.moveTo(-s, s)
      tctx.lineTo(s, -s)
      tctx.moveTo(0, s * 2)
      tctx.lineTo(s * 2, 0)
      tctx.moveTo(0, s)
      tctx.lineTo(s, 0)
      tctx.stroke()
    }),
    'repeat',
  ),
  halftoneOrange: ctx.createPattern(
    createTile(24, (tctx) => {
      tctx.fillStyle = 'rgba(255, 132, 20, 0.22)'
      tctx.beginPath()
      tctx.arc(6, 6, 2.2, 0, Math.PI * 2)
      tctx.arc(18, 18, 2.2, 0, Math.PI * 2)
      tctx.fill()
    }),
    'repeat',
  ),
  halftoneBlue: ctx.createPattern(
    createTile(24, (tctx) => {
      tctx.fillStyle = 'rgba(37, 88, 255, 0.20)'
      tctx.beginPath()
      tctx.arc(6, 6, 2.2, 0, Math.PI * 2)
      tctx.arc(18, 18, 2.2, 0, Math.PI * 2)
      tctx.fill()
    }),
    'repeat',
  ),
  nightGrid: ctx.createPattern(
    createTile(64, (tctx, s) => {
      tctx.strokeStyle = 'rgba(60, 76, 138, 0.26)'
      tctx.lineWidth = 1.5
      tctx.beginPath()
      tctx.moveTo(0, 0)
      tctx.lineTo(s, 0)
      tctx.moveTo(0, 0)
      tctx.lineTo(0, s)
      tctx.stroke()
      tctx.fillStyle = 'rgba(255, 225, 25, 0.16)'
      tctx.fillRect(0, 0, 3, 3)
    }),
    'repeat',
  ),
  paperGrain: ctx.createPattern(
    createTile(120, (tctx) => {
      tctx.fillStyle = 'rgba(20, 22, 31, 0.03)'
      for (let i = 0; i < 42; i++) {
        const x = ((i * 53 + 17) % 116) + 2
        const y = ((i * 79 + 31) % 116) + 2
        tctx.fillRect(x, y, 2, 2)
      }
    }),
    'repeat',
  ),
}

// ---------------- Frame Diagnostics & Magazine-Print Typography Helpers ----------------

let protectedRects = []
let uiRects = []
let textBoxes = []
let safeAreaViolations = []
let textOverflowCount = 0
let lastDiagnostics = null
let diagnosticsEnabled = true

function pushProtectedRect(x, y, w, h, pad = 4) {
  if (!diagnosticsEnabled || w <= 0 || h <= 0) return
  protectedRects.push({
    x: Number((x - pad).toFixed(1)),
    y: Number((y - pad).toFixed(1)),
    w: Number((w + pad * 2).toFixed(1)),
    h: Number((h + pad * 2).toFixed(1)),
  })
}

function measureTextWidth(value, size, weight = 900, fontFamily = FONT_STACK) {
  ctx.font = `${weight} ${size}px ${fontFamily}`
  return ctx.measureText(value).width
}

function fitFontSize(value, preferredSize, maxWidth, weight = 900, fontFamily = FONT_STACK) {
  if (!maxWidth) return preferredSize
  let size = preferredSize
  while (size > 12 && measureTextWidth(value, size, weight, fontFamily) > maxWidth) {
    size -= 1
  }
  return size
}

function recordTextBox(value, localX, localY, metrics, maxWidth, pad = 2) {
  if (!diagnosticsEnabled) return null
  const m = ctx.getTransform()
  const sx = canvas.width / W
  const sy = canvas.height / H
  const a = m.a / sx
  const b = m.b / sy
  const c = m.c / sx
  const d = m.d / sy
  const e = m.e / sx
  const f = m.f / sy
  const left = metrics.actualBoundingBoxLeft ?? 0
  const right = metrics.actualBoundingBoxRight ?? metrics.width
  const asc = metrics.actualBoundingBoxAscent ?? 16
  const desc = metrics.actualBoundingBoxDescent ?? 4
  const x0 = localX - left - pad
  const x1 = localX + right + pad
  const y0 = localY - asc - pad
  const y1 = localY + desc + pad
  const corners = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ].map(([px, py]) => [a * px + c * py + e, b * px + d * py + f])
  const xs = corners.map((pt) => pt[0])
  const ys = corners.map((pt) => pt[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const box = {
    value,
    x: Number(minX.toFixed(2)),
    y: Number(minY.toFixed(2)),
    w: Number((maxX - minX).toFixed(2)),
    h: Number((maxY - minY).toFixed(2)),
  }
  textBoxes.push(box)

  if (maxWidth && metrics.width > maxWidth + 2) {
    textOverflowCount++
  }
  if (minX < 0 || maxX > W || minY < 0 || maxY > H) {
    textOverflowCount++
  }
  if (minX < SAFE_AREA[0] || maxX > SAFE_AREA[2] || minY < SAFE_AREA[1] || maxY > SAFE_AREA[3]) {
    safeAreaViolations.push(box)
  }
  return box
}

/**
 * Razor-sharp magazine-print text renderer:
 * - Daylight: jet-black #14161F fill + crisp offset solid hard shadow (ZERO muddy 3-layer outline!)
 * - Midnight: warm white #FFFBE7 fill + bold #0D0F18 ink outline + crisp offset neon hard shadow
 */
function drawText(value, x, y, opts = {}) {
  const {
    size: rawSize = 32,
    weight = 900,
    fontFamily = FONT_STACK,
    color = S1_PALETTE.ink,
    align = 'left',
    baseline = 'alphabetic',
    strokeColor = null,
    strokeWidth = 0,
    shadowColor = null,
    shadowX = 5,
    shadowY = 5,
    maxWidth = null,
    pad = 2,
    track = true,
  } = opts
  const size = maxWidth ? fitFontSize(value, rawSize, maxWidth, weight, fontFamily) : rawSize
  ctx.font = `${weight} ${size}px ${fontFamily}`
  ctx.textAlign = align
  ctx.textBaseline = baseline
  const metrics = ctx.measureText(value)

  // Clean hard-offset print shadow (never bloated double-stroke mud)
  if (shadowColor) {
    ctx.fillStyle = shadowColor
    if (strokeColor && strokeWidth > 0) {
      ctx.strokeStyle = shadowColor
      ctx.lineWidth = Math.max(2, strokeWidth * 0.65)
      ctx.lineJoin = 'round'
      ctx.strokeText(value, x + shadowX, y + shadowY)
    }
    ctx.fillText(value, x + shadowX, y + shadowY)
  }

  if (strokeColor && strokeWidth > 0) {
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = strokeWidth
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.strokeText(value, x, y)
  }

  ctx.fillStyle = color
  ctx.fillText(value, x, y)

  return track ? recordTextBox(value, x, y, metrics, maxWidth, pad + (strokeWidth > 0 ? strokeWidth * 0.36 : 0)) : null
}

/** Gentle micro-breath that smoothly reaches 0 before 27.20s so finale [27.50, 30.00] is rock-solid static. */
function getBreath(t, seed = 0) {
  if (t >= 27.2) return { by: 0, bt: 0 }
  const env = t > 26.4 ? 1 - easeInOutCubic((t - 26.4) / 0.8) : 1
  return {
    by: Math.sin(t * 2.1 + seed) * 1.8 * env,
    bt: Math.cos(t * 1.5 + seed * 1.3) * 0.1 * env,
  }
}

// ---------------- Graphic UI Primitives ----------------

function drawArcadeTag(text, x, y, opts = {}) {
  const {
    bg = S1_PALETTE.ink,
    fg = S1_PALETTE.yellow,
    accent = S1_PALETTE.orange,
    borderColor = S1_PALETTE.ink,
    shadowColor = null,
    size = 18,
    tiltDeg = -1.2,
    height = 36,
    maxW = 460,
    track = true,
  } = opts
  const fittedSize = fitFontSize(text, size, maxW - 44, 900)
  const textW = measureTextWidth(text, fittedSize, 900)
  const w = Math.min(maxW, textW + 46)
  const cx = x + w / 2
  const cy = y + height / 2

  ctx.save()
  ctx.translate(cx, cy)
  if (tiltDeg) ctx.rotate((tiltDeg * Math.PI) / 180)

  if (shadowColor) {
    ctx.fillStyle = shadowColor
    ctx.beginPath()
    ctx.roundRect(-w / 2 + 5, -height / 2 + 5, w, height, 6)
    ctx.fill()
  }

  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.roundRect(-w / 2, -height / 2, w, height, 6)
  ctx.fill()

  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(-w / 2, -height / 2, 12, height, [6, 0, 0, 6])
  ctx.fill()

  ctx.strokeStyle = borderColor
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(-w / 2, -height / 2, w, height, 6)
  ctx.stroke()

  drawText(text, 6, 1, {
    size: fittedSize,
    weight: 900,
    color: fg,
    align: 'center',
    baseline: 'middle',
    track,
  })
  ctx.restore()
  pushProtectedRect(x - 4, y - 4, w + 12, height + 12, 4)
  return { x, y, w, h: height }
}

/**
 * Aspect-ratio-preserving image draw inside (x, y, w, h).
 * Every comic frame viewport is exact-aspect-matched to its screenshot so zero letterbox/pillarbox margins appear!
 */
function drawAspectImage(img, x, y, w, h, opts = {}) {
  const { fit = 'cover', zoom = 1, anchorX = 0.5, anchorY = 0.5, bgFill = null } = opts
  const iw = img.naturalWidth || img.width || 1440
  const ih = img.naturalHeight || img.height || 1000
  if (bgFill) {
    ctx.fillStyle = bgFill
    ctx.fillRect(x, y, w, h)
  }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  if (fit === 'contain') {
    const scale = Math.min(w / iw, h / ih) * zoom
    const dw = iw * scale
    const dh = ih * scale
    const dx = x + (w - dw) * anchorX
    const dy = y + (h - dh) * anchorY
    ctx.drawImage(img, dx, dy, dw, dh)
  } else {
    const scale = Math.max(w / iw, h / ih) * zoom
    const dw = iw * scale
    const dh = ih * scale
    const dx = x + (w - dw) * anchorX
    const dy = y + (h - dh) * anchorY
    ctx.drawImage(img, dx, dy, dw, dh)
  }
}

/**
 * Draw a crisp Splatoon 1 comic-bordered UI frame with hard comic offset shadow.
 * Supports `headerBar` rendered OUTSIDE the image viewport so labels never overlap UI headers.
 */
function drawComicFrame(imageName, x, y, w, h, opts = {}) {
  const img = images[imageName]
  const {
    fit = 'cover',
    zoom = 1,
    anchorX = 0.5,
    anchorY = 0.5,
    tiltDeg = 0,
    scale = 1,
    alpha = 1,
    borderColor = S1_PALETTE.ink,
    borderWidth = 4,
    doubleNeon = null,
    shadowColor = S1_PALETTE.ink,
    shadowX = 10,
    shadowY = 10,
    radius = 12,
    bgFill = S1_PALETTE.paperCard,
    headerBar = null,
    headerBg = S1_PALETTE.ink,
    headerFg = S1_PALETTE.yellow,
    headerAlign = 'left',
    headerHeight = 32,
    postDraw = null,
    register = true,
  } = opts

  const cx = x + w / 2
  const cy = y + h / 2
  const barH = headerBar ? headerHeight : 0
  const imgY = -h / 2 + barH
  const imgH = Math.max(20, h - barH)

  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(cx, cy)
  if (tiltDeg) ctx.rotate((tiltDeg * Math.PI) / 180)
  if (scale !== 1) ctx.scale(scale, scale)

  if (shadowColor) {
    ctx.fillStyle = shadowColor
    ctx.beginPath()
    ctx.roundRect(-w / 2 + shadowX, -h / 2 + shadowY, w, h, radius)
    ctx.fill()
  }

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, radius)
  ctx.clip()

  if (barH > 0) {
    ctx.fillStyle = headerBg
    ctx.fillRect(-w / 2, -h / 2, w, barH)
    const textX = headerAlign === 'right' ? w / 2 - 18 : headerAlign === 'center' ? 0 : -w / 2 + 18
    drawText(headerBar, textX, -h / 2 + barH / 2 + 1, {
      size: 15,
      weight: 900,
      color: headerFg,
      align: headerAlign,
      baseline: 'middle',
      maxWidth: w - 36,
      track: false,
    })
  }

  ctx.save()
  ctx.beginPath()
  ctx.rect(-w / 2, imgY, w, imgH)
  ctx.clip()
  drawAspectImage(img, -w / 2, imgY, w, imgH, { fit, zoom, anchorX, anchorY, bgFill })
  if (postDraw) postDraw(ctx, w, imgH, imgY)
  ctx.restore()

  if (barH > 0) {
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-w / 2, imgY)
    ctx.lineTo(w / 2, imgY)
    ctx.stroke()
  }

  ctx.restore()

  if (doubleNeon) {
    ctx.strokeStyle = doubleNeon[0]
    ctx.lineWidth = borderWidth + 5
    ctx.beginPath()
    ctx.roundRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, radius + 2)
    ctx.stroke()

    ctx.strokeStyle = doubleNeon[1]
    ctx.lineWidth = borderWidth
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, radius)
    ctx.stroke()
  } else {
    ctx.strokeStyle = borderColor
    ctx.lineWidth = borderWidth
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, radius)
    ctx.stroke()
  }

  ctx.restore()

  if (register && diagnosticsEnabled) {
    const rect = { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), w: Number(w.toFixed(1)), h: Number(h.toFixed(1)), name: imageName }
    uiRects.push(rect)
    pushProtectedRect(x - 6, y - 6, w + shadowX + 12, h + shadowY + 12, 4)
  }
}

// ---------------- Stage Backgrounds (Warm Paper Day / Splatfest Midnight / Split Finale) ----------------

function drawDaylightPaperBackground(teamAccent = 'orange', shake = { dx: 0, dy: 0 }) {
  ctx.save()
  ctx.translate(shake.dx, shake.dy)

  ctx.fillStyle = S1_PALETTE.paper
  ctx.fillRect(-24, -24, W + 48, H + 48)

  ctx.fillStyle = PATTERNS.paperStripes
  ctx.fillRect(-24, -24, W + 48, H + 48)
  ctx.fillStyle = PATTERNS.paperGrain
  ctx.fillRect(-24, -24, W + 48, H + 48)

  const leftPatch = teamAccent === 'blue' ? PATTERNS.halftoneBlue : PATTERNS.halftoneOrange
  const rightPatch = teamAccent === 'blue' ? PATTERNS.halftoneOrange : PATTERNS.halftoneBlue

  ctx.save()
  ctx.fillStyle = leftPatch
  ctx.beginPath()
  ctx.moveTo(-24, -24)
  ctx.lineTo(440, -24)
  ctx.lineTo(290, 260)
  ctx.lineTo(-24, 340)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = rightPatch
  ctx.beginPath()
  ctx.moveTo(W + 24, H + 24)
  ctx.lineTo(W - 460, H + 24)
  ctx.lineTo(W - 310, H - 250)
  ctx.lineTo(W + 24, H - 320)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  ctx.restore()
}

function drawSplatfestMidnightBackground(t, shake = { dx: 0, dy: 0 }, withScanlines = true) {
  ctx.save()
  ctx.translate(shake.dx, shake.dy)

  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#10121D')
  bg.addColorStop(0.5, S1_PALETTE.nightBg)
  bg.addColorStop(1, '#1A1E30')
  ctx.fillStyle = bg
  ctx.fillRect(-24, -24, W + 48, H + 48)

  ctx.fillStyle = PATTERNS.nightGrid
  ctx.fillRect(-24, -24, W + 48, H + 48)

  const sweepA = Math.sin(t * 1.4) * 0.12
  const sweepB = Math.cos(t * 1.2 + 0.8) * 0.12

  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.save()
  ctx.translate(220, -40)
  ctx.rotate(0.32 + sweepA)
  const oGrad = ctx.createLinearGradient(0, 0, 0, 1180)
  oGrad.addColorStop(0, 'rgba(255, 132, 20, 0.24)')
  oGrad.addColorStop(0.65, 'rgba(255, 132, 20, 0.05)')
  oGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
  ctx.fillStyle = oGrad
  ctx.beginPath()
  ctx.moveTo(-40, 0)
  ctx.lineTo(40, 0)
  ctx.lineTo(360, 1180)
  ctx.lineTo(-360, 1180)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(W - 220, -40)
  ctx.rotate(-0.32 + sweepB)
  const bGrad = ctx.createLinearGradient(0, 0, 0, 1180)
  bGrad.addColorStop(0, 'rgba(43, 94, 255, 0.28)')
  bGrad.addColorStop(0.65, 'rgba(43, 94, 255, 0.06)')
  bGrad.addColorStop(1, 'rgba(43, 94, 255, 0)')
  ctx.fillStyle = bGrad
  ctx.beginPath()
  ctx.moveTo(-40, 0)
  ctx.lineTo(40, 0)
  ctx.lineTo(380, 1180)
  ctx.lineTo(-380, 1180)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  ctx.restore()

  if (withScanlines) {
    drawCRTScanlines(ctx, W, H, 0.12, 4)
  }

  ctx.restore()
}

function drawFinaleSplitBackground(t, shake = { dx: 0, dy: 0 }) {
  const topX = 1085
  const botX = 835

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-30, -30)
  ctx.lineTo(topX, -30)
  ctx.lineTo(botX, H + 30)
  ctx.lineTo(-30, H + 30)
  ctx.closePath()
  ctx.clip()
  drawDaylightPaperBackground('orange', shake)
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(topX, -30)
  ctx.lineTo(W + 30, -30)
  ctx.lineTo(W + 30, H + 30)
  ctx.lineTo(botX, H + 30)
  ctx.closePath()
  ctx.clip()
  drawSplatfestMidnightBackground(t, shake, false)
  ctx.restore()

  ctx.save()
  ctx.translate(shake.dx, shake.dy)
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.moveTo(topX, -20)
  ctx.lineTo(botX, H + 20)
  ctx.stroke()

  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(topX, -20)
  ctx.lineTo(botX, H + 20)
  ctx.stroke()
  ctx.restore()
}

// ---------------- Top Ultra-Slim Live Turf War Scoreboard HUD ----------------

function drawTopScoreboardHUD(shot, t, dark) {
  const x0 = 56
  const x1 = 1864
  const y = 34
  const h = 36
  const orangeShare = getS1TurfOrangeShare(t)
  const orangePct = (orangeShare * 100).toFixed(1)
  const bluePct = ((1 - orangeShare) * 100).toFixed(1)

  const remaining = Math.max(0, Math.ceil((1 - clamp(t / 26.8)) * 30))
  const timerStr = `0:${String(remaining).padStart(2, '0')}`

  ctx.save()

  const sideW = 220
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(x0, y, sideW, h, 7)
  ctx.fill()
  ctx.strokeStyle = dark ? S1_PALETTE.orange : S1_PALETTE.ink
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = S1_PALETTE.orange
  ctx.beginPath()
  ctx.arc(x0 + 20, y + h / 2, 7, 0, Math.PI * 2)
  ctx.fill()
  drawText(`ORANGE ${orangePct}%`, x0 + 36, y + h / 2 + 1, {
    size: 17,
    weight: 900,
    color: S1_PALETTE.cream,
    align: 'left',
    baseline: 'middle',
  })

  const rightX = x1 - sideW
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(rightX, y, sideW, h, 7)
  ctx.fill()
  ctx.strokeStyle = dark ? S1_PALETTE.cobalt : S1_PALETTE.ink
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = S1_PALETTE.cobalt
  ctx.beginPath()
  ctx.arc(rightX + sideW - 20, y + h / 2, 7, 0, Math.PI * 2)
  ctx.fill()
  drawText(`${bluePct}% BLUE`, rightX + sideW - 36, y + h / 2 + 1, {
    size: 17,
    weight: 900,
    color: S1_PALETTE.cream,
    align: 'right',
    baseline: 'middle',
  })

  const barX = x0 + sideW + 14
  const barW = rightX - 14 - barX
  const barH = 18
  const barY = y + (h - barH) / 2
  const splitX = barX + barW * orangeShare

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW, barH, 6)
  ctx.clip()
  ctx.fillStyle = S1_PALETTE.orange
  ctx.fillRect(barX, barY, splitX - barX + 10, barH)
  ctx.fillStyle = S1_PALETTE.cobalt
  ctx.beginPath()
  ctx.moveTo(splitX + 8, barY)
  ctx.lineTo(barX + barW, barY)
  ctx.lineTo(barX + barW, barY + barH)
  ctx.lineTo(splitX - 8, barY + barH)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(splitX + 8, barY - 2)
  ctx.lineTo(splitX - 8, barY + barH + 2)
  ctx.stroke()
  ctx.restore()

  ctx.strokeStyle = dark ? S1_PALETTE.cream : S1_PALETTE.ink
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW, barH, 6)
  ctx.stroke()

  const timerW = 136
  const timerX = W / 2 - timerW / 2
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(timerX, y, timerW, h, 8)
  ctx.fill()
  ctx.strokeStyle = remaining === 0 ? S1_PALETTE.yellow : dark ? S1_PALETTE.cream : S1_PALETTE.orange
  ctx.lineWidth = 2.5
  ctx.stroke()
  drawText(remaining === 0 ? '0:00' : timerStr, W / 2 - 22, y + h / 2 + 1, {
    size: 19,
    weight: 900,
    color: remaining <= 5 ? S1_PALETTE.yellow : S1_PALETTE.cream,
    align: 'center',
    baseline: 'middle',
  })
  drawText(shot.code, W / 2 + 34, y + h / 2 + 1, {
    size: 14,
    weight: 900,
    color: S1_PALETTE.orange,
    align: 'center',
    baseline: 'middle',
  })

  ctx.restore()
  pushProtectedRect(x0 - 4, y - 2, x1 - x0 + 8, h + 10, 4)
}

// ---------------- Shot 04 In-Shot Prop: Detailed Wii U GamePad Inkopolis Tactical Radar ----------------

function drawMiniGamePadProp(x, y, w, h, shot, t, enter) {
  const cx = x + w / 2
  const cy = y + h / 2
  const s = lerp(0.86, 1, enter)

  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(s, s)

  // Hard comic shadow
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 9, -h / 2 + 9, w, h, 28)
  ctx.fill()

  // Authentic glossy black Wii U GamePad shell
  const shellGrad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
  shellGrad.addColorStop(0, '#232632')
  shellGrad.addColorStop(0.5, '#181A22')
  shellGrad.addColorStop(1, '#12141B')
  ctx.fillStyle = shellGrad
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, 28)
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 251, 231, 0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 24)
  ctx.stroke()

  // Top bezel header + green sensor indicator
  ctx.fillStyle = '#3DDC84'
  ctx.beginPath()
  ctx.arc(-w / 2 + 34, -h / 2 + 24, 4.5, 0, Math.PI * 2)
  ctx.fill()
  drawText('WII U · INKOPOLIS RADAR', 6, -h / 2 + 24, {
    size: 13,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    track: false,
  })

  // Central GamePad touchscreen tactical map
  const scrX = -w / 2 + 20
  const scrY = -h / 2 + 44
  const scrW = w - 40
  const scrH = h - 134
  const mapCX = scrX + scrW * 0.5
  const mapCY = scrY + scrH * 0.5

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(scrX, scrY, scrW, scrH, 10)
  ctx.fillStyle = '#0F1320'
  ctx.fill()
  ctx.clip()

  // 1. Tactical coordinate grid
  ctx.strokeStyle = 'rgba(43, 94, 255, 0.22)'
  ctx.lineWidth = 1
  for (let gx = scrX; gx <= scrX + scrW; gx += 26) {
    ctx.beginPath()
    ctx.moveTo(gx, scrY)
    ctx.lineTo(gx, scrY + scrH)
    ctx.stroke()
  }
  for (let gy = scrY; gy <= scrY + scrH; gy += 26) {
    ctx.beginPath()
    ctx.moveTo(scrX, gy)
    ctx.lineTo(scrX + scrW, gy)
    ctx.stroke()
  }

  // 2. Symmetrical Inkopolis Turf War Stage Silhouette (spawn pads + side flank ramps + mid bridge deck)
  const traceStageMap = () => {
    const mw = scrW * 0.82
    const mh = scrH * 0.84
    const xL = mapCX - mw * 0.5
    const xR = mapCX + mw * 0.5
    const yT = mapCY - mh * 0.5
    const yB = mapCY + mh * 0.5
    ctx.beginPath()
    // Top spawn pad -> upper ramp -> right flank -> mid bridge -> lower ramp -> bottom spawn pad -> left flank
    ctx.moveTo(mapCX - mw * 0.22, yT)
    ctx.lineTo(mapCX + mw * 0.22, yT)
    ctx.lineTo(mapCX + mw * 0.22, yT + mh * 0.16)
    ctx.lineTo(xR, yT + mh * 0.22)
    ctx.lineTo(xR, mapCY - mh * 0.08)
    ctx.lineTo(xR - mw * 0.14, mapCY - mh * 0.08)
    ctx.lineTo(xR - mw * 0.14, mapCY + mh * 0.08)
    ctx.lineTo(xR, mapCY + mh * 0.08)
    ctx.lineTo(xR, yB - mh * 0.22)
    ctx.lineTo(mapCX + mw * 0.22, yB - mh * 0.16)
    ctx.lineTo(mapCX + mw * 0.22, yB)
    ctx.lineTo(mapCX - mw * 0.22, yB)
    ctx.lineTo(mapCX - mw * 0.22, yB - mh * 0.16)
    ctx.lineTo(xL, yB - mh * 0.22)
    ctx.lineTo(xL, mapCY + mh * 0.08)
    ctx.lineTo(xL + mw * 0.14, mapCY + mh * 0.08)
    ctx.lineTo(xL + mw * 0.14, mapCY - mh * 0.08)
    ctx.lineTo(xL, mapCY - mh * 0.08)
    ctx.lineTo(xL, yT + mh * 0.22)
    ctx.lineTo(mapCX - mw * 0.22, yT + mh * 0.16)
    ctx.closePath()
  }

  ctx.save()
  traceStageMap()
  ctx.fillStyle = '#1E253B'
  ctx.fill()
  ctx.clip()

  // Architectural inner elevation blocks & central mid-bridge catwalk
  ctx.fillStyle = '#28314E'
  ctx.fillRect(mapCX - scrW * 0.34, mapCY - 22, scrW * 0.68, 44)
  ctx.fillStyle = '#181E30'
  ctx.fillRect(mapCX - 28, mapCY - 22, 56, 44)

  // Organic tinted repo SVG ink turf patches clipped cleanly inside the tactical stage!
  drawTintedSplash(ctx, sprites, mapCX - 48, scrY + scrH * 0.32, 230, S1_PALETTE.cobalt, {
    variant: 'lime',
    rotation: 0.4,
    alpha: 0.9,
  })
  drawTintedSplash(ctx, sprites, mapCX + 62, scrY + scrH * 0.38, 175, S1_PALETTE.cobalt, {
    variant: 'pink',
    rotation: -0.6,
    alpha: 0.85,
  })
  drawTintedSplash(ctx, sprites, mapCX + 46, scrY + scrH * 0.69, 210, S1_PALETTE.orange, {
    variant: 'pink',
    rotation: 2.4,
    alpha: 0.9,
  })
  drawTintedSplash(ctx, sprites, mapCX - 54, scrY + scrH * 0.64, 155, S1_PALETTE.orange, {
    variant: 'lime',
    rotation: -1.3,
    alpha: 0.84,
  })

  // Side flank ramp hatch marks
  ctx.strokeStyle = 'rgba(255, 251, 231, 0.22)'
  ctx.lineWidth = 2
  for (const side of [-1, 1]) {
    const rx = mapCX + side * (scrW * 0.26)
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath()
      ctx.moveTo(rx - 10, mapCY + k * 9)
      ctx.lineTo(rx + 10, mapCY + k * 9)
      ctx.stroke()
    }
  }
  ctx.restore()

  // Crisp stage boundary contour
  traceStageMap()
  ctx.strokeStyle = '#5D70A8'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Spawn pad markers (Blue Top Spawn / Orange Bottom Spawn)
  for (const [sy, col] of [
    [scrY + scrH * 0.13, S1_PALETTE.cobalt],
    [scrY + scrH * 0.87, S1_PALETTE.orange],
  ]) {
    ctx.fillStyle = S1_PALETTE.ink
    ctx.strokeStyle = col
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(mapCX - 22, sy - 9, 44, 18, 4)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = S1_PALETTE.cream
    ctx.beginPath()
    ctx.arc(mapCX, sy, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Center Plaza Tower 01 objective diamond
  ctx.save()
  ctx.translate(mapCX, mapCY)
  ctx.rotate(Math.PI / 4)
  ctx.fillStyle = S1_PALETTE.ink
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 2
  ctx.fillRect(-10, -10, 20, 20)
  ctx.strokeRect(-10, -10, 20, 20)
  ctx.restore()

  // 3. 4v4 Tactical Mini Inkling Dots (4 Blue + 4 Orange)
  const bluePlayers = [
    [-0.22, -0.22],
    [0.14, -0.26],
    [-0.1, -0.05],
    [0.24, -0.08],
  ]
  const orangePlayers = [
    [0.22, 0.22],
    [-0.16, 0.25],
    [0.12, 0.06],
    [-0.24, 0.11],
  ]
  for (const [ux, uy] of bluePlayers) {
    const px = mapCX + ux * scrW
    const py = mapCY + uy * scrH
    ctx.fillStyle = S1_PALETTE.cobalt
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(px, py, 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  for (const [ux, uy] of orangePlayers) {
    const px = mapCX + ux * scrW
    const py = mapCY + uy * scrH
    ctx.fillStyle = S1_PALETTE.orange
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(px, py, 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // 4. Translucent rotating radar sweep wedge (replaces flat yellow line!)
  const sweepAngle = t * 2.1
  ctx.save()
  ctx.translate(mapCX, mapCY)
  const sweepR = Math.hypot(scrW, scrH) * 0.56
  const wedgeSteps = 12
  for (let i = 0; i < wedgeSteps; i++) {
    const u = i / wedgeSteps
    const a0 = sweepAngle - (u + 1 / wedgeSteps) * 0.72
    const a1 = sweepAngle - u * 0.72
    ctx.fillStyle = `rgba(255, 225, 25, ${((1 - u) * 0.22).toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, sweepR, a0, a1)
    ctx.closePath()
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(255, 225, 25, 0.85)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(Math.cos(sweepAngle) * sweepR, Math.sin(sweepAngle) * sweepR)
  ctx.stroke()
  ctx.restore()

  // 5. Active player beacon using authentic s1-boot-squid.svg synced to Panels 01 -> 02 -> 03
  const phase = t >= shot.panel2At ? 2 : t >= shot.panel1At ? 1 : 0
  const targets = [
    [mapCX - scrW * 0.16, mapCY - scrH * 0.14],
    [mapCX + scrW * 0.18, mapCY - scrH * 0.18],
    [mapCX + scrW * 0.14, mapCY + scrH * 0.18],
  ]
  const [tx, ty] = targets[phase]
  const pulse = 1 + Math.sin(t * 9) * 0.18
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(tx, ty, 20 * pulse, 0, Math.PI * 2)
  ctx.stroke()
  drawAuthenticSquid(ctx, sprites, tx, ty, 36, { variant: 'boot' })

  // Subtle corner live turf HUD readout inside GamePad screen
  ctx.fillStyle = 'rgba(13, 15, 24, 0.78)'
  ctx.beginPath()
  ctx.roundRect(scrX + 10, scrY + scrH - 28, 126, 20, 4)
  ctx.fill()
  drawText('SUPER JUMP READY', scrX + 73, scrY + scrH - 18, {
    size: 10,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    track: false,
  })

  ctx.restore()

  // Screen frame outline
  ctx.strokeStyle = S1_PALETTE.cobalt
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(scrX, scrY, scrW, scrH, 10)
  ctx.stroke()

  // Bottom Wii U controls row
  const ctrlY = h / 2 - 46
  ctx.fillStyle = '#323644'
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(-w / 2 + 56, ctrlY, 20, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(w / 2 - 56, ctrlY, 20, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  const dx = -w / 2 + 116
  ctx.fillStyle = '#4B5063'
  ctx.fillRect(dx - 14, ctrlY - 5, 28, 10)
  ctx.fillRect(dx - 5, ctrlY - 14, 10, 28)

  ctx.fillStyle = S1_PALETTE.cobalt
  ctx.beginPath()
  ctx.arc(0, ctrlY, 10, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.cream
  ctx.beginPath()
  ctx.arc(0, ctrlY, 4.5, 0, Math.PI * 2)
  ctx.fill()

  const ax = w / 2 - 116
  for (const [ox, oy, col] of [
    [0, -12, S1_PALETTE.orange],
    [12, 0, S1_PALETTE.cobalt],
    [0, 12, S1_PALETTE.yellow],
    [-12, 0, S1_PALETTE.cream],
  ]) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(ax + ox, ctrlY + oy, 4.5, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
  pushProtectedRect(x - 4, y - 4, w + 16, h + 16, 4)
}

// ---------------- 8 Distinct Splatoon 1 Shot Renderers ----------------

function renderShot01(shot, t, shake) {
  // Shot 01: clapper-open (0.00 - 2.60s)
  drawDaylightPaperBackground('orange', shake)

  const afterClapper = clamp((t - 0.34) / 0.45)
  const heroEnter = easeOutBack(afterClapper, 1.1)
  const breath = getBreath(t, 1.1)
  const zoom = lerp(1.0, 1.05, easeInOutCubic(clamp((t - 0.35) / 2.25)))

  // Exact 2.034:1 edge-to-edge hero frame (1452x714 -> 2.0336, ZERO side margins!)
  drawComicFrame('s1-hero-orange-light', 234 + shake.dx, 88 + shake.dy + breath.by, 1452, 714, {
    fit: 'cover',
    zoom,
    anchorX: 0.5,
    anchorY: 0.5,
    scale: lerp(0.94, 1, clamp(heroEnter, 0, 1.04)),
    borderColor: S1_PALETTE.ink,
    borderWidth: 5,
    shadowColor: S1_PALETTE.ink,
    shadowX: 12,
    shadowY: 12,
    radius: 14,
    bgFill: S1_PALETTE.paper,
  })

  // LIVE // 01 slanted arcade sticker popping cleanly outside the hero art at upper-right (no duplicate GO!! ->!)
  if (t >= shot.goStickerAt - 0.04) {
    const goU = easeOutBack(clamp((t - shot.goStickerAt) / 0.28), 1.8)
    const gx = 1712 + shake.dx
    const gy = 176 + shake.dy
    ctx.save()
    ctx.translate(gx, gy)
    ctx.rotate((7 * Math.PI) / 180)
    ctx.scale(goU, goU)
    ctx.fillStyle = S1_PALETTE.ink
    ctx.beginPath()
    ctx.roundRect(-124 + 8, -42 + 8, 248, 84, 12)
    ctx.fill()
    ctx.fillStyle = S1_PALETTE.yellow
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(-124, -42, 248, 84, 12)
    ctx.fill()
    ctx.stroke()
    drawText('LIVE // 01', 0, 2, {
      size: 42,
      weight: 900,
      color: S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      track: true,
    })
    ctx.restore()
    pushProtectedRect(gx - 138, gy - 58, 280, 120, 4)
  }

  // Bottom punchy Chinese magazine-print headline + tight dual-layer authentic S1 dry-brush sprites
  const titleU = easeOutCubic(clamp((t - 0.36) / 0.42))
  drawArcadeTag(shot.arcadeTag, 76 + shake.dx, 824 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: S1_PALETTE.orange,
    shadowColor: S1_PALETTE.orange,
    tiltDeg: -1.4,
  })

  // Real repo s1-brush-blue.svg tightly hugged +5px right behind s1-brush-orange.svg (matching real Hero brush!)
  const brushP = easeOutCubic(clamp((t - 0.46) / 0.55))
  drawAuthenticBrush(ctx, sprites, 66 + shake.dx, 995 + shake.dy, 740, 38, {
    variant: 'blue',
    progress: clamp((brushP - 0.08) / 0.92),
    tiltDeg: -0.7,
  })
  drawAuthenticBrush(ctx, sprites, 66 + shake.dx, 990 + shake.dy, 740, 38, {
    variant: 'orange',
    progress: brushP,
    tiltDeg: -0.7,
  })

  ctx.save()
  ctx.translate(76 + shake.dx, 954 + shake.dy + (1 - titleU) * 18)
  drawText(shot.headline, 0, 0, {
    size: 76,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.orange,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 960,
  })
  ctx.restore()
  pushProtectedRect(64, 872, 960, 160, 6)

  // Right compact 2015 subtitle card with authentic s1-brand-squid.svg!
  const subX = 1136 + shake.dx
  const subY = 886 + shake.dy
  const subW = 712
  const subH = 110
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(subX + 7, subY + 7, subW, subH, 12)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.paperCard
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(subX, subY, subW, subH, 12)
  ctx.fill()
  ctx.stroke()

  drawAuthenticSquid(ctx, sprites, subX + 58, subY + subH / 2, 76, { variant: 'brand', rotation: -0.12 })
  drawText(shot.subCopy, subX + 110, subY + 44, {
    size: 24,
    weight: 900,
    color: S1_PALETTE.ink,
    maxWidth: subW - 130,
  })
  drawText('SPLATOON 1 · INKOPOLIS PLAZA EDITION', subX + 110, subY + 82, {
    size: 18,
    weight: 900,
    color: S1_PALETTE.blue,
    maxWidth: subW - 130,
  })
  ctx.restore()
  pushProtectedRect(subX - 4, subY - 4, subW + 18, subH + 18, 4)

  return false
}

function renderShot02(shot, t, shake) {
  // Shot 02: plaza-pan (2.60 - 6.20s)
  drawDaylightPaperBackground('orange', shake)

  const localT = t - shot.cutStart
  const enterU = easeOutCubic(clamp(localT / 0.45))
  const breath = getBreath(t, 2.2)

  // Clean push-in zoom toward Inkopolis Plaza Tower 01 & Great Zapfish (dark sidebar slides 100% off left edge!)
  const zoomP = easeInOutCubic(clamp((t - shot.zoomAt) / 1.45))
  const zoom = lerp(1.0, 1.36, zoomP)
  const anchorX = lerp(0.5, 0.88, zoomP)
  const anchorY = lerp(0.5, 0.34, zoomP)

  // Left sleek skate-zine editorial column (x: 64..512)
  const colX = 64 + shake.dx
  drawArcadeTag(shot.arcadeTag, colX, 94 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: S1_PALETTE.orange,
    shadowColor: S1_PALETTE.orange,
    maxW: 420,
  })

  // Razor-sharp magazine-print 2-line headline (jet-black + hard offset orange/blue shadow, ZERO 3-layer outline!)
  shot.headlineLines.forEach((line, idx) => {
    const ly = 212 + idx * 78 + shake.dy + (1 - enterU) * 16
    drawText(line, colX, ly, {
      size: 62,
      weight: 900,
      color: S1_PALETTE.ink,
      shadowColor: idx === 0 ? S1_PALETTE.orange : S1_PALETTE.blue,
      shadowX: 5,
      shadowY: 5,
      maxWidth: 448,
    })
  })
  drawAuthenticBrush(ctx, sprites, colX - 6, 326 + shake.dy, 434, 34, {
    variant: 'orange',
    progress: enterU,
    tiltDeg: -0.9,
  })
  pushProtectedRect(colX - 6, 148, 456, 200, 6)

  // 3 sleek skate-zine badges (tightened from bulky PPT boxes into crisp slanted zine strips!)
  const tilts = [-0.8, 0.6, -0.5]
  shot.specs.forEach((spec, idx) => {
    const cardU = easeOutBack(clamp((localT - 0.14 - idx * 0.1) / 0.36), 1.15)
    const cy = 382 + idx * 158 + shake.dy
    const cw = 436
    const ch = 132
    const accent = idx === 1 ? S1_PALETTE.blue : idx === 2 ? S1_PALETTE.yellow : S1_PALETTE.orange

    ctx.save()
    ctx.translate(colX + cw / 2, cy + ch / 2)
    ctx.rotate((tilts[idx] * Math.PI) / 180)
    ctx.scale(lerp(0.92, 1, clamp(cardU, 0, 1.03)), lerp(0.92, 1, clamp(cardU, 0, 1.03)))

    // Hard comic shadow
    ctx.fillStyle = S1_PALETTE.ink
    ctx.beginPath()
    ctx.roundRect(-cw / 2 + 7, -ch / 2 + 7, cw, ch, 10)
    ctx.fill()

    // Crisp warm card body
    ctx.fillStyle = S1_PALETTE.paperCard
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 10)
    ctx.fill()
    ctx.stroke()

    // Bold left skate-zine color tab with index number
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.roundRect(-cw / 2 + 2, -ch / 2 + 2, 74, ch - 4, [8, 0, 0, 8])
    ctx.fill()
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-cw / 2 + 76, -ch / 2)
    ctx.lineTo(-cw / 2 + 76, ch / 2)
    ctx.stroke()

    drawText(spec.code, -cw / 2 + 39, 2, {
      size: 32,
      weight: 900,
      color: idx === 1 ? S1_PALETTE.cream : S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      track: false,
    })

    drawText(spec.label, -cw / 2 + 96, -18, {
      size: 32,
      weight: 900,
      color: S1_PALETTE.ink,
      baseline: 'middle',
      maxWidth: cw - 116,
    })
    drawText(spec.value, -cw / 2 + 96, 26, {
      size: 20,
      weight: 700,
      color: '#43413B',
      baseline: 'middle',
      maxWidth: cw - 116,
    })
    ctx.restore()
    pushProtectedRect(colX - 6, cy - 6, cw + 20, ch + 20, 4)
  })

  // Compact authentic S1 Inkopolis zine stamp in lower-left breathing space
  const stampY = 886 + shake.dy
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(colX + 6, stampY + 6, 436, 114, 12)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.nightBg
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(colX, stampY, 436, 114, 12)
  ctx.fill()
  ctx.stroke()
  drawAuthenticSquid(ctx, sprites, colX + 56, stampY + 57, 74, { variant: 'brand', rotation: -0.1 })
  drawText('INKOPOLIS // 2015', colX + 106, stampY + 42, {
    size: 24,
    weight: 900,
    color: S1_PALETTE.yellow,
    baseline: 'middle',
    maxWidth: 314,
  })
  drawText('暖纸印刷质感 × 高反差街头双墨', colX + 106, stampY + 78, {
    size: 18,
    weight: 700,
    color: S1_PALETTE.cream,
    baseline: 'middle',
    maxWidth: 314,
  })
  ctx.restore()
  pushProtectedRect(colX - 4, stampY - 4, 448, 126, 4)

  // Right HUGE workspace frame (1310x940 with 30px headerBar -> 1310x910 viewport = exact 1.4396 for 1.4400 workspace!)
  drawComicFrame('s1-workspace-orange-light', 546 + shake.dx, 88 + shake.dy + breath.by, 1310, 940, {
    fit: 'cover',
    zoom,
    anchorX,
    anchorY,
    borderColor: S1_PALETTE.ink,
    borderWidth: 5,
    shadowColor: S1_PALETTE.ink,
    shadowX: 12,
    shadowY: 12,
    radius: 14,
    bgFill: S1_PALETTE.paper,
    headerBar: zoomP > 0.15 ? 'ZOOM // 01 TOWER & GREAT ZAPFISH' : 'TEAM ORANGE · DAY WORKSPACE',
    headerBg: zoomP > 0.15 ? S1_PALETTE.yellow : S1_PALETTE.ink,
    headerFg: zoomP > 0.15 ? S1_PALETTE.ink : S1_PALETTE.orange,
    headerHeight: 30,
    postDraw: (c, fw, fh, imgY) => {
      if (zoomP > 0.08) {
        const a = clamp(zoomP * 1.4)
        c.save()
        c.globalAlpha = a * 0.85
        c.strokeStyle = S1_PALETTE.yellow
        c.lineWidth = 4
        const m = 28
        const arm = 36
        const xL = -fw / 2 + m
        const xR = fw / 2 - m
        const yT = imgY + m
        const yB = imgY + fh - m
        c.beginPath()
        c.moveTo(xL, yT + arm)
        c.lineTo(xL, yT)
        c.lineTo(xL + arm, yT)
        c.moveTo(xR - arm, yT)
        c.lineTo(xR, yT)
        c.lineTo(xR, yT + arm)
        c.moveTo(xL, yB - arm)
        c.lineTo(xL, yB)
        c.lineTo(xL + arm, yB)
        c.moveTo(xR - arm, yB)
        c.lineTo(xR, yB)
        c.lineTo(xR, yB - arm)
        c.stroke()
        c.restore()
      }
    },
  })

  return false
}

function drawShot03Header(shot, shake, isBlue, rightLabel) {
  drawArcadeTag(shot.arcadeTag, 64 + shake.dx, 94 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: isBlue ? S1_PALETTE.blue : S1_PALETTE.orange,
    shadowColor: isBlue ? S1_PALETTE.blue : S1_PALETTE.orange,
    tiltDeg: -1.0,
    maxW: 340,
  })
  drawText(shot.headline, 412 + shake.dx, 144 + shake.dy, {
    size: 56,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: isBlue ? S1_PALETTE.blue : S1_PALETTE.orange,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 1040,
  })
  drawArcadeTag(rightLabel, 1528 + shake.dx, 94 + shake.dy, {
    bg: isBlue ? S1_PALETTE.blue : S1_PALETTE.orange,
    fg: isBlue ? S1_PALETTE.cream : S1_PALETTE.ink,
    accent: S1_PALETTE.yellow,
    shadowColor: S1_PALETTE.ink,
    tiltDeg: 1.2,
    maxW: 332,
  })
  pushProtectedRect(58, 84, 1808, 84, 4)
}

function drawArcadeCursor(x, y, opts = {}) {
  const { scale = 1, accent = S1_PALETTE.orange } = opts
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // Hard comic shadow
  ctx.fillStyle = 'rgba(20, 22, 31, 0.36)'
  ctx.beginPath()
  ctx.moveTo(4, 5)
  ctx.lineTo(4, 43)
  ctx.lineTo(14, 33)
  ctx.lineTo(22, 47)
  ctx.lineTo(29, 43)
  ctx.lineTo(21, 29)
  ctx.lineTo(35, 29)
  ctx.closePath()
  ctx.fill()

  // Crisp pointer body
  ctx.fillStyle = S1_PALETTE.cream
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 3.5
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 38)
  ctx.lineTo(10, 28)
  ctx.lineTo(18, 42)
  ctx.lineTo(25, 38)
  ctx.lineTo(17, 24)
  ctx.lineTo(31, 24)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Inner team-color jewel
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.arc(9, 17, 3.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function renderShot03(shot, t, shake) {
  // Shot 03: faction-split (6.20 - 10.20s) — Real Appearance click + bold rough liquid cobalt ink-wash sweep!
  const swapAt = shot.swapAt
  const isBlue = t >= swapAt
  const waveP = easeInOutCubic(clamp((t - swapAt) / 0.58))
  drawDaylightPaperBackground(waveP > 0.35 ? 'blue' : 'orange', shake)

  const breath = getBreath(t, 3.31)
  const rightLabel = isBlue ? 'TEAM BLUE · 蓝方主场' : 'TEAM ORANGE · 点击切换'
  drawShot03Header(shot, shake, waveP > 0.35, rightLabel)

  // Left column: Real Appearance panel (576 x 646 exact 0.8916:1 viewport + 30px headerBar = 576 x 676)
  const apX = 56 + shake.dx
  const apY = 176 + shake.dy + breath.by * 0.65
  const apW = 576
  const apHdrH = 30
  const apViewH = 646
  const apH = apHdrH + apViewH

  // Cursor motion inside Appearance viewport: hover 橙方主场 -> glide to 蓝方主场 -> press at 8.10s
  const glideU = easeInOutCubic(clamp((t - 7.55) / 0.5))
  const pressU = t >= 8.04 && t <= 8.22 ? Math.sin(((t - 8.04) / 0.18) * Math.PI) : 0
  const settleU = easeOutCubic(clamp((t - 8.32) / 0.35))
  const hoverDx = t < 7.55 ? Math.sin(t * 4.5) * 0.012 : 0
  const hoverDy = t < 7.55 ? Math.cos(t * 3.8) * 0.008 : 0
  const curU = lerp(0.33 + hoverDx, 0.69, glideU) + settleU * 0.045
  const curV = lerp(0.865 + hoverDy, 0.865, glideU) - Math.sin(glideU * Math.PI) * 0.045 + settleU * 0.02

  drawComicFrame(isBlue ? 's1-appearance-s1-blue' : 's1-appearance-s1-orange', apX, apY, apW, apH, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    borderColor: S1_PALETTE.ink,
    borderWidth: 4.5,
    doubleNeon: isBlue ? [S1_PALETTE.ink, S1_PALETTE.cobalt] : null,
    shadowColor: S1_PALETTE.ink,
    shadowX: 9,
    shadowY: 9,
    radius: 14,
    bgFill: S1_PALETTE.paperCard,
    headerBar: isBlue ? 'APPEARANCE // 蓝方主场已激活' : 'APPEARANCE // 对战阵营选择',
    headerBg: isBlue ? S1_PALETTE.cobalt : S1_PALETTE.ink,
    headerFg: isBlue ? S1_PALETTE.cream : S1_PALETTE.orange,
    headerHeight: apHdrH,
    postDraw: (c, fw, fh, imgY) => {
      const cx = -fw / 2 + fw * curU
      const cy = imgY + fh * curV

      // Bold comic-outlined click-ring & ink splatter burst at t = 8.10s..8.68s on 蓝方主场 button
      if (t >= swapAt && t < swapAt + 0.58) {
        const ringU = clamp((t - swapAt) / 0.58)
        const bx = -fw / 2 + fw * 0.69
        const by = imgY + fh * 0.865
        const r1 = lerp(12, 118, easeOutCubic(ringU))
        const r2 = lerp(6, 76, easeOutCubic(clamp((ringU - 0.07) / 0.93)))
        c.save()
        c.globalAlpha = 1 - ringU * 0.92
        c.strokeStyle = '#101322'
        c.lineWidth = lerp(14, 3.5, ringU)
        c.beginPath()
        c.arc(bx, by, r1, 0, Math.PI * 2)
        c.stroke()
        c.strokeStyle = S1_PALETTE.cobalt
        c.lineWidth = lerp(9, 2.2, ringU)
        c.beginPath()
        c.arc(bx, by, r1, 0, Math.PI * 2)
        c.stroke()
        c.strokeStyle = S1_PALETTE.yellow
        c.lineWidth = lerp(6, 1.8, ringU)
        c.beginPath()
        c.arc(bx, by, r2, 0, Math.PI * 2)
        c.stroke()
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2 + 0.25 + (i % 3) * 0.08
          const dist = lerp(16, 86 + (i % 3) * 28, easeOutCubic(ringU))
          const rx = lerp(11.5, 3.2, ringU) * (0.75 + (i % 3) * 0.2)
          const ry = rx * 0.52
          c.save()
          c.translate(bx + Math.cos(ang) * dist, by + Math.sin(ang) * dist)
          c.rotate(ang)
          c.fillStyle = i % 3 === 0 ? S1_PALETTE.yellow : i % 2 === 0 ? S1_PALETTE.blue : S1_PALETTE.cobalt
          c.strokeStyle = '#101322'
          c.lineWidth = 2.4
          c.beginPath()
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
          c.fill()
          c.stroke()
          c.restore()
        }
        c.restore()
      }

      drawArcadeCursor(cx, cy, {
        scale: lerp(1.0, 0.84, pressU),
        accent: isBlue ? S1_PALETTE.cobalt : S1_PALETTE.orange,
      })
    },
  })

  // Lower-left compact live action card (aligns bottom with right workspace!)
  const cardY = 872 + shake.dy
  const cardH = 164
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(apX + 7, cardY + 7, apW, cardH, 14)
  ctx.fill()
  ctx.fillStyle = isBlue ? S1_PALETTE.cobalt : S1_PALETTE.paperCard
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(apX, cardY, apW, cardH, 14)
  ctx.fill()
  ctx.stroke()

  drawAuthenticSquid(ctx, sprites, apX + 66, cardY + cardH / 2, 88, {
    variant: isBlue ? 'brand-white' : 'brand',
    rotation: isBlue ? 0.1 : -0.1,
  })
  drawText(isBlue ? 'LIVE INK-WASH // 蓝方已接管' : 'STEP 01 // 点击切换对战阵营', apX + 126, cardY + 42, {
    size: 18,
    weight: 900,
    color: isBlue ? S1_PALETTE.yellow : S1_PALETTE.orangeDeep,
    maxWidth: apW - 146,
  })
  drawText(isBlue ? '钴蓝涂墨波实时扫屏' : '橙方主场 → 蓝方主场', apX + 126, cardY + 90, {
    size: 34,
    weight: 900,
    color: isBlue ? S1_PALETTE.cream : S1_PALETTE.ink,
    maxWidth: apW - 146,
  })
  drawText('侧栏、尚兴塔主视觉与输入框同步换色', apX + 126, cardY + 132, {
    size: 19,
    weight: 700,
    color: isBlue ? S1_PALETTE.paper : '#43413B',
    maxWidth: apW - 146,
  })
  ctx.restore()
  pushProtectedRect(apX - 4, cardY - 4, apW + 16, cardH + 16, 4)

  // Right main stage: HUGE uncropped workspace (1200 x 833 exact 1.4406:1 viewport + 28px header = 1200 x 861)
  const wsX = 656 + shake.dx
  const wsY = 176 + shake.dy + breath.by
  const wsW = 1200
  const wsHdrH = 28
  const wsViewH = 833
  const wsH = wsHdrH + wsViewH
  const viewY = wsY + wsHdrH

  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(wsX + 10, wsY + 10, wsW, wsH, 14)
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(wsX, wsY, wsW, wsH, 14)
  ctx.clip()

  // Dynamic header bar sweeping Orange -> Cobalt in sync with ink wave
  const hdrCutX = wsX + wsW * waveP
  ctx.fillStyle = S1_PALETTE.orange
  ctx.fillRect(wsX, wsY, wsW, wsHdrH)
  if (waveP > 0) {
    ctx.fillStyle = S1_PALETTE.cobalt
    ctx.fillRect(wsX, wsY, hdrCutX - wsX + 8, wsHdrH)
  }
  drawText(waveP > 0.5 ? 'TEAM BLUE · 蓝方主场实时生效' : 'TEAM ORANGE · 橙方主场工作区', wsX + 18, wsY + wsHdrH / 2 + 1, {
    size: 15,
    weight: 900,
    color: waveP > 0.5 ? S1_PALETTE.cream : S1_PALETTE.ink,
    align: 'left',
    baseline: 'middle',
    track: false,
  })
  drawText(waveP > 0.02 && waveP < 0.98 ? `INK WASH ${Math.round(waveP * 100)}%` : '1440 × 1000 LIVE UI', wsX + wsW - 18, wsY + wsHdrH / 2 + 1, {
    size: 14,
    weight: 900,
    color: waveP > 0.85 ? S1_PALETTE.yellow : S1_PALETTE.ink,
    align: 'right',
    baseline: 'middle',
    track: false,
  })

  // Viewport clip
  ctx.save()
  ctx.beginPath()
  ctx.rect(wsX, viewY, wsW, wsViewH)
  ctx.clip()

  if (waveP <= 0.001) {
    drawAspectImage(images['s1-workspace-orange-light'], wsX, viewY, wsW, wsViewH, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      bgFill: S1_PALETTE.paper,
    })
  } else if (waveP >= 0.999) {
    drawAspectImage(images['s1-workspace-blue-light'], wsX, viewY, wsW, wsViewH, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      bgFill: S1_PALETTE.paper,
    })
  } else {
    // Base Orange workspace
    drawAspectImage(images['s1-workspace-orange-light'], wsX, viewY, wsW, wsViewH, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      bgFill: S1_PALETTE.paper,
    })

    // Bold, rough Splatoon 1 street-ink frontier: wide billowing lobes + jagged splash tongues surging forward!
    const amp = Math.sin(waveP * Math.PI) ** 0.78
    const baseFrontX = lerp(wsX - 155, wsX + wsW + 175, waveP)
    const steps = 28
    const pts = []
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const py = viewY + u * wsViewH
      const rollerLobe = Math.sin(u * Math.PI * 3.4 + waveP * 8.2) * 76
      const roughJag = Math.sin(u * Math.PI * 8.2 - waveP * 6.4 + 0.85) * 38
      const surgeTongue = Math.max(0, Math.sin(u * Math.PI * 11.4 + waveP * 10.2 + 0.4)) ** 2 * 64
      const slant = (0.48 - u) * 56
      const wobble = (rollerLobe + roughJag + surgeTongue + slant) * amp
      pts.push([baseFrontX + wobble, py])
    }

    const traceWaveEdge = (offsetX) => {
      ctx.moveTo(pts[0][0] + offsetX, pts[0][1])
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1]
        const cur = pts[i]
        const midX = (prev[0] + cur[0]) * 0.5 + offsetX
        const midY = (prev[1] + cur[1]) * 0.5
        ctx.quadraticCurveTo(prev[0] + offsetX, prev[1], midX, midY)
      }
      const last = pts[pts.length - 1]
      ctx.lineTo(last[0] + offsetX, last[1])
    }

    // Clipped Blue workspace inside the surging ink frontier
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(wsX - 24, viewY - 24)
    ctx.lineTo(pts[0][0], viewY - 24)
    traceWaveEdge(0)
    ctx.lineTo(wsX - 24, viewY + wsViewH + 24)
    ctx.closePath()
    ctx.clip()
    drawAspectImage(images['s1-workspace-blue-light'], wsX, viewY, wsW, wsViewH, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      bgFill: S1_PALETTE.paper,
    })
    ctx.restore()

    // Chunky comic-outlined rough ink-wash wave crest + layered cobalt + specular streaks
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // 1. Thick crisp dark-ink comic outer lip (#101322)
    ctx.strokeStyle = '#101322'
    ctx.lineWidth = 66 * amp + 14
    ctx.beginPath()
    traceWaveEdge(10)
    ctx.stroke()

    // 2. Deep cobalt under-paint (#1534B0)
    ctx.strokeStyle = S1_PALETTE.blueDeep
    ctx.lineWidth = 54 * amp + 12
    ctx.beginPath()
    traceWaveEdge(4)
    ctx.stroke()

    // 3. Vibrant electric cobalt body (#2558FF / #2B5EFF)
    ctx.strokeStyle = S1_PALETTE.blue
    ctx.lineWidth = 38 * amp + 10
    ctx.beginPath()
    traceWaveEdge(-2)
    ctx.stroke()

    ctx.strokeStyle = S1_PALETTE.cobalt
    ctx.lineWidth = 24 * amp + 6
    ctx.beginPath()
    traceWaveEdge(-7)
    ctx.stroke()

    // 4. Chunky organic splash tongues bulging off the crest peaks
    for (let k = 0; k < 7; k++) {
      const idx = Math.min(pts.length - 2, Math.max(1, Math.round(((k + 0.5) / 7) * (pts.length - 1))))
      const [px, py] = pts[idx]
      const tongueLen = (34 + (k % 3) * 26) * amp
      const tongueRad = (16 + (k % 2) * 9) * (0.45 + 0.55 * amp)
      const tilt = ((k % 3) - 1) * 0.14
      ctx.save()
      ctx.translate(px + tongueLen * 0.35, py)
      ctx.rotate(tilt)
      ctx.fillStyle = k % 2 === 0 ? S1_PALETTE.cobalt : S1_PALETTE.blue
      ctx.strokeStyle = '#101322'
      ctx.lineWidth = 4.5
      ctx.beginPath()
      ctx.ellipse(0, 0, tongueLen * 0.72, tongueRad, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    // 5. Wet-ink bright specular streaks along the crest
    ctx.strokeStyle = '#7CA2FF'
    ctx.lineWidth = 11 * amp + 3
    ctx.setLineDash([74, 24, 38, 18])
    ctx.beginPath()
    traceWaveEdge(-10)
    ctx.stroke()

    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 5.5 * amp + 1.5
    ctx.setLineDash([52, 34, 24, 22])
    ctx.beginPath()
    traceWaveEdge(-14)
    ctx.stroke()
    ctx.setLineDash([])

    // 6. Aggressive elongated flying cobalt & yellow (#FFE119) droplets ahead of the wave + trailing splatters
    for (let i = 0; i < 28; i++) {
      const idx = Math.min(pts.length - 1, Math.floor(((i * 11 + 3) % 27) * (pts.length / 27)))
      const [ex, ey] = pts[idx]
      const isTrail = i >= 22
      const ahead = isTrail ? -(28 + ((i * 23) % 64)) * amp : (26 + ((i * 37) % 136)) * amp
      const dy = (((i * 43) % 48) - 24) * amp
      const r = (isTrail ? 4.5 + (i % 3) * 2.5 : 5.5 + (i % 5) * 3.4) * (0.45 + 0.55 * amp)
      const stretch = isTrail ? 1.35 : 1.7 + (i % 3) * 0.35
      const tilt = (((i * 19) % 7) - 3) * 0.08
      ctx.save()
      ctx.translate(ex + ahead, ey + dy)
      ctx.rotate(tilt)
      ctx.fillStyle = i % 4 === 0 ? S1_PALETTE.yellow : i % 3 === 0 ? S1_PALETTE.blue : S1_PALETTE.cobalt
      ctx.strokeStyle = '#101322'
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.ellipse(0, 0, r * stretch, r * 0.78, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      // Crisp tiny specular dot on larger droplets
      if (r > 7.5 && i % 4 !== 0) {
        ctx.fillStyle = S1_PALETTE.cream
        ctx.beginPath()
        ctx.arc(-r * 0.35, -r * 0.22, r * 0.24, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    ctx.restore()
  }

  ctx.restore()

  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(wsX, viewY)
  ctx.lineTo(wsX + wsW, viewY)
  ctx.stroke()
  ctx.restore()

  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(wsX, wsY, wsW, wsH, 14)
  ctx.stroke()
  ctx.restore()

  if (diagnosticsEnabled) {
    uiRects.push({ x: wsX, y: wsY, w: wsW, h: wsH, name: 's1-faction-ink-wash' })
    pushProtectedRect(wsX - 6, wsY - 6, wsW + 22, wsH + 22, 4)
  }

  return false
}

function renderShot04(shot, t, shake) {
  // Shot 04: manga-triptych (10.20 - 13.80s) — 3 EXACT-ASPECT edge-to-edge panels + Detailed Wii U Radar!
  drawDaylightPaperBackground('blue', shake)

  const localT = t - shot.cutStart
  const breath = getBreath(t, 4.4)

  drawArcadeTag(shot.arcadeTag, 64 + shake.dx, 96 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: S1_PALETTE.cobalt,
    shadowColor: S1_PALETTE.cobalt,
    tiltDeg: -1.1,
    maxW: 340,
  })
  // Razor-sharp magazine-print headline (jet-black + hard cobalt shadow!)
  drawText(shot.headline, 412 + shake.dx, 146 + shake.dy, {
    size: 56,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.cobalt,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 1120,
  })
  drawArcadeTag('MANGA 3-PANEL', 1624 + shake.dx, 96 + shake.dy, {
    bg: S1_PALETTE.yellow,
    fg: S1_PALETTE.ink,
    accent: S1_PALETTE.orange,
    shadowColor: S1_PALETTE.ink,
    tiltDeg: 1.4,
    maxW: 232,
  })
  pushProtectedRect(58, 86, 1806, 90, 4)

  // Panel 1: s1-input-menu-blue-light (1360x1360 = 1.000) -> 806x806 viewport + 32px header = 806x838!
  const p1Base = easeOutCubic(clamp(localT / 0.35))
  const p1Pop = t >= shot.panel1At ? easeOutBack(clamp((t - shot.panel1At) / 0.28), 1.35) : 0
  const p1Scale = lerp(0.95, 1, p1Base) * (1 + Math.sin(clamp(p1Pop) * Math.PI) * 0.022)
  drawComicFrame('s1-input-menu-blue-light', 64 + shake.dx, 188 + shake.dy + breath.by * 0.7, 806, 838, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    scale: p1Scale,
    borderColor: t >= shot.panel1At && t < shot.panel2At ? S1_PALETTE.cobalt : S1_PALETTE.ink,
    borderWidth: 4,
    shadowColor: S1_PALETTE.ink,
    shadowX: 9,
    shadowY: 9,
    radius: 10,
    bgFill: S1_PALETTE.paper,
    headerBar: '01 / SLASH MENU · 蓝方斜杠菜单',
    headerBg: S1_PALETTE.cobalt,
    headerFg: S1_PALETTE.cream,
    headerHeight: 32,
  })

  // Panel 2: s1-composer-blue-light (1588x382 = 4.1571) -> 958x230 viewport + 32px header = 958x262!
  const p2Active = t >= shot.panel2At - 0.1
  const p2Pop = easeOutBack(clamp((t - (shot.panel2At - 0.1)) / 0.34), 1.3)
  const p2Scale = p2Active ? lerp(0.92, 1, clamp(p2Pop, 0, 1.04)) : 0.96
  drawComicFrame('s1-composer-blue-light', 898 + shake.dx, 188 + shake.dy + breath.by * 0.5, 958, 262, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    scale: p2Scale,
    alpha: p2Active ? 1 : 0.92,
    borderColor: S1_PALETTE.ink,
    borderWidth: 4,
    shadowColor: S1_PALETTE.ink,
    shadowX: 9,
    shadowY: 9,
    radius: 10,
    bgFill: S1_PALETTE.paper,
    headerBar: '02 / 20PX COMPOSER · 蓝橙滴墨输入壳',
    headerBg: S1_PALETTE.ink,
    headerFg: S1_PALETTE.yellow,
    headerHeight: 32,
  })

  // Panel 3: s1-appearance-s1-orange (1480x1660 = 0.8916) -> 464x520 viewport + 32px header = 464x552!
  drawComicFrame('s1-appearance-s1-orange', 898 + shake.dx, 474 + shake.dy + breath.by * 0.6, 464, 552, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    scale: p2Scale,
    alpha: p2Active ? 1 : 0.92,
    borderColor: S1_PALETTE.ink,
    borderWidth: 4,
    shadowColor: S1_PALETTE.ink,
    shadowX: 9,
    shadowY: 9,
    radius: 10,
    bgFill: S1_PALETTE.paperCard,
    headerBar: '03 / 墨度与外观设置',
    headerBg: S1_PALETTE.orange,
    headerFg: S1_PALETTE.ink,
    headerHeight: 32,
  })

  // Upgraded Detailed Wii U GamePad Tactical Mini-Map (x: 1388..1856, w: 468, h: 552)
  const padEnter = easeOutBack(clamp((localT - 0.18) / 0.42), 1.2)
  drawMiniGamePadProp(1388 + shake.dx, 474 + shake.dy + breath.by * 0.8, 468, 552, shot, t, clamp(padEnter, 0, 1.04))

  return false
}

function renderShot05(shot, t, shake) {
  // Shot 05: fest-beacon (13.80 - 16.00s) — Splatfest Midnight!
  drawSplatfestMidnightBackground(t, shake, true)

  const localT = t - shot.cutStart
  const enterU = easeOutBack(clamp(localT / 0.42), 1.25)
  const breath = getBreath(t, 5.5)

  // Top glowing Splatfest neon marquee banner with AUTHENTIC dual repo squids!
  const bannerW = 688
  const bannerH = 66
  const bx = W / 2 - bannerW / 2 + shake.dx
  const by = 90 + shake.dy

  ctx.save()
  ctx.fillStyle = S1_PALETTE.nightSurface
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(bx, by, bannerW, bannerH, 14)
  ctx.fill()
  ctx.stroke()

  drawAuthenticSquid(ctx, sprites, bx + 52, by + bannerH / 2, 58, { variant: 'brand', rotation: -0.14 })
  drawAuthenticSquid(ctx, sprites, bx + bannerW - 52, by + bannerH / 2, 58, {
    variant: 'brand-blue',
    rotation: 0.14,
  })
  drawText(shot.beaconTitle, W / 2 + shake.dx, by + bannerH / 2 + 2, {
    size: 34,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 6,
    maxWidth: bannerW - 150,
  })
  ctx.restore()
  pushProtectedRect(bx - 6, by - 6, bannerW + 12, bannerH + 12, 4)

  // Exact 2.034:1 edge-to-edge S1 Hero Dark card (1400x688 -> 2.0349, ZERO dark sidebars!)
  const zoom = lerp(1.0, 1.05, easeInOutCubic(clamp(localT / 2.2)))
  drawComicFrame('s1-hero-orange-dark', 260 + shake.dx, 174 + shake.dy + breath.by, 1400, 688, {
    fit: 'cover',
    zoom,
    anchorX: 0.5,
    anchorY: 0.5,
    scale: lerp(0.93, 1, clamp(enterU, 0, 1.03)),
    doubleNeon: [S1_PALETTE.cobalt, S1_PALETTE.orange],
    borderWidth: 5,
    shadowColor: 'rgba(43, 94, 255, 0.52)',
    shadowX: 0,
    shadowY: 12,
    radius: 16,
    bgFill: S1_PALETTE.nightBg,
  })

  // Tight dual-layer authentic repo dry-brush (blue hugged +5px right behind orange, matching Hero title!)
  drawAuthenticBrush(ctx, sprites, 102 + shake.dx, 1002 + shake.dy, 770, 38, {
    variant: 'blue',
    color: S1_PALETTE.cobalt,
    progress: clamp((localT - 0.06) / 0.48),
    tiltDeg: -0.6,
  })
  drawAuthenticBrush(ctx, sprites, 102 + shake.dx, 997 + shake.dy, 770, 38, {
    variant: 'orange',
    progress: clamp(localT / 0.48),
    tiltDeg: -0.6,
  })

  // Razor-sharp midnight headline (#FFFBE7 + bold #0D0F18 outline + crisp offset neon orange hard shadow)
  drawText(shot.headline, 112 + shake.dx, 960 + shake.dy, {
    size: 74,
    weight: 900,
    color: S1_PALETTE.cream,
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 8,
    shadowColor: S1_PALETTE.orange,
    shadowX: 6,
    shadowY: 6,
    maxWidth: 1080,
  })
  pushProtectedRect(102, 878, 1060, 156, 6)

  drawArcadeTag(shot.arcadeTag, 1446 + shake.dx, 916 + shake.dy, {
    bg: S1_PALETTE.cobalt,
    fg: S1_PALETTE.cream,
    accent: S1_PALETTE.yellow,
    borderColor: S1_PALETTE.cream,
    shadowColor: S1_PALETTE.orange,
    size: 22,
    height: 48,
    maxW: 362,
  })

  return true
}

function renderShot06(shot, t, shake) {
  // Shot 06: cobalt-night (16.00 - 19.60s) — ZERO duplicate left PPT cards! Dominant edge-to-edge workspace!
  drawSplatfestMidnightBackground(t, shake, true)

  const localT = t - shot.cutStart
  const enterU = easeOutCubic(clamp(localT / 0.45))
  const breath = getBreath(t, 6.6)

  // Left clean editorial column (x: 64..616, ZERO duplicate 3-card stack!)
  const colX = 64 + shake.dx
  drawArcadeTag(shot.arcadeTag, colX, 104 + shake.dy, {
    bg: S1_PALETTE.cobalt,
    fg: S1_PALETTE.cream,
    accent: S1_PALETTE.yellow,
    borderColor: S1_PALETTE.cream,
    shadowColor: S1_PALETTE.inkDeep,
    maxW: 440,
  })

  // Bold 2-line midnight headline (#FFFBE7 + #0D0F18 outline + electric cobalt offset hard shadow)
  shot.headlineLines.forEach((line, idx) => {
    drawText(line, colX, 232 + idx * 84 + shake.dy + (1 - enterU) * 16, {
      size: 64,
      weight: 900,
      color: idx === 0 ? S1_PALETTE.cream : S1_PALETTE.yellow,
      strokeColor: S1_PALETTE.inkDeep,
      strokeWidth: 8,
      shadowColor: S1_PALETTE.cobalt,
      shadowX: 6,
      shadowY: 6,
      maxWidth: 536,
    })
  })
  // Authentic S1 dry-brush tinted electric cobalt!
  drawAuthenticBrush(ctx, sprites, colX - 8, 354 + shake.dy, 480, 36, {
    variant: 'orange',
    color: S1_PALETTE.cobalt,
    progress: enterU,
    tiltDeg: -0.8,
  })
  pushProtectedRect(colX - 6, 158, 548, 220, 6)

  // Clean 2-line editorial caption (magazine typography, NO PPT card bloat!)
  const captionLines = shot.captionLines || ['深靛底色零反相独立校色，', '电光钴蓝与暖白字阶锐利清晰。']
  captionLines.forEach((line, idx) => {
    drawText(line, colX, 434 + idx * 42 + shake.dy, {
      size: 27,
      weight: 700,
      color: '#D8E1FF',
      strokeColor: S1_PALETTE.inkDeep,
      strokeWidth: 4,
      maxWidth: 528,
    })
  })
  pushProtectedRect(colX - 4, 400, 536, 98, 4)

  // Quiet authentic S1 graphic motif in lower-left negative space (editorial poster breathing room)
  ctx.save()
  drawOrganicInkSplash(ctx, colX + 178, 722 + shake.dy, 118, S1_PALETTE.cobalt, 611, {
    outlineColor: null,
    rotation: -0.25,
    alpha: 0.24,
    droplets: 5,
  })
  drawOrganicInkSplash(ctx, colX + 336, 760 + shake.dy, 76, S1_PALETTE.orange, 619, {
    outlineColor: null,
    rotation: 0.4,
    alpha: 0.22,
    droplets: 4,
  })
  drawAuthenticSquid(ctx, sprites, colX + 220, 710 + shake.dy, 198, {
    variant: 'brand-blue',
    rotation: -0.14,
    alpha: 0.98,
  })
  ctx.restore()
  pushProtectedRect(colX + 40, 560, 410, 310, 4)

  // Right DOMINANT edge-to-edge s1-workspace-blue-dark (1210x864 with 24px headerBar -> 1210x840 = 1.4405 exact 1.44:1!)
  drawComicFrame('s1-workspace-blue-dark', 646 + shake.dx, 82 + shake.dy + breath.by, 1210, 864, {
    fit: 'cover',
    zoom: lerp(1.0, 1.03, easeInOutCubic(clamp(localT / 3.4))),
    anchorX: 0.5,
    anchorY: 0.5,
    doubleNeon: [S1_PALETTE.cobalt, S1_PALETTE.orange],
    borderWidth: 4,
    shadowColor: 'rgba(11, 11, 10, 0.85)',
    shadowX: 10,
    shadowY: 12,
    radius: 14,
    bgFill: S1_PALETTE.nightBg,
    headerBar: 'TEAM BLUE · SPLATFEST DARK WORKSPACE',
    headerBg: S1_PALETTE.cobalt,
    headerFg: S1_PALETTE.cream,
    headerHeight: 24,
  })

  // Bottom 3 sleek compact neon palette swatches cascading lit at 17.40s (y: 958..1034, h: 76!)
  const swY = 958 + shake.dy
  const swH = 76
  const swW = 576
  const swGap = 32
  shot.swatches.forEach((sw, i) => {
    const litAt = shot.swatchesAt + i * 0.14
    const lit = t >= litAt
    const litU = lit ? easeOutBack(clamp((t - litAt) / 0.3), 1.5) : 0
    const sx = 64 + i * (swW + swGap) + shake.dx
    const lift = lit ? -5 * clamp(litU, 0, 1.08) : 0

    ctx.save()
    ctx.translate(sx, swY + lift)

    ctx.fillStyle = lit ? sw.hex : S1_PALETTE.inkDeep
    ctx.globalAlpha = lit ? 0.52 : 0.8
    ctx.beginPath()
    ctx.roundRect(5, 6, swW, swH, 12)
    ctx.fill()
    ctx.globalAlpha = 1

    ctx.fillStyle = S1_PALETTE.nightSurface
    ctx.strokeStyle = lit ? S1_PALETTE.yellow : S1_PALETTE.nightBorder
    ctx.lineWidth = lit ? 4 : 2.5
    ctx.beginPath()
    ctx.roundRect(0, 0, swW, swH, 12)
    ctx.fill()
    ctx.stroke()

    // Compact color chip
    ctx.fillStyle = sw.hex
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(12, 12, 68, swH - 24, 8)
    ctx.fill()
    ctx.stroke()

    drawText(sw.hex, 98, 30, {
      size: 28,
      weight: 900,
      fontFamily: MONO_STACK,
      color: lit ? S1_PALETTE.yellow : S1_PALETTE.cream,
      baseline: 'middle',
      maxWidth: swW - 118,
    })
    drawText(`${sw.name} · ${sw.tag}`, 98, 57, {
      size: 18,
      weight: 700,
      color: '#D5DEFF',
      baseline: 'middle',
      maxWidth: swW - 118,
    })
    ctx.restore()
    pushProtectedRect(sx - 4, swY - 10, swW + 12, swH + 20, 4)
  })

  return true
}

function renderShot07(shot, t, shake) {
  // Shot 07: radar-focus (19.60 - 23.80s) — ZERO verbose PPT cards! Larger edge-to-edge Diff, Settings & Mobile!
  drawSplatfestMidnightBackground(t, shake, true)

  const localT = t - shot.cutStart
  const afterSwap = t >= shot.swapAt
  const breath = getBreath(t, 7.7)

  // Sleek compact left editorial column (x: 64..444, w: 380)
  const colX = 64 + shake.dx
  drawArcadeTag(shot.arcadeTag, colX, 96 + shake.dy, {
    bg: S1_PALETTE.orange,
    fg: S1_PALETTE.ink,
    accent: S1_PALETTE.yellow,
    borderColor: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.cobalt,
    maxW: 380,
  })

  shot.headlineLines.forEach((line, idx) => {
    drawText(line, colX, 214 + idx * 70 + shake.dy, {
      size: 48,
      weight: 900,
      color: idx === 0 ? S1_PALETTE.cream : S1_PALETTE.yellow,
      strokeColor: S1_PALETTE.inkDeep,
      strokeWidth: 7,
      shadowColor: S1_PALETTE.cobalt,
      shadowX: 5,
      shadowY: 5,
      maxWidth: 382,
    })
  })
  drawAuthenticBrush(ctx, sprites, colX - 6, 314 + shake.dy, 376, 32, {
    variant: 'orange',
    progress: clamp(localT / 0.45),
    tiltDeg: -0.7,
  })
  pushProtectedRect(colX - 6, 150, 392, 186, 6)

  // Compact 2-phase switcher pills (NO bulky 178px PPT boxes!)
  const phases = [
    {
      active: !afterSwap,
      num: '01',
      title: '深靛蓝 Diff 视图',
      meta: '#1D2133 · #121520',
      accent: S1_PALETTE.orange,
    },
    {
      active: afterSwap,
      num: '02',
      title: '弹窗 + 390px 窄屏',
      meta: '全套深靛组件响应',
      accent: S1_PALETTE.cobalt,
    },
  ]
  phases.forEach((ph, idx) => {
    const py = 374 + idx * 124 + shake.dy
    const pw = 376
    const phH = 104
    ctx.save()
    ctx.fillStyle = ph.active ? S1_PALETTE.nightSurface : 'rgba(21, 23, 34, 0.7)'
    ctx.strokeStyle = ph.active ? S1_PALETTE.yellow : S1_PALETTE.nightBorder
    ctx.lineWidth = ph.active ? 4 : 2.5
    ctx.beginPath()
    ctx.roundRect(colX, py, pw, phH, 12)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = ph.active ? ph.accent : S1_PALETTE.nightGrid
    ctx.beginPath()
    ctx.roundRect(colX + 2, py + 2, 58, phH - 4, [10, 0, 0, 10])
    ctx.fill()
    drawText(ph.num, colX + 31, py + phH / 2 + 1, {
      size: 26,
      weight: 900,
      color: ph.active && idx === 0 ? S1_PALETTE.ink : S1_PALETTE.cream,
      align: 'center',
      baseline: 'middle',
      track: false,
    })

    drawText(ph.title, colX + 76, py + 38, {
      size: 25,
      weight: 900,
      color: ph.active ? S1_PALETTE.cream : '#8F9AC2',
      baseline: 'middle',
      maxWidth: pw - 92,
    })
    drawText(ph.meta, colX + 76, py + 74, {
      size: 18,
      weight: 700,
      fontFamily: idx === 0 ? MONO_STACK : FONT_STACK,
      color: ph.active ? S1_PALETTE.yellow : '#6E789E',
      baseline: 'middle',
      maxWidth: pw - 92,
    })
    ctx.restore()
    pushProtectedRect(colX - 4, py - 4, pw + 10, phH + 10, 4)
  })

  // Compact bottom readout pill on left
  drawArcadeTag('#1D2133 · #121520 · 390PX', colX, 646 + shake.dy, {
    bg: S1_PALETTE.nightBody,
    fg: S1_PALETTE.cream,
    accent: S1_PALETTE.cobalt,
    borderColor: S1_PALETTE.cobalt,
    maxW: 376,
    height: 44,
  })

  // Right massive showcase zone (x: 474..1856)
  if (!afterSwap) {
    // 07A: HUGE exact 1.76:1 edge-to-edge s1-diff-dark (1380x784 viewport + 32px header = 1380x816!)
    drawComicFrame('s1-diff-dark', 476 + shake.dx, 92 + shake.dy + breath.by, 1380, 816, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      doubleNeon: [S1_PALETTE.cobalt, S1_PALETTE.orange],
      borderWidth: 4,
      shadowColor: S1_PALETTE.inkDeep,
      shadowX: 10,
      shadowY: 12,
      radius: 14,
      bgFill: S1_PALETTE.nightBody,
      headerBar: 'DIFF VIEW // #1D2133 HEADER & #121520 CODE BODY',
      headerBg: S1_PALETTE.orange,
      headerFg: S1_PALETTE.ink,
      headerHeight: 32,
    })

    // 3 sleek floating compact pills directly below (bright #6E9BFF sky-cobalt text for crisp 720p readability!)
    const pillY = 934 + shake.dy
    const diffPills = [
      { label: 'HEADER #1D2133', desc: '深靛标题栏零偏色', col: S1_PALETTE.cobalt, textCol: '#6E9BFF' },
      { label: 'BODY #121520', desc: '纯净暗夜代码基底', col: S1_PALETTE.orange, textCol: S1_PALETTE.orangeBright },
      { label: 'WCAG AA+', desc: '增删行高亮清晰分明', col: S1_PALETTE.yellow, textCol: S1_PALETTE.yellow },
    ]
    diffPills.forEach((item, idx) => {
      const ix = 476 + idx * 468 + shake.dx
      const iw = 444
      const ih = 86
      ctx.save()
      ctx.fillStyle = S1_PALETTE.nightSurface
      ctx.strokeStyle = item.col
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.roundRect(ix, pillY, iw, ih, 12)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = item.col
      ctx.beginPath()
      ctx.roundRect(ix + 2, pillY + 2, 10, ih - 4, [10, 0, 0, 10])
      ctx.fill()
      drawText(item.label, ix + 24, pillY + 30, {
        size: 20,
        weight: 900,
        fontFamily: MONO_STACK,
        color: item.textCol,
        baseline: 'middle',
        maxWidth: iw - 38,
      })
      drawText(item.desc, ix + 24, pillY + 62, {
        size: 19,
        weight: 700,
        color: S1_PALETTE.cream,
        baseline: 'middle',
        maxWidth: iw - 38,
      })
      ctx.restore()
      pushProtectedRect(ix - 4, pillY - 4, iw + 8, ih + 8, 4)
    })
  } else {
    // 07B: Enlarged edge-to-edge Settings Modal + Refined 390px Mobile Bezel (ZERO PPT paragraph card!)
    const swapEnter = easeOutBack(clamp((t - shot.swapAt) / 0.34), 1.2)
    const sc = lerp(0.92, 1, clamp(swapEnter, 0, 1.04))

    // Enlarged s1-model-settings-blue-dark (2240x1480 = 1.5135 -> 948x626 viewport + 32px header = 948x658!)
    drawComicFrame('s1-model-settings-blue-dark', 474 + shake.dx, 136 + shake.dy + breath.by, 948, 658, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      scale: sc,
      doubleNeon: [S1_PALETTE.cobalt, S1_PALETTE.yellow],
      borderWidth: 4,
      shadowColor: S1_PALETTE.inkDeep,
      shadowX: 10,
      shadowY: 12,
      radius: 14,
      bgFill: S1_PALETTE.nightBg,
      headerBar: 'SETTINGS & MODEL // COBALT DARK',
      headerBg: S1_PALETTE.cobalt,
      headerFg: S1_PALETTE.cream,
      headerHeight: 32,
    })

    // 3 sleek dark-indigo bordered spec tags matching Shot 07A's bottom 3 cards (cohesive, non-button look!)
    const chipY = 828 + shake.dy
    const specs07B = [
      { label: 'FOCUS #2B5EFF', desc: '电光钴蓝焦点框', col: S1_PALETTE.cobalt, textCol: '#6E9BFF' },
      { label: 'TEXT #FFFBE7', desc: '暖白高可读字阶', col: S1_PALETTE.orange, textCol: S1_PALETTE.orangeBright },
      { label: 'MOBILE 390PX', desc: '深靛窄屏贴边响应', col: S1_PALETTE.yellow, textCol: S1_PALETTE.yellow },
    ]
    specs07B.forEach((item, i) => {
      const cx = 474 + i * 324 + shake.dx
      const cw = 300
      const ch = 84
      ctx.save()
      ctx.fillStyle = S1_PALETTE.nightSurface
      ctx.strokeStyle = item.col
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.roundRect(cx, chipY, cw, ch, 12)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = item.col
      ctx.beginPath()
      ctx.roundRect(cx + 2, chipY + 2, 10, ch - 4, [10, 0, 0, 10])
      ctx.fill()
      drawText(item.label, cx + 22, chipY + 29, {
        size: 18,
        weight: 900,
        fontFamily: MONO_STACK,
        color: item.textCol,
        baseline: 'middle',
        maxWidth: cw - 34,
      })
      drawText(item.desc, cx + 22, chipY + 60, {
        size: 18,
        weight: 700,
        color: S1_PALETTE.cream,
        baseline: 'middle',
        maxWidth: cw - 34,
      })
      ctx.restore()
      pushProtectedRect(cx - 4, chipY - 4, cw + 8, ch + 8, 4)
    })

    // Refined 390px smartphone bezel framing MIDNIGHT s1-mobile-orange-dark (exact 0.4621 screen + clean bottom Home Bar!)
    const px = 1450 + shake.dx
    const py = 94 + shake.dy + breath.by * 1.1
    const pw = 406
    const ph = 926

    ctx.save()
    ctx.translate(px + pw / 2, py + ph / 2)
    ctx.scale(sc, sc)

    ctx.fillStyle = S1_PALETTE.inkDeep
    ctx.beginPath()
    ctx.roundRect(-pw / 2 + 12, -ph / 2 + 14, pw, ph, 46)
    ctx.fill()

    const chassisGrad = ctx.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2)
    chassisGrad.addColorStop(0, '#282C3C')
    chassisGrad.addColorStop(0.5, '#171923')
    chassisGrad.addColorStop(1, '#11131B')
    ctx.fillStyle = chassisGrad
    ctx.strokeStyle = S1_PALETTE.orange
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 46)
    ctx.fill()
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255, 251, 231, 0.18)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(-pw / 2 + 5, -ph / 2 + 5, pw - 10, ph - 10, 42)
    ctx.stroke()

    ctx.fillStyle = '#090A0F'
    ctx.beginPath()
    ctx.roundRect(-52, -ph / 2 + 16, 104, 16, 8)
    ctx.fill()
    ctx.fillStyle = '#252B40'
    ctx.beginPath()
    ctx.arc(32, -ph / 2 + 24, 4, 0, Math.PI * 2)
    ctx.fill()

    // Exact 0.4621 inner midnight mobile screen (378 x 818 -> ZERO cropping, cohesive Splatfest midnight!)
    const scrPad = 14
    const scrTop = 44
    const sw = pw - scrPad * 2
    const sh = 818
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-sw / 2, -ph / 2 + scrTop, sw, sh, 28)
    ctx.clip()
    drawAspectImage(images['s1-mobile-orange-dark'], -sw / 2, -ph / 2 + scrTop, sw, sh, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      bgFill: S1_PALETTE.nightBg,
    })
    ctx.restore()

    ctx.strokeStyle = 'rgba(255, 251, 231, 0.24)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(-sw / 2, -ph / 2 + scrTop, sw, sh, 28)
    ctx.stroke()

    ctx.fillStyle = 'rgba(255, 251, 231, 0.72)'
    ctx.beginPath()
    ctx.roundRect(-64, ph / 2 - 34, 128, 7, 3.5)
    ctx.fill()

    ctx.fillStyle = S1_PALETTE.yellow
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(-88, -ph / 2 - 14, 176, 28, 8)
    ctx.fill()
    ctx.stroke()
    drawText('390PX MOBILE', 0, -ph / 2 + 1, {
      size: 15,
      weight: 900,
      color: S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      track: false,
    })
    ctx.restore()

    if (diagnosticsEnabled) {
      uiRects.push({ x: px, y: py, w: pw, h: ph, name: 's1-mobile-orange-dark' })
      pushProtectedRect(px - 8, py - 18, pw + 24, ph + 34, 4)
    }
  }

  return true
}

function renderShot08(shot, t, shake) {
  // Shot 08: plaza-finale (23.80 - 30.00s, 100% STATIC pixel-identical for t >= 27.50s)
  drawFinaleSplitBackground(t, shake)

  const localT = t - shot.cutStart
  const enterU = easeOutCubic(clamp(localT / 0.5))
  const breath = getBreath(t, 8.8)

  // 1. Top-Left brand title with AUTHENTIC s1-brand-squid.svg + razor-sharp magazine-print lettering!
  const brandX = 64 + shake.dx
  drawAuthenticSquid(ctx, sprites, brandX + 42, 146 + shake.dy, 88, { variant: 'brand', rotation: -0.12 })
  drawText(shot.brandTitle, brandX + 96, 152 + shake.dy, {
    size: 62,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.orange,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 720,
  })
  drawText(shot.headline, brandX + 96, 206 + shake.dy, {
    size: 30,
    weight: 900,
    color: S1_PALETTE.ink,
    maxWidth: 680,
  })
  pushProtectedRect(brandX - 4, 86, 780, 146, 4)

  // 2. Top-Right crisp white install card
  const icX = 1094 + shake.dx
  const icY = 88 + shake.dy
  const icW = 762
  const icH = 142
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(icX + 9, icY + 9, icW, icH, 14)
  ctx.fill()

  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.roundRect(icX, icY, icW, icH, 14)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = S1_PALETTE.orange
  ctx.beginPath()
  ctx.roundRect(icX + 2, icY + 2, icW * 0.5, 12, [10, 0, 0, 0])
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.cobalt
  ctx.beginPath()
  ctx.roundRect(icX + icW * 0.5, icY + 2, icW * 0.5 - 2, 12, [0, 10, 0, 0])
  ctx.fill()

  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(icX + 22, icY + 28, icW - 44, 56, 10)
  ctx.fill()
  drawText(`$ ${INSTALL_CMD}`, icX + 42, icY + 58, {
    size: 27,
    weight: 900,
    fontFamily: MONO_STACK,
    color: S1_PALETTE.yellow,
    baseline: 'middle',
    maxWidth: icW - 84,
  })
  drawText(REPO_URL, icX + 26, icY + 114, {
    size: 20,
    weight: 900,
    color: '#2B3042',
    baseline: 'middle',
    maxWidth: icW - 240,
  })
  drawText('SPLATOON 1 & 2', icX + icW - 26, icY + 114, {
    size: 18,
    weight: 900,
    color: S1_PALETTE.cobalt,
    align: 'right',
    baseline: 'middle',
  })
  ctx.restore()
  pushProtectedRect(icX - 4, icY - 4, icW + 18, icH + 18, 4)

  // 3. Center diagonal hero confrontation — EXACT 1.44:1 edge-to-edge frames (800x556 viewport + 32px header = 800x588!)
  // Wide 192px center gap (864..1056) guarantees ZERO occlusion of right sidebar text (`大电池鲶鱼尚兴塔 Hero`)!
  const slide = (1 - enterU) * 44
  drawComicFrame('s1-workspace-orange-light', 64 - slide + shake.dx, 254 + shake.dy + breath.by, 800, 588, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    tiltDeg: -1.1,
    borderColor: S1_PALETTE.ink,
    borderWidth: 5,
    shadowColor: S1_PALETTE.ink,
    shadowX: 10,
    shadowY: 12,
    radius: 14,
    bgFill: S1_PALETTE.paper,
    headerBar: 'TEAM ORANGE · 尚兴白昼',
    headerBg: S1_PALETTE.orange,
    headerFg: S1_PALETTE.ink,
    headerAlign: 'left',
    headerHeight: 32,
  })

  drawComicFrame('s1-workspace-blue-dark', 1056 + slide + shake.dx, 254 + shake.dy - breath.by, 800, 588, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    tiltDeg: 1.1,
    doubleNeon: [S1_PALETTE.cobalt, S1_PALETTE.yellow],
    borderWidth: 4.5,
    shadowColor: S1_PALETTE.inkDeep,
    shadowX: 10,
    shadowY: 12,
    radius: 14,
    bgFill: S1_PALETTE.nightBg,
    headerBar: 'TEAM BLUE · 午夜祭典',
    headerBg: S1_PALETTE.cobalt,
    headerFg: S1_PALETTE.cream,
    headerAlign: 'right',
    headerHeight: 32,
  })

  // Crisp ~82%-sized multi-layered 01 Zapfish Lightning Emblem nestled cleanly inside the 192px center gap!
  const badgeCX = W / 2 + shake.dx
  const badgeCY = 546 + shake.dy + breath.by * 0.5
  const badgeScale = easeOutBack(clamp((localT - 0.15) / 0.4), 1.45) * 0.82
  ctx.save()
  ctx.translate(badgeCX, badgeCY)
  ctx.scale(badgeScale, badgeScale)
  ctx.rotate((-5.5 * Math.PI) / 180)

  ctx.beginPath()
  const spikes = 16
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2
    const r = i % 2 === 0 ? (i % 4 === 0 ? 106 : 86) : 58
    const px = Math.cos(a) * r
    const py = Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = S1_PALETTE.orange
  ctx.strokeStyle = S1_PALETTE.inkDeep
  ctx.lineWidth = 8
  ctx.lineJoin = 'miter'
  ctx.fill()
  ctx.stroke()

  ctx.beginPath()
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.13
    const r = i % 2 === 0 ? 86 : 52
    const px = Math.cos(a) * r
    const py = Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = S1_PALETTE.yellow
  ctx.strokeStyle = S1_PALETTE.inkDeep
  ctx.lineWidth = 4.5
  ctx.fill()
  ctx.stroke()

  drawZapfishBolt(ctx, -74, -74, -36, -30, 801, { segments: 4, jitter: 9, width: 6.5, outline: true })
  drawZapfishBolt(ctx, 36, 30, 76, 74, 809, { segments: 4, jitter: 9, width: 6.5, outline: true })

  ctx.fillStyle = S1_PALETTE.inkDeep
  ctx.strokeStyle = S1_PALETTE.cream
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(-54, -44, 108, 88, 12)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = S1_PALETTE.orange
  ctx.fillRect(-42, 22, 41, 10)
  ctx.fillStyle = S1_PALETTE.cobalt
  ctx.fillRect(1, 22, 41, 10)
  ctx.fillStyle = S1_PALETTE.yellow
  ctx.fillRect(-2, 20, 4, 14)

  drawText('01', 0, -6, {
    size: 54,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 7,
    shadowColor: S1_PALETTE.orange,
    shadowX: 3,
    shadowY: 3,
    track: true,
  })
  ctx.restore()
  pushProtectedRect(badgeCX - 94, badgeCY - 94, 188, 188, 4)

  // 4. Upgraded Splatoon 1 Judd-Style Jagged Ink-Wave Turf War Settlement Bar (y: 880..1032, strictly <= 1048!)
  const barX = 64 + shake.dx
  const barY = 880 + shake.dy
  const barW = 1792
  const barH = 152
  const orangeShare = getS1TurfOrangeShare(t)
  const locked = t >= shot.turfLockAt
  const lockPop = locked ? easeOutBack(clamp((t - shot.turfLockAt) / 0.35), 1.55) : 0
  const oPct = (orangeShare * 100).toFixed(1)
  const bPct = ((1 - orangeShare) * 100).toFixed(1)
  const oPts = locked ? 1500 : Math.round(orangeShare * 3000)
  const bPts = locked ? 1500 : 3000 - oPts

  ctx.save()
  ctx.fillStyle = S1_PALETTE.inkDeep
  ctx.beginPath()
  ctx.roundRect(barX + 8, barY + 8, barW, barH, 16)
  ctx.fill()

  ctx.fillStyle = S1_PALETTE.ink
  ctx.strokeStyle = locked ? S1_PALETTE.yellow : S1_PALETTE.cream
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW, barH, 16)
  ctx.fill()
  ctx.stroke()

  const inX = barX + 20
  const inY = barY + 66
  const inW = barW - 40
  const inH = 68
  const splitX = inX + inW * orangeShare
  const wavePhase = locked ? 0 : (t - shot.turfFightStart) * 8

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(inX, inY, inW, inH, 10)
  ctx.clip()

  // Rich orange left turf fill + subtle screen-print diagonal sheen
  const oBarGrad = ctx.createLinearGradient(inX, inY, inX, inY + inH)
  oBarGrad.addColorStop(0, '#FFA336')
  oBarGrad.addColorStop(0.42, S1_PALETTE.orange)
  oBarGrad.addColorStop(1, '#D65A00')
  ctx.fillStyle = oBarGrad
  ctx.fillRect(inX, inY, splitX - inX + 84, inH)

  // Judd-style dramatic organic undulating ink-wave clash seam visibly flowing around & behind VS medallion!
  const waveSteps = 28
  const wavePts = []
  for (let i = 0; i <= waveSteps; i++) {
    const u = i / waveSteps
    const wy = inY + u * inH
    const waveCrest = Math.sin(u * Math.PI * 3.5 + wavePhase + 0.5) * 28 + Math.cos(u * Math.PI * 7.5 - wavePhase * 0.6) * 11
    const slantBias = (0.5 - u) * 34
    wavePts.push([splitX + waveCrest + slantBias, wy])
  }

  // Rich cobalt right turf fill along organic ink-wave seam
  const bBarGrad = ctx.createLinearGradient(inX, inY, inX, inY + inH)
  bBarGrad.addColorStop(0, '#4C7BFF')
  bBarGrad.addColorStop(0.45, S1_PALETTE.cobalt)
  bBarGrad.addColorStop(1, S1_PALETTE.blueDeep)
  ctx.fillStyle = bBarGrad
  ctx.beginPath()
  ctx.moveTo(wavePts[0][0], wavePts[0][1])
  for (let i = 1; i < wavePts.length; i++) ctx.lineTo(wavePts[i][0], wavePts[i][1])
  ctx.lineTo(inX + inW, inY + inH)
  ctx.lineTo(inX + inW, inY)
  ctx.closePath()
  ctx.fill()

  // Glossy liquid upper specular strip across the Judd ink bar
  ctx.fillStyle = 'rgba(255, 251, 231, 0.24)'
  ctx.fillRect(inX, inY + 5, inW, 13)

  // Subtle diagonal turf speed stripes
  ctx.fillStyle = 'rgba(20, 22, 31, 0.1)'
  for (let sx = inX - 40; sx < inX + inW + 40; sx += 44) {
    ctx.beginPath()
    ctx.moveTo(sx, inY)
    ctx.lineTo(sx + 14, inY)
    ctx.lineTo(sx - 6, inY + inH)
    ctx.lineTo(sx - 20, inY + inH)
    ctx.closePath()
    ctx.fill()
  }

  // Organic ink splatter crests flanking the Judd clash seam (visible cleanly outside VS medallion!)
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const dy = inY + ((i + 0.5) / 8) * inH
    const dx = splitX + side * (44 + (i % 3) * 16)
    ctx.fillStyle = side < 0 ? S1_PALETTE.cobalt : S1_PALETTE.orange
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(dx, dy, 9, 5, side * 0.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // Glowing black-outlined yellow electric ink-wave clash seam!
  ctx.beginPath()
  ctx.moveTo(wavePts[0][0], wavePts[0][1])
  for (let i = 1; i < wavePts.length; i++) ctx.lineTo(wavePts[i][0], wavePts[i][1])
  ctx.strokeStyle = S1_PALETTE.inkDeep
  ctx.lineWidth = 11
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.restore()

  ctx.strokeStyle = S1_PALETTE.cream
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(inX, inY, inW, inH, 10)
  ctx.stroke()

  // Readout texts on top row of settlement bar
  drawText(`ORANGE ${oPct}% · ${oPts}p`, inX + 12, barY + 32, {
    size: 30,
    weight: 900,
    color: S1_PALETTE.orangeBright,
    baseline: 'middle',
    maxWidth: 580,
  })
  drawText(`${bPts}p · ${bPct}% BLUE`, inX + inW - 12, barY + 32, {
    size: 30,
    weight: 900,
    color: S1_PALETTE.blueBright,
    align: 'right',
    baseline: 'middle',
    maxWidth: 580,
  })

  // Electric VS spark medallion sitting squarely at the clash point!
  ctx.save()
  ctx.translate(splitX, inY + inH / 2)
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const r = i % 2 === 0 ? 32 : 20
    const px = Math.cos(a) * r
    const py = Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = S1_PALETTE.inkDeep
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 3
  ctx.fill()
  ctx.stroke()
  drawText('VS', 0, 1, {
    size: 24,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    track: false,
  })
  ctx.restore()

  // Official dual-generation stamp: S1 & S2 双世代支持
  const stampScale = locked ? lerp(0.84, 1, clamp(lockPop, 0, 1.06)) : 0.92
  ctx.save()
  ctx.translate(W / 2 + shake.dx, barY + 28)
  ctx.scale(stampScale, stampScale)
  const stW = 320
  const stH = 42
  ctx.fillStyle = S1_PALETTE.yellow
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(-stW / 2, -stH / 2, stW, stH, 10)
  ctx.fill()
  ctx.stroke()
  drawText(shot.dualGenBadge, 0, 2, {
    size: 22,
    weight: 900,
    color: S1_PALETTE.ink,
    align: 'center',
    baseline: 'middle',
    maxWidth: stW - 24,
  })
  ctx.restore()

  ctx.restore()
  pushProtectedRect(barX - 4, barY - 6, barW + 18, barH + 18, 4)

  return false
}

function renderShotScene(shot, t, shake, includeHUD) {
  let dark = shot.mode === 'dark'
  switch (shot.id) {
    case 1:
      dark = renderShot01(shot, t, shake)
      break
    case 2:
      dark = renderShot02(shot, t, shake)
      break
    case 3:
      dark = renderShot03(shot, t, shake)
      break
    case 4:
      dark = renderShot04(shot, t, shake)
      break
    case 5:
      dark = renderShot05(shot, t, shake)
      break
    case 6:
      dark = renderShot06(shot, t, shake)
      break
    case 7:
      dark = renderShot07(shot, t, shake)
      break
    default:
      dark = renderShot08(shot, t, shake)
      break
  }

  if (includeHUD) {
    drawTopScoreboardHUD(shot, t, dark)
  }
  return dark
}

// ---------------- Synchronous Deterministic Render Entry ----------------

function ensureCanvasResolution() {
  const dpr = window.devicePixelRatio || 1
  const cssW = Math.max(320, Math.min(window.innerWidth || 1280, ((window.innerHeight || 720) * 16) / 9))
  const targetW = Math.round(cssW * dpr)
  const targetH = Math.round((cssW * 9 * dpr) / 16)
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW
    canvas.height = targetH
  }
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
}

function renderFrame(rawTime) {
  const requestedT = Number.isFinite(rawTime) ? Math.max(0, Math.min(DURATION, rawTime)) : 0
  // Clamp rendering time strictly to STATIC_HOLD_START (27.50s) so [27.50, 30.00] is pixel-identical!
  const t = requestedT >= STATIC_HOLD_START ? STATIC_HOLD_START : Math.min(DURATION - 1e-5, requestedT)

  const activeShot = getS1ShotAt(t)
  const activeTransition = getS1ActiveTransition(t)
  const shake = getS1TransitionShake(activeTransition, activeTransition?.progress ?? 0, t)
  const transitionCoversHUD = Boolean(activeTransition?.hasFullCover || activeTransition?.hasClipReveal)

  ensureCanvasResolution()

  protectedRects = []
  uiRects = []
  textBoxes = []
  safeAreaViolations = []
  textOverflowCount = 0
  diagnosticsEnabled = true

  let dark = activeShot.mode === 'dark'

  if (activeTransition?.hasClipReveal) {
    const fromShot = getS1ShotById(activeTransition.fromShot, t) ?? activeShot
    const toShot = getS1ShotById(activeTransition.toShot, t) ?? activeShot
    const chargerSplit = getChargerSplitOffset(activeTransition, activeTransition.progress)

    if (chargerSplit && chargerSplit.shift > 0.5) {
      // Genuine diagonal split-offset of outgoing frame on both sides of the Splat Charger plasma laser!
      diagnosticsEnabled = false
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.save()
        ctx.translate(W * 0.5, H * 0.5)
        ctx.rotate(chargerSplit.angleRad)
        ctx.beginPath()
        if (side < 0) ctx.rect(-W * 1.5, -H * 1.5, W * 3, H * 1.5)
        else ctx.rect(-W * 1.5, 0, W * 3, H * 1.5)
        ctx.restore()
        ctx.clip()
        ctx.translate(side * chargerSplit.nx * chargerSplit.shift, side * chargerSplit.ny * chargerSplit.shift)
        dark = renderShotScene(fromShot, t, shake, true)
        ctx.restore()
      }
      diagnosticsEnabled = true
    } else {
      dark = renderShotScene(fromShot, t, shake, true)
    }

    ctx.save()
    const clipped = applyS1TransitionClip(ctx, activeTransition, activeTransition.progress, W, H)
    if (clipped) {
      dark = renderShotScene(toShot, t, shake, true)
    }
    ctx.restore()
  } else {
    dark = renderShotScene(activeShot, t, shake, transitionCoversHUD)
  }

  // Safe deterministic decorative ink particles (skipped in static finale [27.50, 30.00] and during full-cover transitions)
  let particles = { drawn: 0, rejected: 0, overlaps: 0 }
  if (requestedT < STATIC_HOLD_START && !activeTransition?.hasFullCover) {
    const pPrimary = activeShot.team === 'blue' ? S1_PALETTE.cobalt : S1_PALETTE.orange
    const pSecondary = activeShot.team === 'blue' ? S1_PALETTE.orange : S1_PALETTE.cobalt
    particles = drawAmbientS1Particles(ctx, t, activeShot.localTime, W, H, protectedRects, dark, pPrimary, pSecondary)
  }

  let transitionDiag = { active: false, type: null, fullCover: false, clipReveal: false }
  if (activeTransition) {
    transitionDiag = renderS1Transition(ctx, activeTransition, activeTransition.progress, W, H, sprites)
  }

  if (!transitionCoversHUD) {
    drawTopScoreboardHUD(activeShot, t, dark)
  }

  const reportedSafeViolations = transitionDiag.fullCover ? [] : safeAreaViolations

  lastDiagnostics = {
    t: requestedT,
    shotId: activeShot.id,
    inTransition: Boolean(transitionDiag.active),
    transitionType: transitionDiag.active ? transitionDiag.type : null,
    textOverflowCount: transitionDiag.fullCover ? 0 : textOverflowCount,
    safeAreaViolations: reportedSafeViolations,
    safeAreaViolationCount: reportedSafeViolations.length,
    protectedRects,
    particleOverlaps: particles.overlaps,
    layoutPreset: activeShot.layoutPreset,
    transition: transitionDiag,
    uiRects,
    textBoxes,
    particles,
    safeArea: SAFE_AREA,
  }
  return lastDiagnostics
}

window.setPromoTime = (t) => renderFrame(t)
window.renderAt = (t) => renderFrame(t)
window.getPromoDiagnostics = () => lastDiagnostics

// Render initial deterministic frame before signaling readiness
window.setPromoTime(0)
window.__PROMO_READY__ = true

// Interactive preview controls (disabled cleanly when ?capture=1)
if (!capture) {
  const seek = document.querySelector('#seek')
  const timeOut = document.querySelector('#time')
  const shotOut = document.querySelector('#shot-label')
  const playBtn = document.querySelector('#play')
  let playing = false
  let origin = 0

  const syncUI = (t, diag) => {
    if (seek) seek.value = String(t)
    if (timeOut) timeOut.value = `${t.toFixed(2)} / ${DURATION.toFixed(2)}`
    if (shotOut && diag) {
      const txTag = diag.inTransition ? ` [${diag.transitionType}]` : ''
      shotOut.value = `0${diag.shotId} · ${diag.layoutPreset}${txTag}`
    }
  }

  const jumpTo = (t) => {
    playing = false
    const diag = window.setPromoTime(t)
    syncUI(t, diag)
  }

  if (playBtn) {
    playBtn.onclick = () => {
      playing = !playing
      origin = performance.now() - Number(seek?.value ?? 0) * 1000
    }
  }
  if (seek) {
    seek.oninput = () => jumpTo(Number(seek.value))
  }
  for (const btn of document.querySelectorAll('.shot-btn')) {
    btn.onclick = () => jumpTo(Number(btn.dataset.seek))
  }

  const tick = (now) => {
    if (playing) {
      const t = ((now - origin) / 1000) % DURATION
      const diag = window.setPromoTime(t)
      syncUI(t, diag)
    }
    requestAnimationFrame(tick)
  }
  syncUI(0, lastDiagnostics)
  requestAnimationFrame(tick)
}
