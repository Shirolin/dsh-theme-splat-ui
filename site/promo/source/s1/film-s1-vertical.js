// Deterministic 1080x1440 (3:4) vertical Canvas 2D renderer for the Splatoon 1 (Inkopolis Plaza 2015) promo.
// Uses 100% authentic repo SVG squids, brushes, boot gauge, and organic ink splashes.
// Zero Math.random(); zero Date.now()/requestAnimationFrame in ?capture=1 mode.

import {
  DURATION,
  FPS,
  getS1ActiveTransition,
  getS1ShotAt,
  getS1ShotById,
  getS1TurfOrangeShare,
  S1_ASSET_KEYS,
  S1_PALETTE,
  S1_SHOTS,
  S1_TRANSITION_WINDOWS,
  STATIC_HOLD_START,
  TOTAL_FRAMES,
} from './s1-copy.js'
import {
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
} from './s1-transitions.js'
import { applyS1VerticalTransitionClip, renderS1VerticalTransition } from './s1-vertical-transitions.js'

const W = 1080
const H = 1440
const SAFE_AREA = [40, 44, 1040, 1396]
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
    // Graceful fallback when assets are not generated yet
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
    shadowX = 9,
    shadowY = 9,
    radius = 12,
    bgFill = S1_PALETTE.paperCard,
    headerBar = null,
    headerBg = S1_PALETTE.ink,
    headerFg = S1_PALETTE.yellow,
    headerAlign = 'left',
    headerHeight = 30,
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
    const textX = headerAlign === 'right' ? w / 2 - 16 : headerAlign === 'center' ? 0 : -w / 2 + 16
    drawText(headerBar, textX, -h / 2 + barH / 2 + 1, {
      size: 14,
      weight: 900,
      color: headerFg,
      align: headerAlign,
      baseline: 'middle',
      maxWidth: w - 32,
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

// ---------------- Stage Backgrounds ----------------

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
  ctx.lineTo(360, -24)
  ctx.lineTo(220, 260)
  ctx.lineTo(-24, 340)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = rightPatch
  ctx.beginPath()
  ctx.moveTo(W + 24, H + 24)
  ctx.lineTo(W - 380, H + 24)
  ctx.lineTo(W - 240, H - 260)
  ctx.lineTo(W + 24, H - 340)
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

  const sweepA = Math.sin(t * 1.4) * 0.1
  const sweepB = Math.cos(t * 1.2 + 0.8) * 0.1

  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.save()
  ctx.translate(150, -40)
  ctx.rotate(0.24 + sweepA)
  const oGrad = ctx.createLinearGradient(0, 0, 0, 1480)
  oGrad.addColorStop(0, 'rgba(255, 132, 20, 0.24)')
  oGrad.addColorStop(0.65, 'rgba(255, 132, 20, 0.05)')
  oGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
  ctx.fillStyle = oGrad
  ctx.beginPath()
  ctx.moveTo(-36, 0)
  ctx.lineTo(36, 0)
  ctx.lineTo(320, 1480)
  ctx.lineTo(-320, 1480)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(W - 150, -40)
  ctx.rotate(-0.24 + sweepB)
  const bGrad = ctx.createLinearGradient(0, 0, 0, 1480)
  bGrad.addColorStop(0, 'rgba(43, 94, 255, 0.28)')
  bGrad.addColorStop(0.65, 'rgba(43, 94, 255, 0.06)')
  bGrad.addColorStop(1, 'rgba(43, 94, 255, 0)')
  ctx.fillStyle = bGrad
  ctx.beginPath()
  ctx.moveTo(-36, 0)
  ctx.lineTo(36, 0)
  ctx.lineTo(340, 1480)
  ctx.lineTo(-340, 1480)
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
  // Portrait upper/lower diagonal split: upper warm paper daylight, lower Splatfest midnight!
  const leftY = 820
  const rightY = 706

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-30, -30)
  ctx.lineTo(W + 30, -30)
  ctx.lineTo(W + 30, rightY)
  ctx.lineTo(-30, leftY)
  ctx.closePath()
  ctx.clip()
  drawDaylightPaperBackground('orange', shake)
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-30, leftY)
  ctx.lineTo(W + 30, rightY)
  ctx.lineTo(W + 30, H + 30)
  ctx.lineTo(-30, H + 30)
  ctx.closePath()
  ctx.clip()
  drawSplatfestMidnightBackground(t, shake, false)
  ctx.restore()

  ctx.save()
  ctx.translate(shake.dx, shake.dy)
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.moveTo(-20, leftY)
  ctx.lineTo(W + 20, rightY)
  ctx.stroke()

  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-20, leftY)
  ctx.lineTo(W + 20, rightY)
  ctx.stroke()
  ctx.restore()
}

// ---------------- Ultra-Slim Top Turf War Live Scoreboard HUD (y=44..84) ----------------

function drawTopScoreboardHUD(shot, t, dark) {
  const x0 = 46
  const x1 = 1034
  const y = 46
  const h = 36
  const orangeShare = getS1TurfOrangeShare(t)
  const orangePct = (orangeShare * 100).toFixed(1)
  const bluePct = ((1 - orangeShare) * 100).toFixed(1)

  const remaining = Math.max(0, Math.ceil((1 - clamp(t / 26.8)) * 30))
  const timerStr = `0:${String(remaining).padStart(2, '0')}`

  ctx.save()

  const sideW = 196
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(x0, y, sideW, h, 7)
  ctx.fill()
  ctx.strokeStyle = dark ? S1_PALETTE.orange : S1_PALETTE.ink
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = S1_PALETTE.orange
  ctx.beginPath()
  ctx.arc(x0 + 18, y + h / 2, 6.5, 0, Math.PI * 2)
  ctx.fill()
  drawText(`ORANGE ${orangePct}%`, x0 + 32, y + h / 2 + 1, {
    size: 16,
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
  ctx.arc(rightX + sideW - 18, y + h / 2, 6.5, 0, Math.PI * 2)
  ctx.fill()
  drawText(`${bluePct}% BLUE`, rightX + sideW - 32, y + h / 2 + 1, {
    size: 16,
    weight: 900,
    color: S1_PALETTE.cream,
    align: 'right',
    baseline: 'middle',
  })

  const barX = x0 + sideW + 10
  const barW = rightX - 10 - barX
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

  const timerW = 122
  const timerX = W / 2 - timerW / 2
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(timerX, y, timerW, h, 8)
  ctx.fill()
  ctx.strokeStyle = remaining === 0 ? S1_PALETTE.yellow : dark ? S1_PALETTE.cream : S1_PALETTE.orange
  ctx.lineWidth = 2.5
  ctx.stroke()
  drawText(remaining === 0 ? '0:00' : timerStr, W / 2 - 19, y + h / 2 + 1, {
    size: 18,
    weight: 900,
    color: remaining <= 5 ? S1_PALETTE.yellow : S1_PALETTE.cream,
    align: 'center',
    baseline: 'middle',
  })
  drawText(shot.code, W / 2 + 31, y + h / 2 + 1, {
    size: 13,
    weight: 900,
    color: S1_PALETTE.orange,
    align: 'center',
    baseline: 'middle',
  })

  ctx.restore()
  pushProtectedRect(x0 - 4, y - 2, x1 - x0 + 8, h + 8, 4)
}

// ---------------- Shot 04 Prop: Detailed Wii U GamePad Inkopolis Radar ----------------

function drawMiniGamePadProp(x, y, w, h, shot, t, enter) {
  const cx = x + w / 2
  const cy = y + h / 2
  const s = lerp(0.86, 1, enter)

  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(s, s)

  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 8, -h / 2 + 8, w, h, 26)
  ctx.fill()

  const shellGrad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
  shellGrad.addColorStop(0, '#232632')
  shellGrad.addColorStop(0.5, '#181A22')
  shellGrad.addColorStop(1, '#12141B')
  ctx.fillStyle = shellGrad
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, 26)
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 251, 231, 0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 22)
  ctx.stroke()

  ctx.fillStyle = '#3DDC84'
  ctx.beginPath()
  ctx.arc(-w / 2 + 32, -h / 2 + 22, 4.5, 0, Math.PI * 2)
  ctx.fill()
  drawText('WII U · INKOPOLIS RADAR', 6, -h / 2 + 22, {
    size: 13,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    track: false,
  })

  const scrX = -w / 2 + 18
  const scrY = -h / 2 + 40
  const scrW = w - 36
  const scrH = h - 118
  const mapCX = scrX + scrW * 0.5
  const mapCY = scrY + scrH * 0.5

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(scrX, scrY, scrW, scrH, 10)
  ctx.fillStyle = '#0F1320'
  ctx.fill()
  ctx.clip()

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

  const traceStageMap = () => {
    const mw = scrW * 0.82
    const mh = scrH * 0.84
    const xL = mapCX - mw * 0.5
    const xR = mapCX + mw * 0.5
    const yT = mapCY - mh * 0.5
    const yB = mapCY + mh * 0.5
    ctx.beginPath()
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

  ctx.fillStyle = '#28314E'
  ctx.fillRect(mapCX - scrW * 0.34, mapCY - 18, scrW * 0.68, 36)
  ctx.fillStyle = '#181E30'
  ctx.fillRect(mapCX - 26, mapCY - 18, 52, 36)

  drawTintedSplash(ctx, sprites, mapCX - 48, scrY + scrH * 0.32, 210, S1_PALETTE.cobalt, {
    variant: 'lime',
    rotation: 0.4,
    alpha: 0.9,
  })
  drawTintedSplash(ctx, sprites, mapCX + 60, scrY + scrH * 0.38, 160, S1_PALETTE.cobalt, {
    variant: 'pink',
    rotation: -0.6,
    alpha: 0.85,
  })
  drawTintedSplash(ctx, sprites, mapCX + 46, scrY + scrH * 0.69, 195, S1_PALETTE.orange, {
    variant: 'pink',
    rotation: 2.4,
    alpha: 0.9,
  })
  drawTintedSplash(ctx, sprites, mapCX - 52, scrY + scrH * 0.64, 145, S1_PALETTE.orange, {
    variant: 'lime',
    rotation: -1.3,
    alpha: 0.84,
  })

  ctx.strokeStyle = 'rgba(255, 251, 231, 0.22)'
  ctx.lineWidth = 2
  for (const side of [-1, 1]) {
    const rx = mapCX + side * (scrW * 0.26)
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath()
      ctx.moveTo(rx - 9, mapCY + k * 8)
      ctx.lineTo(rx + 9, mapCY + k * 8)
      ctx.stroke()
    }
  }
  ctx.restore()

  traceStageMap()
  ctx.strokeStyle = '#5D70A8'
  ctx.lineWidth = 2.5
  ctx.stroke()

  for (const [sy, col] of [
    [scrY + scrH * 0.13, S1_PALETTE.cobalt],
    [scrY + scrH * 0.87, S1_PALETTE.orange],
  ]) {
    ctx.fillStyle = S1_PALETTE.ink
    ctx.strokeStyle = col
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(mapCX - 20, sy - 8, 40, 16, 4)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = S1_PALETTE.cream
    ctx.beginPath()
    ctx.arc(mapCX, sy, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.save()
  ctx.translate(mapCX, mapCY)
  ctx.rotate(Math.PI / 4)
  ctx.fillStyle = S1_PALETTE.ink
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 2
  ctx.fillRect(-9, -9, 18, 18)
  ctx.strokeRect(-9, -9, 18, 18)
  ctx.restore()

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
    ctx.fillStyle = S1_PALETTE.cobalt
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(mapCX + ux * scrW, mapCY + uy * scrH, 5.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  for (const [ux, uy] of orangePlayers) {
    ctx.fillStyle = S1_PALETTE.orange
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(mapCX + ux * scrW, mapCY + uy * scrH, 5.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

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
  ctx.arc(tx, ty, 18 * pulse, 0, Math.PI * 2)
  ctx.stroke()
  drawAuthenticSquid(ctx, sprites, tx, ty, 34, { variant: 'boot' })

  ctx.fillStyle = 'rgba(13, 15, 24, 0.78)'
  ctx.beginPath()
  ctx.roundRect(scrX + 10, scrY + scrH - 26, 124, 18, 4)
  ctx.fill()
  drawText('SUPER JUMP READY', scrX + 72, scrY + scrH - 17, {
    size: 10,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    track: false,
  })

  ctx.restore()

  ctx.strokeStyle = S1_PALETTE.cobalt
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(scrX, scrY, scrW, scrH, 10)
  ctx.stroke()

  const ctrlY = h / 2 - 40
  ctx.fillStyle = '#323644'
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(-w / 2 + 54, ctrlY, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(w / 2 - 54, ctrlY, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  const dx = -w / 2 + 112
  ctx.fillStyle = '#4B5063'
  ctx.fillRect(dx - 13, ctrlY - 4.5, 26, 9)
  ctx.fillRect(dx - 4.5, ctrlY - 13, 9, 26)

  ctx.fillStyle = S1_PALETTE.cobalt
  ctx.beginPath()
  ctx.arc(0, ctrlY, 9.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.cream
  ctx.beginPath()
  ctx.arc(0, ctrlY, 4, 0, Math.PI * 2)
  ctx.fill()

  const ax = w / 2 - 112
  for (const [ox, oy, col] of [
    [0, -11, S1_PALETTE.orange],
    [11, 0, S1_PALETTE.cobalt],
    [0, 11, S1_PALETTE.yellow],
    [-11, 0, S1_PALETTE.cream],
  ]) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(ax + ox, ctrlY + oy, 4.2, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
  pushProtectedRect(x - 4, y - 4, w + 16, h + 16, 4)
}

function drawArcadeCursor(x, y, opts = {}) {
  const { scale = 1, accent = S1_PALETTE.orange } = opts
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  ctx.fillStyle = 'rgba(20, 22, 31, 0.36)'
  ctx.beginPath()
  ctx.moveTo(4, 5)
  ctx.lineTo(4, 39)
  ctx.lineTo(13, 30)
  ctx.lineTo(20, 43)
  ctx.lineTo(26, 39)
  ctx.lineTo(19, 26)
  ctx.lineTo(32, 26)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = S1_PALETTE.cream
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 3.2
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 34)
  ctx.lineTo(9, 25)
  ctx.lineTo(16, 38)
  ctx.lineTo(22, 34)
  ctx.lineTo(15, 22)
  ctx.lineTo(28, 22)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.arc(8, 15, 3.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

// ---------------- 8 Vertical-Native Splatoon 1 Shot Renderers (1080x1440) ----------------

function renderShot01(shot, t, shake) {
  // Shot 01: clapper-open (0.00 - 2.60s)
  drawDaylightPaperBackground('orange', shake)

  const afterClapper = clamp((t - 0.34) / 0.45)
  const heroEnter = easeOutBack(afterClapper, 1.1)
  const breath = getBreath(t, 1.1)
  const zoom = lerp(1.0, 1.05, easeInOutCubic(clamp((t - 0.35) / 2.25)))

  drawArcadeTag(shot.arcadeTag, 52 + shake.dx, 108 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: S1_PALETTE.orange,
    shadowColor: S1_PALETTE.orange,
    tiltDeg: -1.2,
    height: 38,
    maxW: 360,
  })

  // Exact 2.034:1 edge-to-edge hero frame (976x480 -> 2.0333, ZERO letterbox/pillarbox!)
  drawComicFrame('s1-hero-orange-light', 52 + shake.dx, 178 + shake.dy + breath.by, 976, 480, {
    fit: 'cover',
    zoom,
    anchorX: 0.5,
    anchorY: 0.5,
    scale: lerp(0.94, 1, clamp(heroEnter, 0, 1.04)),
    borderColor: S1_PALETTE.ink,
    borderWidth: 5,
    shadowColor: S1_PALETTE.ink,
    shadowX: 10,
    shadowY: 10,
    radius: 14,
    bgFill: S1_PALETTE.paper,
  })

  // Top-right LIVE // 01 stamp (NO duplicate GO!! ->!)
  if (t >= shot.goStickerAt - 0.04) {
    const goU = easeOutBack(clamp((t - shot.goStickerAt) / 0.28), 1.8)
    const gx = 910 + shake.dx
    const gy = 148 + shake.dy
    ctx.save()
    ctx.translate(gx, gy)
    ctx.rotate((6.5 * Math.PI) / 180)
    ctx.scale(goU, goU)
    ctx.fillStyle = S1_PALETTE.ink
    ctx.beginPath()
    ctx.roundRect(-108 + 7, -36 + 7, 216, 72, 12)
    ctx.fill()
    ctx.fillStyle = S1_PALETTE.yellow
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.roundRect(-108, -36, 216, 72, 12)
    ctx.fill()
    ctx.stroke()
    drawText('LIVE // 01', 0, 2, {
      size: 36,
      weight: 900,
      color: S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      track: true,
    })
    ctx.restore()
    pushProtectedRect(gx - 120, gy - 48, 244, 102, 4)
  }

  // Bold magazine-print headline + tight dual authentic S1 dry-brush (+5px offset)
  const titleU = easeOutCubic(clamp((t - 0.36) / 0.42))
  const brushP = easeOutCubic(clamp((t - 0.46) / 0.55))
  drawAuthenticBrush(ctx, sprites, 120 + shake.dx, 842 + shake.dy, 840, 40, {
    variant: 'blue',
    progress: clamp((brushP - 0.08) / 0.92),
    tiltDeg: -0.7,
  })
  drawAuthenticBrush(ctx, sprites, 120 + shake.dx, 837 + shake.dy, 840, 40, {
    variant: 'orange',
    progress: brushP,
    tiltDeg: -0.7,
  })

  ctx.save()
  ctx.translate(W / 2 + shake.dx, 792 + shake.dy + (1 - titleU) * 18)
  drawText(shot.headline, 0, 0, {
    size: 92,
    weight: 900,
    color: S1_PALETTE.ink,
    align: 'center',
    shadowColor: S1_PALETTE.orange,
    shadowX: 6,
    shadowY: 6,
    maxWidth: 960,
  })
  ctx.restore()
  pushProtectedRect(56, 704, 968, 170, 6)

  drawText(shot.subCopy, W / 2 + shake.dx, 916 + shake.dy, {
    size: 30,
    weight: 900,
    color: '#2B3042',
    align: 'center',
    baseline: 'middle',
    maxWidth: 940,
  })
  pushProtectedRect(64, 892, 952, 48, 4)

  // Bottom orange squid spec badge card
  const subX = 52 + shake.dx
  const subY = 980 + shake.dy
  const subW = 976
  const subH = 166
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(subX + 8, subY + 8, subW, subH, 14)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.paperCard
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.roundRect(subX, subY, subW, subH, 14)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = S1_PALETTE.orange
  ctx.beginPath()
  ctx.roundRect(subX + 2, subY + 2, 16, subH - 4, [12, 0, 0, 12])
  ctx.fill()

  drawAuthenticSquid(ctx, sprites, subX + 88, subY + subH / 2, 102, { variant: 'brand', rotation: -0.12 })
  drawText('SPLATOON 1 · INKOPOLIS PLAZA EDITION', subX + 162, subY + 56, {
    size: 28,
    weight: 900,
    color: S1_PALETTE.blue,
    baseline: 'middle',
    maxWidth: subW - 188,
  })
  drawText('暖纸街头海报 × 活力橙电光钴蓝双主场 × 午夜祭典', subX + 162, subY + 110, {
    size: 25,
    weight: 900,
    color: S1_PALETTE.ink,
    baseline: 'middle',
    maxWidth: subW - 188,
  })
  ctx.restore()
  pushProtectedRect(subX - 4, subY - 4, subW + 18, subH + 18, 4)

  // Compact 3-column 2015 skate-zine spec strip grounding the 3:4 vertical poster
  const stripY = 1184 + shake.dy
  const stripH = 178
  const stripW = 310
  const stripGap = 23
  const posterSpecs = [
    { code: '2015', title: '尚兴市', desc: '暖纸丝网白昼', accent: S1_PALETTE.orange, fg: S1_PALETTE.ink },
    { code: '01', title: '尚兴塔视觉', desc: '大电池鲶鱼主题灯牌', accent: S1_PALETTE.yellow, fg: S1_PALETTE.ink },
    { code: '2×', title: '双阵营涂墨', desc: '活力橙 × 钴蓝', accent: S1_PALETTE.cobalt, fg: S1_PALETTE.cream },
  ]
  posterSpecs.forEach((sp, i) => {
    const sx = 52 + i * (stripW + stripGap) + shake.dx
    ctx.save()
    ctx.fillStyle = S1_PALETTE.ink
    ctx.beginPath()
    ctx.roundRect(sx + 6, stripY + 6, stripW, stripH, 12)
    ctx.fill()

    ctx.fillStyle = S1_PALETTE.nightBg
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(sx, stripY, stripW, stripH, 12)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = sp.accent
    ctx.beginPath()
    ctx.roundRect(sx + 2, stripY + 2, stripW - 4, 46, [10, 10, 0, 0])
    ctx.fill()

    drawText(sp.code, sx + stripW / 2, stripY + 26, {
      size: 24,
      weight: 900,
      color: sp.fg,
      align: 'center',
      baseline: 'middle',
      track: false,
    })
    drawText(sp.title, sx + stripW / 2, stripY + 94, {
      size: 30,
      weight: 900,
      color: S1_PALETTE.cream,
      align: 'center',
      baseline: 'middle',
      maxWidth: stripW - 24,
    })
    drawText(sp.desc, sx + stripW / 2, stripY + 138, {
      size: 20,
      weight: 700,
      color: '#C8D3F5',
      align: 'center',
      baseline: 'middle',
      maxWidth: stripW - 24,
    })
    ctx.restore()
    pushProtectedRect(sx - 4, stripY - 4, stripW + 14, stripH + 14, 4)
  })

  return false
}

function renderShot02(shot, t, shake) {
  // Shot 02: plaza-pan (2.60 - 6.20s)
  drawDaylightPaperBackground('orange', shake)

  const localT = t - shot.cutStart
  const enterU = easeOutCubic(clamp(localT / 0.45))
  const breath = getBreath(t, 2.2)

  // Smooth zoom into Inkopolis Plaza Tower 01 (4.10 - 6.20s, zero sliced EET sidebar!)
  const zoomP = easeInOutCubic(clamp((t - shot.zoomAt) / 1.45))
  const zoom = lerp(1.0, 1.36, zoomP)
  const anchorX = lerp(0.5, 0.88, zoomP)
  const anchorY = lerp(0.5, 0.34, zoomP)

  const colX = 50 + shake.dx
  drawArcadeTag(shot.arcadeTag, colX, 100 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: S1_PALETTE.orange,
    shadowColor: S1_PALETTE.orange,
    maxW: 380,
  })

  drawAuthenticBrush(ctx, sprites, colX - 4, 238 + shake.dy, 680, 32, {
    variant: 'orange',
    progress: enterU,
    tiltDeg: -0.7,
  })
  drawText(shot.headline, colX, 206 + shake.dy + (1 - enterU) * 14, {
    size: 64,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.orange,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 980,
  })
  pushProtectedRect(colX - 6, 144, 988, 112, 6)

  // Huge edge-to-edge workspace (980 x 680 viewport = exact 1.441:1 + 30px headerBar = 980 x 710!)
  drawComicFrame('s1-workspace-orange-light', colX, 274 + shake.dy + breath.by, 980, 710, {
    fit: 'cover',
    zoom,
    anchorX,
    anchorY,
    borderColor: S1_PALETTE.ink,
    borderWidth: 5,
    shadowColor: S1_PALETTE.ink,
    shadowX: 10,
    shadowY: 10,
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
        const m = 24
        const arm = 32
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

  // 3 crisp skate-zine spec badges neatly aligned in a 3-column row below
  const tilts = [-0.9, 0.7, -0.6]
  const cardW = 310
  const cardH = 198
  const cardGap = 25
  const cardY = 1020 + shake.dy
  shot.specs.forEach((spec, idx) => {
    const cardU = easeOutBack(clamp((localT - 0.14 - idx * 0.1) / 0.36), 1.15)
    const cx = colX + idx * (cardW + cardGap)
    const accent = idx === 1 ? S1_PALETTE.blue : idx === 2 ? S1_PALETTE.yellow : S1_PALETTE.orange

    ctx.save()
    ctx.translate(cx + cardW / 2, cardY + cardH / 2)
    ctx.rotate((tilts[idx] * Math.PI) / 180)
    ctx.scale(lerp(0.92, 1, clamp(cardU, 0, 1.03)), lerp(0.92, 1, clamp(cardU, 0, 1.03)))

    ctx.fillStyle = S1_PALETTE.ink
    ctx.beginPath()
    ctx.roundRect(-cardW / 2 + 7, -cardH / 2 + 7, cardW, cardH, 12)
    ctx.fill()

    ctx.fillStyle = S1_PALETTE.paperCard
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 12)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.roundRect(-cardW / 2 + 2, -cardH / 2 + 2, cardW - 4, 52, [10, 10, 0, 0])
    ctx.fill()
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-cardW / 2, -cardH / 2 + 54)
    ctx.lineTo(cardW / 2, -cardH / 2 + 54)
    ctx.stroke()

    drawText(spec.code, 0, -cardH / 2 + 28, {
      size: 28,
      weight: 900,
      color: idx === 1 ? S1_PALETTE.cream : S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      track: false,
    })
    drawText(spec.label, 0, 14, {
      size: 32,
      weight: 900,
      color: S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      maxWidth: cardW - 28,
    })
    drawText(spec.value, 0, 62, {
      size: 20,
      weight: 700,
      color: '#43413B',
      align: 'center',
      baseline: 'middle',
      maxWidth: cardW - 28,
    })
    ctx.restore()
    pushProtectedRect(cx - 6, cardY - 6, cardW + 20, cardH + 20, 4)
  })

  // Bottom authentic Inkopolis 2015 stamp strip
  const stampY = 1252 + shake.dy
  const stampH = 114
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(colX + 6, stampY + 6, 980, stampH, 12)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.nightBg
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(colX, stampY, 980, stampH, 12)
  ctx.fill()
  ctx.stroke()
  drawAuthenticSquid(ctx, sprites, colX + 64, stampY + stampH / 2, 76, { variant: 'brand', rotation: -0.1 })
  drawText('INKOPOLIS // 2015', colX + 124, stampY + 40, {
    size: 26,
    weight: 900,
    color: S1_PALETTE.yellow,
    baseline: 'middle',
    maxWidth: 820,
  })
  drawText('暖纸印刷质感 × 45° 复古丝网 × 高反差街头双墨', colX + 124, stampY + 78, {
    size: 21,
    weight: 700,
    color: S1_PALETTE.cream,
    baseline: 'middle',
    maxWidth: 820,
  })
  ctx.restore()
  pushProtectedRect(colX - 4, stampY - 4, 992, stampH + 16, 4)

  return false
}

function renderShot03(shot, t, shake) {
  // Shot 03: faction-split (6.20 - 10.20s) — Vertical Live Ink-Wash Sweep (Opt 1, rough street-ink wave!)
  const swapAt = shot.swapAt
  const isBlue = t >= swapAt
  const waveP = easeInOutCubic(clamp((t - swapAt) / 0.58))
  drawDaylightPaperBackground(waveP > 0.35 ? 'blue' : 'orange', shake)

  const breath = getBreath(t, 3.31)
  const rightLabel = isBlue ? 'TEAM BLUE · 蓝方主场' : 'TEAM ORANGE · 点击切换'

  drawArcadeTag(shot.arcadeTag, 50 + shake.dx, 98 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: waveP > 0.35 ? S1_PALETTE.blue : S1_PALETTE.orange,
    shadowColor: waveP > 0.35 ? S1_PALETTE.blue : S1_PALETTE.orange,
    tiltDeg: -1.0,
    maxW: 340,
  })
  drawArcadeTag(rightLabel, 694 + shake.dx, 98 + shake.dy, {
    bg: waveP > 0.35 ? S1_PALETTE.blue : S1_PALETTE.orange,
    fg: waveP > 0.35 ? S1_PALETTE.cream : S1_PALETTE.ink,
    accent: S1_PALETTE.yellow,
    shadowColor: S1_PALETTE.ink,
    tiltDeg: 1.1,
    maxW: 336,
  })
  drawText(shot.headline, 50 + shake.dx, 198 + shake.dy, {
    size: 58,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: waveP > 0.35 ? S1_PALETTE.blue : S1_PALETTE.orange,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 980,
  })
  pushProtectedRect(46, 92, 988, 128, 4)

  // Upper-middle HUGE edge-to-edge workspace (980 x 680 viewport = exact 1.441:1 + 28px header = 980 x 708!)
  const wsX = 50 + shake.dx
  const wsY = 230 + shake.dy + breath.by
  const wsW = 980
  const wsHdrH = 28
  const wsViewH = 680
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

  const hdrCutX = wsX + wsW * waveP
  ctx.fillStyle = S1_PALETTE.orange
  ctx.fillRect(wsX, wsY, wsW, wsHdrH)
  if (waveP > 0) {
    ctx.fillStyle = S1_PALETTE.cobalt
    ctx.fillRect(wsX, wsY, hdrCutX - wsX + 8, wsHdrH)
  }
  drawText(waveP > 0.5 ? 'TEAM BLUE · 蓝方主场实时生效' : 'TEAM ORANGE · 橙方主场工作区', wsX + 16, wsY + wsHdrH / 2 + 1, {
    size: 14,
    weight: 900,
    color: waveP > 0.5 ? S1_PALETTE.cream : S1_PALETTE.ink,
    align: 'left',
    baseline: 'middle',
    track: false,
  })
  drawText(waveP > 0.02 && waveP < 0.98 ? `INK WASH ${Math.round(waveP * 100)}%` : '1440 × 1000 LIVE UI', wsX + wsW - 16, wsY + wsHdrH / 2 + 1, {
    size: 13,
    weight: 900,
    color: waveP > 0.85 ? S1_PALETTE.yellow : S1_PALETTE.ink,
    align: 'right',
    baseline: 'middle',
    track: false,
  })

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
    drawAspectImage(images['s1-workspace-orange-light'], wsX, viewY, wsW, wsViewH, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      bgFill: S1_PALETTE.paper,
    })

    // Rough, billowing cobalt street-ink wash wave sweeping left-to-right across the workspace!
    const amp = Math.sin(waveP * Math.PI) ** 0.78
    const baseFrontX = lerp(wsX - 135, wsX + wsW + 150, waveP)
    const steps = 28
    const pts = []
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const py = viewY + u * wsViewH
      const rollerLobe = Math.sin(u * Math.PI * 3.4 + waveP * 8.2) * 66
      const roughJag = Math.sin(u * Math.PI * 8.2 - waveP * 6.4 + 0.85) * 34
      const surgeTongue = Math.max(0, Math.sin(u * Math.PI * 11.4 + waveP * 10.2 + 0.4)) ** 2 * 56
      const slant = (0.48 - u) * 48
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

    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    ctx.strokeStyle = '#101322'
    ctx.lineWidth = 58 * amp + 13
    ctx.beginPath()
    traceWaveEdge(9)
    ctx.stroke()

    ctx.strokeStyle = S1_PALETTE.blueDeep
    ctx.lineWidth = 48 * amp + 11
    ctx.beginPath()
    traceWaveEdge(4)
    ctx.stroke()

    ctx.strokeStyle = S1_PALETTE.blue
    ctx.lineWidth = 34 * amp + 9
    ctx.beginPath()
    traceWaveEdge(-2)
    ctx.stroke()

    ctx.strokeStyle = S1_PALETTE.cobalt
    ctx.lineWidth = 22 * amp + 5
    ctx.beginPath()
    traceWaveEdge(-6)
    ctx.stroke()

    for (let k = 0; k < 7; k++) {
      const idx = Math.min(pts.length - 2, Math.max(1, Math.round(((k + 0.5) / 7) * (pts.length - 1))))
      const [px, py] = pts[idx]
      const tongueLen = (30 + (k % 3) * 22) * amp
      const tongueRad = (14 + (k % 2) * 8) * (0.45 + 0.55 * amp)
      const tilt = ((k % 3) - 1) * 0.14
      ctx.save()
      ctx.translate(px + tongueLen * 0.35, py)
      ctx.rotate(tilt)
      ctx.fillStyle = k % 2 === 0 ? S1_PALETTE.cobalt : S1_PALETTE.blue
      ctx.strokeStyle = '#101322'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.ellipse(0, 0, tongueLen * 0.72, tongueRad, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    ctx.strokeStyle = '#7CA2FF'
    ctx.lineWidth = 10 * amp + 2.5
    ctx.setLineDash([66, 22, 34, 16])
    ctx.beginPath()
    traceWaveEdge(-9)
    ctx.stroke()

    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 5 * amp + 1.5
    ctx.setLineDash([46, 30, 22, 20])
    ctx.beginPath()
    traceWaveEdge(-13)
    ctx.stroke()
    ctx.setLineDash([])

    for (let i = 0; i < 28; i++) {
      const idx = Math.min(pts.length - 1, Math.floor(((i * 11 + 3) % 27) * (pts.length / 27)))
      const [ex, ey] = pts[idx]
      const isTrail = i >= 22
      const ahead = isTrail ? -(24 + ((i * 23) % 56)) * amp : (22 + ((i * 37) % 118)) * amp
      const dy = (((i * 43) % 42) - 21) * amp
      const r = (isTrail ? 4 + (i % 3) * 2.2 : 5 + (i % 5) * 3) * (0.45 + 0.55 * amp)
      const stretch = isTrail ? 1.35 : 1.7 + (i % 3) * 0.35
      const tilt = (((i * 19) % 7) - 3) * 0.08
      ctx.save()
      ctx.translate(ex + ahead, ey + dy)
      ctx.rotate(tilt)
      ctx.fillStyle = i % 4 === 0 ? S1_PALETTE.yellow : i % 3 === 0 ? S1_PALETTE.blue : S1_PALETTE.cobalt
      ctx.strokeStyle = '#101322'
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.ellipse(0, 0, r * stretch, r * 0.78, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      if (r > 7 && i % 4 !== 0) {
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
    pushProtectedRect(wsX - 6, wsY - 6, wsW + 20, wsH + 20, 4)
  }

  // Lower-left: Real Appearance panel card (342 x 384 exact 0.8906:1 viewport + 28px header = 342 x 412)
  const apX = 50 + shake.dx
  const apY = 964 + shake.dy + breath.by * 0.5
  const apW = 342
  const apHdrH = 28
  const apViewH = 384
  const apH = apHdrH + apViewH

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
    shadowX: 8,
    shadowY: 8,
    radius: 14,
    bgFill: S1_PALETTE.paperCard,
    headerBar: isBlue ? 'APPEARANCE // 蓝方已激活' : 'APPEARANCE // 阵营选择',
    headerBg: isBlue ? S1_PALETTE.cobalt : S1_PALETTE.ink,
    headerFg: isBlue ? S1_PALETTE.cream : S1_PALETTE.orange,
    headerHeight: apHdrH,
    postDraw: (c, fw, fh, imgY) => {
      const cx = -fw / 2 + fw * curU
      const cy = imgY + fh * curV

      if (t >= swapAt && t < swapAt + 0.58) {
        const ringU = clamp((t - swapAt) / 0.58)
        const bx = -fw / 2 + fw * 0.69
        const by = imgY + fh * 0.865
        const r1 = lerp(10, 92, easeOutCubic(ringU))
        const r2 = lerp(5, 60, easeOutCubic(clamp((ringU - 0.07) / 0.93)))
        c.save()
        c.globalAlpha = 1 - ringU * 0.92
        c.strokeStyle = '#101322'
        c.lineWidth = lerp(12, 3, ringU)
        c.beginPath()
        c.arc(bx, by, r1, 0, Math.PI * 2)
        c.stroke()
        c.strokeStyle = S1_PALETTE.cobalt
        c.lineWidth = lerp(8, 2, ringU)
        c.beginPath()
        c.arc(bx, by, r1, 0, Math.PI * 2)
        c.stroke()
        c.strokeStyle = S1_PALETTE.yellow
        c.lineWidth = lerp(5, 1.5, ringU)
        c.beginPath()
        c.arc(bx, by, r2, 0, Math.PI * 2)
        c.stroke()
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + 0.25 + (i % 3) * 0.08
          const dist = lerp(12, 68 + (i % 3) * 20, easeOutCubic(ringU))
          const rx = lerp(9, 2.8, ringU) * (0.75 + (i % 3) * 0.2)
          const ry = rx * 0.52
          c.save()
          c.translate(bx + Math.cos(ang) * dist, by + Math.sin(ang) * dist)
          c.rotate(ang)
          c.fillStyle = i % 3 === 0 ? S1_PALETTE.yellow : i % 2 === 0 ? S1_PALETTE.blue : S1_PALETTE.cobalt
          c.strokeStyle = '#101322'
          c.lineWidth = 2
          c.beginPath()
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
          c.fill()
          c.stroke()
          c.restore()
        }
        c.restore()
      }

      drawArcadeCursor(cx, cy, {
        scale: lerp(0.92, 0.76, pressU),
        accent: isBlue ? S1_PALETTE.cobalt : S1_PALETTE.orange,
      })
    },
  })

  // Lower-right: Live action card + dual faction swatch strip
  const rcX = 416 + shake.dx
  const rcY = 964 + shake.dy
  const rcW = 614
  const rcH = 246
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(rcX + 7, rcY + 7, rcW, rcH, 14)
  ctx.fill()
  ctx.fillStyle = isBlue ? S1_PALETTE.cobalt : S1_PALETTE.paperCard
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(rcX, rcY, rcW, rcH, 14)
  ctx.fill()
  ctx.stroke()

  drawAuthenticSquid(ctx, sprites, rcX + 76, rcY + rcH / 2, 102, {
    variant: isBlue ? 'brand-white' : 'brand',
    rotation: isBlue ? 0.1 : -0.1,
  })
  drawText(isBlue ? 'LIVE INK-WASH // 蓝方已接管' : 'STEP 01 // 点击切换对战阵营', rcX + 146, rcY + 58, {
    size: 20,
    weight: 900,
    color: isBlue ? S1_PALETTE.yellow : S1_PALETTE.orangeDeep,
    baseline: 'middle',
    maxWidth: rcW - 166,
  })
  drawText(isBlue ? '钴蓝涂墨波实时扫屏' : '橙方主场 → 蓝方主场', rcX + 146, rcY + 122, {
    size: 38,
    weight: 900,
    color: isBlue ? S1_PALETTE.cream : S1_PALETTE.ink,
    baseline: 'middle',
    maxWidth: rcW - 166,
  })
  drawText('侧栏、尚兴塔主视觉与输入框同步换色', rcX + 146, rcY + 184, {
    size: 22,
    weight: 700,
    color: isBlue ? S1_PALETTE.paper : '#43413B',
    baseline: 'middle',
    maxWidth: rcW - 166,
  })
  ctx.restore()
  pushProtectedRect(rcX - 4, rcY - 4, rcW + 16, rcH + 16, 4)

  // Bottom-right dual faction swatch cards
  const swY = 1234 + shake.dy
  const swH = 142
  const swW = 296
  const teams = [
    { name: '橙方主场', hex: '#FF8414', active: !isBlue, bg: S1_PALETTE.orange, fg: S1_PALETTE.ink },
    { name: '蓝方主场', hex: '#2B5EFF', active: isBlue, bg: S1_PALETTE.cobalt, fg: S1_PALETTE.cream },
  ]
  teams.forEach((tm, idx) => {
    const sx = rcX + idx * (swW + 22)
    ctx.save()
    ctx.fillStyle = S1_PALETTE.ink
    ctx.beginPath()
    ctx.roundRect(sx + 6, swY + 6, swW, swH, 12)
    ctx.fill()

    ctx.fillStyle = tm.active ? tm.bg : S1_PALETTE.paperCard
    ctx.strokeStyle = tm.active ? S1_PALETTE.ink : '#8C887D'
    ctx.lineWidth = tm.active ? 4.5 : 3
    ctx.beginPath()
    ctx.roundRect(sx, swY, swW, swH, 12)
    ctx.fill()
    ctx.stroke()

    drawText(tm.active ? 'ACTIVE' : 'STANDBY', sx + 22, swY + 36, {
      size: 16,
      weight: 900,
      color: tm.active ? (idx === 1 ? S1_PALETTE.yellow : S1_PALETTE.ink) : '#6D6A62',
      baseline: 'middle',
      track: false,
    })
    drawText(tm.name, sx + 22, swY + 76, {
      size: 30,
      weight: 900,
      color: tm.active ? tm.fg : S1_PALETTE.ink,
      baseline: 'middle',
      maxWidth: swW - 44,
    })
    drawText(tm.hex, sx + 22, swY + 114, {
      size: 20,
      weight: 900,
      fontFamily: MONO_STACK,
      color: tm.active ? tm.fg : '#5C5A52',
      baseline: 'middle',
      maxWidth: swW - 44,
    })
    ctx.restore()
    pushProtectedRect(sx - 4, swY - 4, swW + 14, swH + 14, 4)
  })

  return false
}

function renderShot04(shot, t, shake) {
  // Shot 04: manga-triptych (10.20 - 13.80s) — Authentic vertical Japanese manga page!
  drawDaylightPaperBackground('blue', shake)

  const localT = t - shot.cutStart
  const breath = getBreath(t, 4.4)

  drawArcadeTag(shot.arcadeTag, 50 + shake.dx, 98 + shake.dy, {
    bg: S1_PALETTE.ink,
    fg: S1_PALETTE.yellow,
    accent: S1_PALETTE.cobalt,
    shadowColor: S1_PALETTE.cobalt,
    tiltDeg: -1.1,
    maxW: 340,
  })
  drawArcadeTag('MANGA 3-PANEL', 798 + shake.dx, 98 + shake.dy, {
    bg: S1_PALETTE.yellow,
    fg: S1_PALETTE.ink,
    accent: S1_PALETTE.orange,
    shadowColor: S1_PALETTE.ink,
    tiltDeg: 1.4,
    maxW: 232,
  })
  drawText(shot.headline, 50 + shake.dx, 194 + shake.dy, {
    size: 56,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.cobalt,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 980,
  })
  pushProtectedRect(46, 92, 988, 120, 4)

  // Top manga row: Panel 1 (436x436 exact 1.0:1 viewport + 32px header = 436x468) + Wii U Radar (520x468)
  const p1Base = easeOutCubic(clamp(localT / 0.35))
  const p1Pop = t >= shot.panel1At ? easeOutBack(clamp((t - shot.panel1At) / 0.28), 1.35) : 0
  const p1Scale = lerp(0.95, 1, p1Base) * (1 + Math.sin(clamp(p1Pop) * Math.PI) * 0.02)
  drawComicFrame('s1-input-menu-blue-light', 50 + shake.dx, 224 + shake.dy + breath.by * 0.6, 436, 468, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    scale: p1Scale,
    borderColor: t >= shot.panel1At && t < shot.panel2At ? S1_PALETTE.cobalt : S1_PALETTE.ink,
    borderWidth: 4,
    shadowColor: S1_PALETTE.ink,
    shadowX: 8,
    shadowY: 8,
    radius: 10,
    bgFill: S1_PALETTE.paper,
    headerBar: '01 / SLASH MENU · 蓝方斜杠菜单',
    headerBg: S1_PALETTE.cobalt,
    headerFg: S1_PALETTE.cream,
    headerHeight: 32,
  })

  const padEnter = easeOutBack(clamp((localT - 0.16) / 0.4), 1.2)
  drawMiniGamePadProp(510 + shake.dx, 224 + shake.dy + breath.by * 0.7, 520, 468, shot, t, clamp(padEnter, 0, 1.04))

  // Middle manga row: Full-width edge-to-edge Panel 2 (980x236 exact 4.153:1 viewport + 32px header = 980x268!)
  const p2Active = t >= shot.panel2At - 0.1
  const p2Pop = easeOutBack(clamp((t - (shot.panel2At - 0.1)) / 0.34), 1.3)
  const p2Scale = p2Active ? lerp(0.94, 1, clamp(p2Pop, 0, 1.03)) : 0.97
  drawComicFrame('s1-composer-blue-light', 50 + shake.dx, 716 + shake.dy + breath.by * 0.45, 980, 268, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    scale: p2Scale,
    alpha: p2Active ? 1 : 0.92,
    borderColor: S1_PALETTE.ink,
    borderWidth: 4,
    shadowColor: S1_PALETTE.ink,
    shadowX: 8,
    shadowY: 8,
    radius: 10,
    bgFill: S1_PALETTE.paper,
    headerBar: '02 / 20PX COMPOSER · 蓝橙滴墨输入壳',
    headerBg: S1_PALETTE.ink,
    headerFg: S1_PALETTE.yellow,
    headerHeight: 32,
  })

  // Bottom manga row: Panel 3 (302x338 exact 0.8935:1 viewport + 32px header = 302x370) + crisp comic accent card (654x370)
  drawComicFrame('s1-appearance-s1-orange', 50 + shake.dx, 1008 + shake.dy + breath.by * 0.5, 302, 370, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    scale: p2Scale,
    alpha: p2Active ? 1 : 0.92,
    borderColor: S1_PALETTE.ink,
    borderWidth: 4,
    shadowColor: S1_PALETTE.ink,
    shadowX: 8,
    shadowY: 8,
    radius: 10,
    bgFill: S1_PALETTE.paperCard,
    headerBar: '03 / 墨度与外观设置',
    headerBg: S1_PALETTE.orange,
    headerFg: S1_PALETTE.ink,
    headerHeight: 32,
  })

  // Crisp Japanese manga comic accent card (x: 376..1030, y: 1008..1378)
  const ccX = 376 + shake.dx
  const ccY = 1008 + shake.dy
  const ccW = 654
  const ccH = 370
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(ccX + 8, ccY + 8, ccW, ccH, 12)
  ctx.fill()

  ctx.fillStyle = S1_PALETTE.paperCard
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(ccX, ccY, ccW, ccH, 12)
  ctx.fill()
  ctx.stroke()

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(ccX + 2, ccY + 2, ccW - 4, ccH - 4, 10)
  ctx.clip()
  ctx.fillStyle = PATTERNS.halftoneBlue
  ctx.fillRect(ccX + ccW - 190, ccY, 190, 140)
  ctx.restore()

  ctx.fillStyle = S1_PALETTE.nightBg
  ctx.beginPath()
  ctx.roundRect(ccX + 2, ccY + 2, ccW - 4, 54, [10, 10, 0, 0])
  ctx.fill()
  drawText('INKOPOLIS MANGA SPEC // 3PX 粗黑框分格', ccX + 22, ccY + 30, {
    size: 20,
    weight: 900,
    color: S1_PALETTE.yellow,
    baseline: 'middle',
    maxWidth: ccW - 44,
  })

  const activeIdx = t >= shot.panel2At ? 2 : t >= shot.panel1At ? 1 : 0
  const callouts = [
    { num: '01', title: '斜杠指令菜单', desc: '蓝方高亮选中条与快捷提示', col: S1_PALETTE.cobalt },
    { num: '02', title: '20px 滴墨输入框', desc: '粗黑轮廓 + 蓝橙液态饰条', col: S1_PALETTE.orange },
    { num: '03', title: '墨度与阵营开关', desc: '克制 / 标准 / 浓郁实时可调', col: S1_PALETTE.yellow },
  ]
  callouts.forEach((item, idx) => {
    const ry = ccY + 76 + idx * 92
    const active = idx === activeIdx
    ctx.fillStyle = active ? '#181D30' : '#F2ECE0'
    ctx.strokeStyle = active ? item.col : S1_PALETTE.ink
    ctx.lineWidth = active ? 3.5 : 2.5
    ctx.beginPath()
    ctx.roundRect(ccX + 20, ry, ccW - 148, 78, 10)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = item.col
    ctx.beginPath()
    ctx.roundRect(ccX + 22, ry + 2, 50, 74, [8, 0, 0, 8])
    ctx.fill()
    drawText(item.num, ccX + 47, ry + 40, {
      size: 22,
      weight: 900,
      color: idx === 0 ? S1_PALETTE.cream : S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      track: false,
    })
    drawText(item.title, ccX + 86, ry + 28, {
      size: 24,
      weight: 900,
      color: active ? S1_PALETTE.cream : S1_PALETTE.ink,
      baseline: 'middle',
      maxWidth: ccW - 248,
    })
    drawText(item.desc, ccX + 86, ry + 57, {
      size: 17,
      weight: 700,
      color: active ? '#C8D4FF' : '#4B4840',
      baseline: 'middle',
      maxWidth: ccW - 248,
    })
  })

  // Twin authentic squids stacked cleanly on the right edge of the comic accent card
  drawAuthenticSquid(ctx, sprites, ccX + ccW - 64, ccY + 146, 86, { variant: 'brand-blue', rotation: 0.12 })
  drawAuthenticSquid(ctx, sprites, ccX + ccW - 64, ccY + 276, 86, { variant: 'brand', rotation: -0.14 })

  ctx.restore()
  pushProtectedRect(ccX - 4, ccY - 4, ccW + 16, ccH + 16, 4)

  return false
}

function renderShot05(shot, t, shake) {
  // Shot 05: fest-beacon (13.80 - 16.00s) — Splatfest Midnight!
  drawSplatfestMidnightBackground(t, shake, true)

  const localT = t - shot.cutStart
  const enterU = easeOutBack(clamp(localT / 0.42), 1.25)
  const breath = getBreath(t, 5.5)

  // Top glowing Splatfest pill with twin orange & blue s1-brand-squid sprites
  const bannerW = 736
  const bannerH = 72
  const bx = W / 2 - bannerW / 2 + shake.dx
  const by = 122 + shake.dy

  ctx.save()
  ctx.fillStyle = S1_PALETTE.nightSurface
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(bx, by, bannerW, bannerH, 16)
  ctx.fill()
  ctx.stroke()

  drawAuthenticSquid(ctx, sprites, bx + 54, by + bannerH / 2, 60, { variant: 'brand', rotation: -0.14 })
  drawAuthenticSquid(ctx, sprites, bx + bannerW - 54, by + bannerH / 2, 60, { variant: 'brand-blue', rotation: 0.14 })
  drawText(shot.beaconTitle, W / 2 + shake.dx, by + bannerH / 2 + 2, {
    size: 36,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 6,
    maxWidth: bannerW - 156,
  })
  ctx.restore()
  pushProtectedRect(bx - 6, by - 6, bannerW + 12, bannerH + 12, 4)

  // Huge glowing s1-hero-orange-dark (980 x 482 = exact 2.033:1!)
  const zoom = lerp(1.0, 1.05, easeInOutCubic(clamp(localT / 2.2)))
  drawComicFrame('s1-hero-orange-dark', 50 + shake.dx, 240 + shake.dy + breath.by, 980, 482, {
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

  // Tight dual-layer authentic repo dry-brush (+5px offset) right beneath midnight headline
  drawAuthenticBrush(ctx, sprites, 110 + shake.dx, 906 + shake.dy, 860, 40, {
    variant: 'blue',
    color: S1_PALETTE.cobalt,
    progress: clamp((localT - 0.06) / 0.48),
    tiltDeg: -0.6,
  })
  drawAuthenticBrush(ctx, sprites, 110 + shake.dx, 901 + shake.dy, 860, 40, {
    variant: 'orange',
    progress: clamp(localT / 0.48),
    tiltDeg: -0.6,
  })

  drawText(shot.headline, W / 2 + shake.dx, 856 + shake.dy, {
    size: 82,
    weight: 900,
    color: S1_PALETTE.cream,
    align: 'center',
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 8,
    shadowColor: S1_PALETTE.orange,
    shadowX: 6,
    shadowY: 6,
    maxWidth: 960,
  })
  pushProtectedRect(54, 774, 972, 166, 6)

  drawText(shot.subCopy, W / 2 + shake.dx, 982 + shake.dy, {
    size: 28,
    weight: 700,
    color: '#D8E1FF',
    align: 'center',
    baseline: 'middle',
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 4,
    maxWidth: 940,
  })
  pushProtectedRect(64, 956, 952, 52, 4)

  // Bottom Splatfest midnight neon showcase card
  const nfX = 50 + shake.dx
  const nfY = 1054 + shake.dy
  const nfW = 980
  const nfH = 304
  ctx.save()
  ctx.fillStyle = S1_PALETTE.nightSurface
  ctx.strokeStyle = S1_PALETTE.cobalt
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(nfX, nfY, nfW, nfH, 16)
  ctx.fill()
  ctx.stroke()

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(nfX + 2, nfY + 2, nfW - 4, nfH - 4, 14)
  ctx.clip()
  drawOrganicInkSplash(ctx, nfX + 130, nfY + nfH / 2, 110, S1_PALETTE.orange, 511, {
    outlineColor: null,
    rotation: -0.2,
    alpha: 0.24,
    droplets: 4,
  })
  drawOrganicInkSplash(ctx, nfX + nfW - 130, nfY + nfH / 2, 110, S1_PALETTE.cobalt, 523, {
    outlineColor: null,
    rotation: 0.3,
    alpha: 0.26,
    droplets: 4,
  })
  ctx.restore()

  drawAuthenticSquid(ctx, sprites, nfX + 134, nfY + nfH / 2, 146, { variant: 'brand', rotation: -0.14 })
  drawAuthenticSquid(ctx, sprites, nfX + nfW - 134, nfY + nfH / 2, 146, { variant: 'brand-blue', rotation: 0.14 })

  drawArcadeTag(shot.arcadeTag, W / 2 - 180 + shake.dx, nfY + 46, {
    bg: S1_PALETTE.cobalt,
    fg: S1_PALETTE.cream,
    accent: S1_PALETTE.yellow,
    borderColor: S1_PALETTE.cream,
    shadowColor: S1_PALETTE.orange,
    size: 22,
    height: 46,
    maxW: 360,
  })
  drawText('INKOPOLIS NIGHT ARENA', W / 2 + shake.dx, nfY + 150, {
    size: 38,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 6,
    maxWidth: 520,
  })
  drawText('#151722 深靛夜空 · 霓虹尚兴塔 01 全开', W / 2 + shake.dx, nfY + 218, {
    size: 24,
    weight: 700,
    color: S1_PALETTE.cream,
    align: 'center',
    baseline: 'middle',
    maxWidth: 540,
  })
  ctx.restore()
  pushProtectedRect(nfX - 4, nfY - 4, nfW + 10, nfH + 10, 4)

  return true
}

function renderShot06(shot, t, shake) {
  // Shot 06: cobalt-night (16.00 - 19.60s)
  drawSplatfestMidnightBackground(t, shake, true)

  const localT = t - shot.cutStart
  const enterU = easeOutCubic(clamp(localT / 0.45))
  const breath = getBreath(t, 6.6)
  const colX = 50 + shake.dx

  drawArcadeTag(shot.arcadeTag, colX, 98 + shake.dy, {
    bg: S1_PALETTE.cobalt,
    fg: S1_PALETTE.cream,
    accent: S1_PALETTE.yellow,
    borderColor: S1_PALETTE.cream,
    shadowColor: S1_PALETTE.inkDeep,
    maxW: 420,
  })

  drawAuthenticBrush(ctx, sprites, colX - 6, 238 + shake.dy, 720, 32, {
    variant: 'orange',
    color: S1_PALETTE.cobalt,
    progress: enterU,
    tiltDeg: -0.7,
  })
  drawText(shot.headline, colX, 204 + shake.dy + (1 - enterU) * 14, {
    size: 60,
    weight: 900,
    color: S1_PALETTE.cream,
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 8,
    shadowColor: S1_PALETTE.cobalt,
    shadowX: 6,
    shadowY: 6,
    maxWidth: 980,
  })
  pushProtectedRect(colX - 6, 144, 988, 114, 6)

  // Huge edge-to-edge s1-workspace-blue-dark (980 x 680 exact 1.441:1 viewport + 28px header = 980 x 708!)
  drawComicFrame('s1-workspace-blue-dark', colX, 272 + shake.dy + breath.by, 980, 708, {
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
    headerHeight: 28,
  })

  // 3 sleek neon palette swatches cascading lit at 17.40s
  const swY = 1014 + shake.dy
  const swH = 152
  const swW = 310
  const swGap = 25
  shot.swatches.forEach((sw, i) => {
    const litAt = shot.swatchesAt + i * 0.14
    const lit = t >= litAt
    const litU = lit ? easeOutBack(clamp((t - litAt) / 0.3), 1.5) : 0
    const sx = colX + i * (swW + swGap)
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

    ctx.fillStyle = sw.hex
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(14, 14, swW - 28, 44, 8)
    ctx.fill()
    ctx.stroke()

    drawText(sw.hex, swW / 2, 84, {
      size: 28,
      weight: 900,
      fontFamily: MONO_STACK,
      color: lit ? S1_PALETTE.yellow : S1_PALETTE.cream,
      align: 'center',
      baseline: 'middle',
      maxWidth: swW - 24,
    })
    drawText(`${sw.name} · ${sw.tag}`, swW / 2, 124, {
      size: 16,
      weight: 700,
      color: '#D5DEFF',
      align: 'center',
      baseline: 'middle',
      maxWidth: swW - 24,
    })
    ctx.restore()
    pushProtectedRect(sx - 4, swY - 10, swW + 12, swH + 20, 4)
  })

  // Blue twin squid accent + midnight caption footer
  const ftY = 1196 + shake.dy
  const ftH = 172
  ctx.save()
  ctx.fillStyle = S1_PALETTE.nightSurface
  ctx.strokeStyle = S1_PALETTE.cobalt
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(colX, ftY, 980, ftH, 14)
  ctx.fill()
  ctx.stroke()

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(colX + 2, ftY + 2, 976, ftH - 4, 12)
  ctx.clip()
  drawOrganicInkSplash(ctx, colX + 112, ftY + ftH / 2, 88, S1_PALETTE.cobalt, 611, {
    outlineColor: null,
    rotation: -0.25,
    alpha: 0.28,
    droplets: 4,
  })
  drawOrganicInkSplash(ctx, colX + 204, ftY + ftH / 2 + 18, 56, S1_PALETTE.orange, 619, {
    outlineColor: null,
    rotation: 0.4,
    alpha: 0.22,
    droplets: 3,
  })
  ctx.restore()

  drawAuthenticSquid(ctx, sprites, colX + 114, ftY + ftH / 2, 130, {
    variant: 'brand-blue',
    rotation: -0.14,
  })
  const captionLines = shot.captionLines || ['深靛底色零反相独立校色，', '电光钴蓝与暖白字阶锐利清晰。']
  captionLines.forEach((line, idx) => {
    drawText(line, colX + 224, ftY + 62 + idx * 48, {
      size: 30,
      weight: 700,
      color: idx === 0 ? S1_PALETTE.cream : '#D8E1FF',
      strokeColor: S1_PALETTE.inkDeep,
      strokeWidth: 4,
      baseline: 'middle',
      maxWidth: 724,
    })
  })
  ctx.restore()
  pushProtectedRect(colX - 4, ftY - 4, 988, ftH + 10, 4)

  return true
}

function renderShot07(shot, t, shake) {
  // Shot 07: radar-focus (19.60 - 23.80s)
  drawSplatfestMidnightBackground(t, shake, true)

  const localT = t - shot.cutStart
  const afterSwap = t >= shot.swapAt
  const breath = getBreath(t, 7.7)
  const colX = 50 + shake.dx

  drawArcadeTag(shot.arcadeTag, colX, 98 + shake.dy, {
    bg: S1_PALETTE.orange,
    fg: S1_PALETTE.ink,
    accent: S1_PALETTE.yellow,
    borderColor: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.cobalt,
    maxW: 390,
  })
  drawArcadeTag(afterSwap ? '02 / SETTINGS + 390PX' : '01 / DIFF VIEW', 722 + shake.dx, 98 + shake.dy, {
    bg: afterSwap ? S1_PALETTE.cobalt : S1_PALETTE.nightSurface,
    fg: S1_PALETTE.yellow,
    accent: afterSwap ? S1_PALETTE.yellow : S1_PALETTE.orange,
    borderColor: S1_PALETTE.yellow,
    maxW: 308,
    tiltDeg: 1.0,
  })

  drawAuthenticBrush(ctx, sprites, colX - 4, 224 + shake.dy, 640, 28, {
    variant: 'orange',
    progress: clamp(localT / 0.45),
    tiltDeg: -0.6,
  })
  drawText(shot.headline, colX, 194 + shake.dy, {
    size: 52,
    weight: 900,
    color: S1_PALETTE.cream,
    strokeColor: S1_PALETTE.inkDeep,
    strokeWidth: 7,
    shadowColor: S1_PALETTE.cobalt,
    shadowX: 5,
    shadowY: 5,
    maxWidth: 980,
  })
  pushProtectedRect(colX - 6, 140, 988, 98, 6)

  if (!afterSwap) {
    // 07A (19.60 - 21.70s): Large edge-to-edge s1-diff-dark (980 x 557 exact 1.759:1 viewport + 32px header = 980 x 589!)
    drawComicFrame('s1-diff-dark', colX, 248 + shake.dy + breath.by, 980, 589, {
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

    // 3 dark-indigo bordered spec tags (#6E9BFF high contrast!) neatly stacked below
    const diffPills = [
      { label: 'HEADER #1D2133', desc: '深靛标题栏零偏色，与夜空网格无缝统一', col: S1_PALETTE.cobalt, textCol: '#6E9BFF' },
      { label: 'BODY #121520', desc: '纯净暗夜代码基底，长段 Diff 审阅不刺眼', col: S1_PALETTE.orange, textCol: S1_PALETTE.orangeBright },
      { label: 'WCAG AA+', desc: '增删行高亮清晰分明，暗色可读性拉满', col: S1_PALETTE.yellow, textCol: S1_PALETTE.yellow },
    ]
    diffPills.forEach((item, idx) => {
      const py = 876 + idx * 130 + shake.dy
      const ph = 110
      ctx.save()
      ctx.fillStyle = S1_PALETTE.nightSurface
      ctx.strokeStyle = item.col
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.roundRect(colX, py, 980, ph, 14)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = item.col
      ctx.beginPath()
      ctx.roundRect(colX + 2, py + 2, 14, ph - 4, [12, 0, 0, 12])
      ctx.fill()

      drawText(item.label, colX + 34, py + 38, {
        size: 24,
        weight: 900,
        fontFamily: MONO_STACK,
        color: item.textCol,
        baseline: 'middle',
        maxWidth: 910,
      })
      drawText(item.desc, colX + 34, py + 78, {
        size: 23,
        weight: 700,
        color: S1_PALETTE.cream,
        baseline: 'middle',
        maxWidth: 910,
      })
      ctx.restore()
      pushProtectedRect(colX - 4, py - 4, 988, ph + 8, 4)
    })

    drawArcadeTag('#1D2133 · #121520 · 390PX', colX, 1286 + shake.dy, {
      bg: S1_PALETTE.nightBody,
      fg: S1_PALETTE.cream,
      accent: S1_PALETTE.cobalt,
      borderColor: S1_PALETTE.cobalt,
      maxW: 420,
      height: 46,
    })
  } else {
    // 07B (21.70 - 23.80s): Upper s1-model-settings-blue-dark + lower-right 390px midnight phone + lower-left spec tags!
    const swapEnter = easeOutBack(clamp((t - shot.swapAt) / 0.34), 1.2)
    const sc = lerp(0.92, 1, clamp(swapEnter, 0, 1.04))

    // Upper s1-model-settings-blue-dark (880 x 581 exact 1.5146:1 viewport + 30px header = 880 x 611!)
    drawComicFrame('s1-model-settings-blue-dark', 100 + shake.dx, 236 + shake.dy + breath.by, 880, 611, {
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
      headerHeight: 30,
    })

    // Lower-left: 3 dark-indigo bordered spec tags (#6E9BFF high contrast!)
    const specs07B = [
      { label: 'FOCUS #2B5EFF', desc: '电光钴蓝焦点框与弹窗统一', col: S1_PALETTE.cobalt, textCol: '#6E9BFF' },
      { label: 'TEXT #FFFBE7', desc: '暖白高可读字阶 · 零反相调校', col: S1_PALETTE.orange, textCol: S1_PALETTE.orangeBright },
      { label: 'MOBILE 390PX', desc: '深靛窄屏贴边响应与原生体验', col: S1_PALETTE.yellow, textCol: S1_PALETTE.yellow },
    ]
    specs07B.forEach((item, i) => {
      const cy = 876 + i * 138 + shake.dy
      const cw = 716
      const ch = 116
      ctx.save()
      ctx.fillStyle = S1_PALETTE.nightSurface
      ctx.strokeStyle = item.col
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.roundRect(colX, cy, cw, ch, 14)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = item.col
      ctx.beginPath()
      ctx.roundRect(colX + 2, cy + 2, 12, ch - 4, [12, 0, 0, 12])
      ctx.fill()

      drawText(item.label, colX + 28, cy + 38, {
        size: 22,
        weight: 900,
        fontFamily: MONO_STACK,
        color: item.textCol,
        baseline: 'middle',
        maxWidth: cw - 44,
      })
      drawText(item.desc, colX + 28, cy + 80, {
        size: 22,
        weight: 700,
        color: S1_PALETTE.cream,
        baseline: 'middle',
        maxWidth: cw - 44,
      })
      ctx.restore()
      pushProtectedRect(colX - 4, cy - 4, cw + 8, ch + 8, 4)
    })

    drawArcadeTag('#1D2133 · #121520 · 390PX', colX, 1304 + shake.dy, {
      bg: S1_PALETTE.nightBody,
      fg: S1_PALETTE.cream,
      accent: S1_PALETTE.cobalt,
      borderColor: S1_PALETTE.cobalt,
      maxW: 390,
      height: 46,
    })

    // Lower-right: crisp midnight 390px phone s1-mobile-orange-dark (212x458 exact 0.4629:1 screen + Home Bar!)
    const px = 796 + shake.dx
    const py = 872 + shake.dy + breath.by * 0.9
    const pw = 232
    const ph = 510

    ctx.save()
    ctx.translate(px + pw / 2, py + ph / 2)
    ctx.scale(sc, sc)

    ctx.fillStyle = S1_PALETTE.inkDeep
    ctx.beginPath()
    ctx.roundRect(-pw / 2 + 8, -ph / 2 + 10, pw, ph, 34)
    ctx.fill()

    const chassisGrad = ctx.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2)
    chassisGrad.addColorStop(0, '#282C3C')
    chassisGrad.addColorStop(0.5, '#171923')
    chassisGrad.addColorStop(1, '#11131B')
    ctx.fillStyle = chassisGrad
    ctx.strokeStyle = S1_PALETTE.orange
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 34)
    ctx.fill()
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255, 251, 231, 0.18)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(-pw / 2 + 4, -ph / 2 + 4, pw - 8, ph - 8, 30)
    ctx.stroke()

    ctx.fillStyle = '#090A0F'
    ctx.beginPath()
    ctx.roundRect(-34, -ph / 2 + 10, 68, 11, 6)
    ctx.fill()

    // Exact 0.4629 inner midnight screen (212 x 458 -> ZERO cropping!)
    const sw = 212
    const sh = 458
    const scrTop = 26
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-sw / 2, -ph / 2 + scrTop, sw, sh, 20)
    ctx.clip()
    drawAspectImage(images['s1-mobile-orange-dark'], -sw / 2, -ph / 2 + scrTop, sw, sh, {
      fit: 'cover',
      anchorX: 0.5,
      anchorY: 0.5,
      bgFill: S1_PALETTE.nightBg,
    })
    ctx.restore()

    ctx.strokeStyle = 'rgba(255, 251, 231, 0.24)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(-sw / 2, -ph / 2 + scrTop, sw, sh, 20)
    ctx.stroke()

    // Clean bottom iOS/Android Home Bar
    ctx.fillStyle = 'rgba(255, 251, 231, 0.78)'
    ctx.beginPath()
    ctx.roundRect(-42, ph / 2 - 16, 84, 5, 2.5)
    ctx.fill()

    ctx.fillStyle = S1_PALETTE.yellow
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(-66, -ph / 2 - 12, 132, 24, 7)
    ctx.fill()
    ctx.stroke()
    drawText('390PX MOBILE', 0, -ph / 2 + 1, {
      size: 13,
      weight: 900,
      color: S1_PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      track: false,
    })
    ctx.restore()

    if (diagnosticsEnabled) {
      uiRects.push({ x: px, y: py, w: pw, h: ph, name: 's1-mobile-orange-dark' })
      pushProtectedRect(px - 6, py - 16, pw + 18, ph + 28, 4)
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

  // 1. Top Brand Title Row
  const brandX = 50 + shake.dx
  drawAuthenticSquid(ctx, sprites, brandX + 36, 134 + shake.dy, 72, { variant: 'brand', rotation: -0.12 })
  drawText(shot.brandTitle, brandX + 82, 136 + shake.dy, {
    size: 54,
    weight: 900,
    color: S1_PALETTE.ink,
    shadowColor: S1_PALETTE.orange,
    shadowX: 5,
    shadowY: 5,
    baseline: 'middle',
    maxWidth: 560,
  })
  drawText(shot.headline, 1030 + shake.dx, 136 + shake.dy, {
    size: 24,
    weight: 900,
    color: S1_PALETTE.ink,
    align: 'right',
    baseline: 'middle',
    maxWidth: 360,
  })
  pushProtectedRect(brandX - 4, 94, 988, 76, 4)

  // 2. Crisp white plaza summary card (social-safe: no external URLs or install prompts)
  const icX = 50 + shake.dx
  const icY = 178 + shake.dy
  const icW = 980
  const icH = 114
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(icX + 8, icY + 8, icW, icH, 14)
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
  ctx.roundRect(icX + 2, icY + 2, icW * 0.5, 10, [10, 0, 0, 0])
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.cobalt
  ctx.beginPath()
  ctx.roundRect(icX + icW * 0.5, icY + 2, icW * 0.5 - 2, 10, [0, 10, 0, 0])
  ctx.fill()

  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(icX + 18, icY + 22, icW - 36, 48, 9)
  ctx.fill()
  drawText('INKOPOLIS PLAZA · 2015 // 墨街 1 代上线', icX + 36, icY + 47, {
    size: 25,
    weight: 900,
    fontFamily: MONO_STACK,
    color: S1_PALETTE.yellow,
    baseline: 'middle',
    maxWidth: icW - 72,
  })
  drawText('尚兴白昼 · 橙蓝双主场 · Splatfest 午夜祭典', icX + 22, icY + 92, {
    size: 19,
    weight: 900,
    color: '#2B3042',
    baseline: 'middle',
    maxWidth: icW - 220,
  })
  drawText('SPLATOON 1 & 2', icX + icW - 22, icY + 92, {
    size: 17,
    weight: 900,
    color: S1_PALETTE.cobalt,
    align: 'right',
    baseline: 'middle',
  })
  ctx.restore()
  pushProtectedRect(icX - 4, icY - 4, icW + 16, icH + 16, 4)

  // 3. Vertically stacked staggered tilted duel (552 x 383 exact 1.441:1 viewport + 26px header = 552 x 409!)
  // Wide 81px center vertical seam + diagonal stagger guarantees ZERO sidebar text occlusion!
  const slide = (1 - enterU) * 38
  drawComicFrame('s1-workspace-orange-light', 54 - slide + shake.dx, 314 + shake.dy + breath.by, 552, 409, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    tiltDeg: -1.5,
    borderColor: S1_PALETTE.ink,
    borderWidth: 5,
    shadowColor: S1_PALETTE.ink,
    shadowX: 9,
    shadowY: 10,
    radius: 14,
    bgFill: S1_PALETTE.paper,
    headerBar: 'TEAM ORANGE · 尚兴白昼',
    headerBg: S1_PALETTE.orange,
    headerFg: S1_PALETTE.ink,
    headerAlign: 'left',
    headerHeight: 26,
  })

  // Upper-right daylight faction accent stamp in clean breathing corridor
  const urX = 644 + shake.dx
  const urY = 368 + shake.dy
  const urW = 382
  const urH = 264
  ctx.save()
  ctx.fillStyle = S1_PALETTE.ink
  ctx.beginPath()
  ctx.roundRect(urX + 6, urY + 6, urW, urH, 14)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.paperCard
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(urX, urY, urW, urH, 14)
  ctx.fill()
  ctx.stroke()
  drawAuthenticSquid(ctx, sprites, urX + urW / 2, urY + 86, 108, { variant: 'brand', rotation: 0.12 })
  drawText('DAYLIGHT PLAZA', urX + urW / 2, urY + 178, {
    size: 26,
    weight: 900,
    color: S1_PALETTE.orangeDeep,
    align: 'center',
    baseline: 'middle',
    maxWidth: urW - 28,
  })
  drawText('暖纸白昼 · 橙蓝自由切换', urX + urW / 2, urY + 220, {
    size: 21,
    weight: 700,
    color: S1_PALETTE.ink,
    align: 'center',
    baseline: 'middle',
    maxWidth: urW - 28,
  })
  ctx.restore()
  pushProtectedRect(urX - 4, urY - 4, urW + 14, urH + 14, 4)

  drawComicFrame('s1-workspace-blue-dark', 474 + slide + shake.dx, 804 + shake.dy - breath.by, 552, 409, {
    fit: 'cover',
    anchorX: 0.5,
    anchorY: 0.5,
    tiltDeg: 1.5,
    doubleNeon: [S1_PALETTE.cobalt, S1_PALETTE.yellow],
    borderWidth: 4.5,
    shadowColor: S1_PALETTE.inkDeep,
    shadowX: 9,
    shadowY: 10,
    radius: 14,
    bgFill: S1_PALETTE.nightBg,
    headerBar: 'TEAM BLUE · 午夜祭典',
    headerBg: S1_PALETTE.cobalt,
    headerFg: S1_PALETTE.cream,
    headerAlign: 'right',
    headerHeight: 26,
  })

  // Lower-left midnight faction accent stamp in clean breathing corridor
  const llX = 54 + shake.dx
  const llY = 890 + shake.dy
  const llW = 382
  const llH = 264
  ctx.save()
  ctx.fillStyle = S1_PALETTE.inkDeep
  ctx.beginPath()
  ctx.roundRect(llX + 6, llY + 6, llW, llH, 14)
  ctx.fill()
  ctx.fillStyle = S1_PALETTE.nightSurface
  ctx.strokeStyle = S1_PALETTE.cobalt
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(llX, llY, llW, llH, 14)
  ctx.fill()
  ctx.stroke()
  drawAuthenticSquid(ctx, sprites, llX + llW / 2, llY + 86, 108, { variant: 'brand-blue', rotation: -0.12 })
  drawText('SPLATFEST NIGHT', llX + llW / 2, llY + 178, {
    size: 26,
    weight: 900,
    color: S1_PALETTE.yellow,
    align: 'center',
    baseline: 'middle',
    maxWidth: llW - 28,
  })
  drawText('深靛夜空 · 全组件霓虹校准', llX + llW / 2, llY + 220, {
    size: 21,
    weight: 700,
    color: S1_PALETTE.cream,
    align: 'center',
    baseline: 'middle',
    maxWidth: llW - 28,
  })
  ctx.restore()
  pushProtectedRect(llX - 4, llY - 4, llW + 14, llH + 14, 4)

  // Sharp 01 Zapfish Lightning Emblem nestled cleanly on the diagonal seam (ZERO sidebar text occlusion!)
  const badgeCX = 418 + shake.dx
  const badgeCY = 776 + shake.dy + breath.by * 0.4
  const badgeScale = easeOutBack(clamp((localT - 0.15) / 0.4), 1.45) * 0.68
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

  drawZapfishBolt(ctx, -66, -66, -34, -28, 801, { segments: 4, jitter: 8, width: 6, outline: true })
  drawZapfishBolt(ctx, 34, 28, 64, 62, 809, { segments: 4, jitter: 8, width: 6, outline: true })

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
  pushProtectedRect(badgeCX - 82, badgeCY - 82, 164, 164, 4)

  // 4. Bottom Judd-style undulating ink-wave Turf War settlement bar (y: 1236..1384, strictly <= 1396!)
  const barX = 50 + shake.dx
  const barY = 1236 + shake.dy
  const barW = 980
  const barH = 148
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
  ctx.roundRect(barX + 7, barY + 7, barW, barH, 16)
  ctx.fill()

  ctx.fillStyle = S1_PALETTE.ink
  ctx.strokeStyle = locked ? S1_PALETTE.yellow : S1_PALETTE.cream
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW, barH, 16)
  ctx.fill()
  ctx.stroke()

  const inX = barX + 18
  const inY = barY + 64
  const inW = barW - 36
  const inH = 66
  const splitX = inX + inW * orangeShare
  const wavePhase = locked ? 0 : (t - shot.turfFightStart) * 8

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(inX, inY, inW, inH, 10)
  ctx.clip()

  const oBarGrad = ctx.createLinearGradient(inX, inY, inX, inY + inH)
  oBarGrad.addColorStop(0, '#FFA336')
  oBarGrad.addColorStop(0.42, S1_PALETTE.orange)
  oBarGrad.addColorStop(1, '#D65A00')
  ctx.fillStyle = oBarGrad
  ctx.fillRect(inX, inY, splitX - inX + 76, inH)

  const waveSteps = 28
  const wavePts = []
  for (let i = 0; i <= waveSteps; i++) {
    const u = i / waveSteps
    const wy = inY + u * inH
    const waveCrest = Math.sin(u * Math.PI * 3.5 + wavePhase + 0.5) * 24 + Math.cos(u * Math.PI * 7.5 - wavePhase * 0.6) * 10
    const slantBias = (0.5 - u) * 30
    wavePts.push([splitX + waveCrest + slantBias, wy])
  }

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

  ctx.fillStyle = 'rgba(255, 251, 231, 0.24)'
  ctx.fillRect(inX, inY + 5, inW, 12)

  ctx.fillStyle = 'rgba(20, 22, 31, 0.1)'
  for (let sx = inX - 40; sx < inX + inW + 40; sx += 40) {
    ctx.beginPath()
    ctx.moveTo(sx, inY)
    ctx.lineTo(sx + 13, inY)
    ctx.lineTo(sx - 5, inY + inH)
    ctx.lineTo(sx - 18, inY + inH)
    ctx.closePath()
    ctx.fill()
  }

  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const dy = inY + ((i + 0.5) / 8) * inH
    const dx = splitX + side * (38 + (i % 3) * 14)
    ctx.fillStyle = side < 0 ? S1_PALETTE.cobalt : S1_PALETTE.orange
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(dx, dy, 8.5, 4.5, side * 0.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  ctx.beginPath()
  ctx.moveTo(wavePts[0][0], wavePts[0][1])
  for (let i = 1; i < wavePts.length; i++) ctx.lineTo(wavePts[i][0], wavePts[i][1])
  ctx.strokeStyle = S1_PALETTE.inkDeep
  ctx.lineWidth = 10
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.strokeStyle = S1_PALETTE.yellow
  ctx.lineWidth = 4.5
  ctx.stroke()
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 1.8
  ctx.stroke()

  ctx.restore()

  ctx.strokeStyle = S1_PALETTE.cream
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(inX, inY, inW, inH, 10)
  ctx.stroke()

  drawText(`ORANGE ${oPct}% · ${oPts}p`, inX + 8, barY + 32, {
    size: 24,
    weight: 900,
    color: S1_PALETTE.orangeBright,
    baseline: 'middle',
    maxWidth: 310,
  })
  drawText(`${bPts}p · ${bPct}% BLUE`, inX + inW - 8, barY + 32, {
    size: 24,
    weight: 900,
    color: S1_PALETTE.blueBright,
    align: 'right',
    baseline: 'middle',
    maxWidth: 310,
  })

  // Electric VS spark medallion at clash point
  ctx.save()
  ctx.translate(splitX, inY + inH / 2)
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const r = i % 2 === 0 ? 30 : 19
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
    size: 22,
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
  ctx.translate(W / 2 + shake.dx, barY + 30)
  ctx.scale(stampScale, stampScale)
  const stW = 280
  const stH = 40
  ctx.fillStyle = S1_PALETTE.yellow
  ctx.strokeStyle = S1_PALETTE.ink
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(-stW / 2, -stH / 2, stW, stH, 10)
  ctx.fill()
  ctx.stroke()
  drawText(shot.dualGenBadge, 0, 1, {
    size: 20,
    weight: 900,
    color: S1_PALETTE.ink,
    align: 'center',
    baseline: 'middle',
    maxWidth: stW - 22,
  })
  ctx.restore()

  ctx.restore()
  pushProtectedRect(barX - 4, barY - 6, barW + 16, barH + 16, 4)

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
  const cssW = Math.max(270, Math.min(window.innerWidth || 540, ((window.innerHeight || 720) * 3) / 4))
  const targetW = Math.round(cssW * dpr)
  const targetH = Math.round((cssW * 4 * dpr) / 3)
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
      diagnosticsEnabled = false
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.save()
        ctx.translate(W * 0.5, H * 0.5)
        ctx.rotate(chargerSplit.angleRad)
        ctx.beginPath()
        if (side < 0) ctx.rect(-H * 1.5, -H * 1.5, H * 3, H * 1.5)
        else ctx.rect(-H * 1.5, 0, H * 3, H * 1.5)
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
    const clipped = applyS1VerticalTransitionClip(ctx, activeTransition, activeTransition.progress, W, H)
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
    transitionDiag = renderS1VerticalTransition(ctx, activeTransition, activeTransition.progress, W, H, sprites)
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
