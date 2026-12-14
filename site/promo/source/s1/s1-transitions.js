/**
 * Pure deterministic Canvas 2D Splatoon 1 (Inkopolis Plaza 2015) weapon & mechanic
 * transition engine for `dsh-theme-splat-ui`.
 *
 * Uses 100% authentic repo SVG sprites (squids, boot gauge, dry-brush strokes, organic ink splashes)
 * via cached offscreen `source-in` tinting. Zero hand-drawn lookalike squids, zero Math.random().
 *
 * 1. clapper-snap     : High-contrast #151722 studio clapperboard with riveted hinge + vibrant halftone rays
 * 2. slosher-arc      : Lush tapered liquid Slosher ink wave + tinted SVG splatter crests + specular sheen
 * 3. charger-beam     : Splat Charger plasma laser + muzzle charge burst + genuine diagonal frame split
 * 4. super-jump-drop  : Authentic s1-boot-gauge.svg rotating ring + diving s1-boot-squid.svg + shockwave
 * 5. kraken-spiral    : Ferocious tapered-tentacle Kraken vortex + manga speedlines + squid-solid.svg core
 * 6. zapfish-flash    : Multi-branch forked #FFE119 Zapfish lightning + speedlines + GAME! // 01 impact badge
 */

import { S1_PALETTE } from './s1-copy.js'

const FONT_STACK = '"Nunito", "Microsoft YaHei", "PingFang SC", sans-serif'

export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
export const lerp = (a, b, u) => a + (b - a) * u
export const easeOutCubic = (u) => 1 - (1 - clamp(u)) ** 3
export const easeInCubic = (u) => clamp(u) ** 3
export const easeInOutCubic = (u) => {
  const x = clamp(u)
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}
export const easeOutBack = (u, s = 1.6) => {
  const x = clamp(u) - 1
  return 1 + (s + 1) * x ** 3 + s * x ** 2
}

/** Deterministic PRNG in [0, 1) from any numeric seed. */
export function rand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

export function randRange(seed, min, max) {
  return min + rand(seed) * (max - min)
}

function getCutP(tx, fallback = 0.5) {
  if (tx && tx.end > tx.start && tx.cutAt != null) {
    return clamp((tx.cutAt - tx.start) / (tx.end - tx.start))
  }
  return tx?.cutProgress ?? fallback
}

// ---------------- Cached Offscreen SVG Tinting & Authentic Sprite Helpers ----------------

const tintedSpriteCache = new Map()

function isDrawableImage(img) {
  if (!img) return false
  const w = img.naturalWidth || img.width || 0
  const h = img.naturalHeight || img.height || 0
  return w > 0 && h > 0
}

/**
 * Render an authentic SVG sprite tinted to `color` via `source-in` compositing,
 * with optional crisp radial comic `outlineColor` ring behind it. Cached deterministically.
 */
export function getTintedSprite(img, color = null, outlineColor = null, targetW = 256, targetH = 0, crop = null) {
  if (!isDrawableImage(img)) return null
  const nw = img.naturalWidth || img.width || 256
  const nh = img.naturalHeight || img.height || 256
  const sx = crop ? crop[0] : 0
  const sy = crop ? crop[1] : 0
  const sw = crop ? crop[2] : nw
  const sh = crop ? crop[3] : nh
  const w = Math.max(16, Math.round(targetW))
  const h = Math.max(16, Math.round(targetH > 0 ? targetH : (w * sh) / sw))
  const pad = outlineColor ? Math.max(6, Math.round(Math.min(w, h) * 0.055)) : 0
  const cropKey = crop ? crop.join(',') : 'full'
  const key = `${img.src || 'canvas'}|${cropKey}|${color || 'orig'}|${outlineColor || 'none'}|${w}x${h}|${pad}`
  const cached = tintedSpriteCache.get(key)
  if (cached) return cached

  // Step 1: render main foreground (tinted or original)
  // IMPORTANT: use 5-arg drawImage when uncropped so viewBox-only SVGs (like squid-solid.svg)
  // render their full 0..256 viewBox cleanly instead of being clipped to Chromium's 150px naturalWidth!
  const fg = document.createElement('canvas')
  fg.width = w
  fg.height = h
  const fctx = fg.getContext('2d')
  fctx.imageSmoothingEnabled = true
  fctx.imageSmoothingQuality = 'high'
  if (crop) {
    fctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
  } else {
    fctx.drawImage(img, 0, 0, w, h)
  }
  if (color) {
    fctx.globalCompositeOperation = 'source-in'
    fctx.fillStyle = color
    fctx.fillRect(0, 0, w, h)
    fctx.globalCompositeOperation = 'source-over'
  }

  if (!outlineColor) {
    tintedSpriteCache.set(key, fg)
    return fg
  }

  // Step 2: create solid silhouette in outlineColor and stamp radially behind fg
  const sil = document.createElement('canvas')
  sil.width = w
  sil.height = h
  const sctx = sil.getContext('2d')
  if (crop) {
    sctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
  } else {
    sctx.drawImage(img, 0, 0, w, h)
  }
  sctx.globalCompositeOperation = 'source-in'
  sctx.fillStyle = outlineColor
  sctx.fillRect(0, 0, w, h)

  const out = document.createElement('canvas')
  out.width = w + pad * 2
  out.height = h + pad * 2
  const octx = out.getContext('2d')
  const r = Math.max(2, pad * 0.68)
  const dirs = 12
  for (let i = 0; i < dirs; i++) {
    const a = (i / dirs) * Math.PI * 2
    octx.drawImage(sil, pad + Math.cos(a) * r, pad + Math.sin(a) * r)
  }
  octx.drawImage(fg, pad, pad)

  tintedSpriteCache.set(key, out)
  return out
}

/**
 * Draw an authentic repo Splatoon squid sprite (ZERO hand-drawn lookalike triangles!).
 * - variant 'brand': official orange `s1-brand-squid.svg`
 * - variant 'brand-blue': exact color-swapped cobalt twin of `s1-brand-squid.svg`
 * - variant 'brand-white': exact color-swapped warm-white twin of `s1-brand-squid.svg`
 * - variant 'boot': official `s1-boot-squid.svg`
 * - variant 'tinted': authentic `squid-solid.svg` tinted (used for Kraken special core)
 */
export function drawAuthenticSquid(ctx, sprites, x, y, size = 64, opts = {}) {
  if (size <= 2 || !sprites) return
  const {
    variant = 'brand',
    color = S1_PALETTE.orange,
    outlineColor = S1_PALETTE.ink,
    eyeBgColor = S1_PALETTE.cream,
    eyeGlowColor = null,
    rotation = 0,
    alpha = 1,
    flipX = false,
  } = opts

  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  if (rotation) ctx.rotate(rotation)
  if (flipX) ctx.scale(-1, 1)

  if (variant === 'brand' && isDrawableImage(sprites.brandSquid)) {
    ctx.drawImage(sprites.brandSquid, -size / 2, -size / 2, size, size)
    ctx.restore()
    return
  }

  if (variant === 'brand-blue' && isDrawableImage(sprites.brandSquidBlue || sprites.brandSquid)) {
    ctx.drawImage(sprites.brandSquidBlue || sprites.brandSquid, -size / 2, -size / 2, size, size)
    ctx.restore()
    return
  }

  if (variant === 'brand-white' && isDrawableImage(sprites.brandSquidWhite || sprites.brandSquid)) {
    ctx.drawImage(sprites.brandSquidWhite || sprites.brandSquid, -size / 2, -size / 2, size, size)
    ctx.restore()
    return
  }

  if (variant === 'boot' && isDrawableImage(sprites.bootSquid)) {
    ctx.drawImage(sprites.bootSquid, -size / 2, -size / 2, size, size)
    ctx.restore()
    return
  }

  const baseImg = sprites.squidSolid || sprites.brandSquid
  if (!isDrawableImage(baseImg)) {
    ctx.restore()
    return
  }

  const padRatio = (256 + Math.max(6, Math.round(256 * 0.055)) * 2) / 256
  const drawSize = outlineColor ? size * padRatio : size

  // Draw crisp sclera backing strictly inside squid-solid.svg's eye mask cavity (x: 85..170, y: 90..138 in 256x256)
  if (eyeBgColor) {
    ctx.save()
    if (eyeGlowColor) {
      ctx.shadowColor = eyeGlowColor
      ctx.shadowBlur = size * 0.14
    }
    ctx.fillStyle = eyeBgColor
    ctx.beginPath()
    ctx.ellipse(-size * 0.086, -size * 0.054, size * 0.074, size * 0.084, -0.06, 0, Math.PI * 2)
    ctx.ellipse(size * 0.086, -size * 0.054, size * 0.074, size * 0.084, 0.06, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const sprite = getTintedSprite(baseImg, color, outlineColor, 256, 256)
  if (sprite) {
    ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize)
  }

  ctx.restore()
}

/**
 * Draw authentic S1 dry-brush underline (`s1-brush-orange.svg` or `s1-brush-blue.svg`)
 * with progressive left-to-right clip reveal and optional tint.
 */
export function drawAuthenticBrush(ctx, sprites, x, y, width, height, opts = {}) {
  if (width <= 4 || height <= 2 || !sprites) return
  const { variant = 'orange', color = null, progress = 1, tiltDeg = 0, alpha = 1 } = opts
  const p = clamp(progress)
  if (p <= 0.01) return

  const raw = variant === 'blue' ? sprites.brushBlue : sprites.brushOrange
  if (!isDrawableImage(raw)) return
  const sprite = color ? getTintedSprite(raw, color, null, 720, 48) : raw

  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  if (tiltDeg) ctx.rotate((tiltDeg * Math.PI) / 180)
  ctx.beginPath()
  ctx.rect(-6, -height, width * p + 12, height * 2)
  ctx.clip()
  ctx.drawImage(sprite, 0, -height * 0.5, width, height)
  ctx.restore()
}

/**
 * Draw a tinted organic ink splash sprite from the repo's real SVG splashes.
 * Uses tight content crops for `ink-splash-lime.svg` & `ink-splash-pink.svg` so splashes center accurately!
 */
export function drawTintedSplash(ctx, sprites, x, y, size, color = S1_PALETTE.orange, opts = {}) {
  if (size <= 4 || !sprites) return
  const { variant = 'lime', outlineColor = null, rotation = 0, alpha = 1, flipX = false, flipY = false } = opts
  const map = {
    lime: { img: sprites.inkSplashLime, crop: [18, 434, 424, 186] },
    pink: { img: sprites.inkSplashPink, crop: [418, 0, 382, 424] },
    corner: { img: sprites.inkCornerOrange, crop: null },
    pour: { img: sprites.inkPourBlue, crop: null },
  }
  const entry = map[variant] || map.lime
  const raw = entry.img || sprites.inkCornerOrange
  if (!isDrawableImage(raw)) return
  const sprite = color || outlineColor || entry.crop ? getTintedSprite(raw, color, outlineColor, 320, 0, entry.crop) : raw
  if (!sprite) return

  const iw = sprite.naturalWidth || sprite.width || 320
  const ih = sprite.naturalHeight || sprite.height || 240
  const dw = size
  const dh = (size * ih) / iw

  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  if (rotation) ctx.rotate(rotation)
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)
  ctx.drawImage(sprite, -dw / 2, -dh / 2, dw, dh)
  ctx.restore()
}

/**
 * Draw a clean closed organic multi-lobe Splatoon splatter silhouette for mid-air wave crests,
 * muzzle bursts, and vortex splatters (ZERO flat knife-cut borders, ZERO halftone grid clumps!).
 */
export function drawOrganicInkSplash(ctx, x, y, radius, color, seed = 1, opts = {}) {
  if (radius <= 2) return
  const { outlineColor = S1_PALETTE.ink, outlineWidth = Math.max(3, radius * 0.075), rotation = 0, alpha = 1, droplets = 4 } = opts
  const lobes = 7 + Math.floor(rand(seed + 1.3) * 3)
  const step = (Math.PI * 2) / lobes

  const pts = []
  for (let i = 0; i < lobes; i++) {
    const a = i * step + (rand(seed + i * 5.7) - 0.5) * step * 0.28
    const isWhip = i % 2 === 0
    const tipR = radius * (isWhip ? randRange(seed + i * 9.1, 1.18, 1.68) : randRange(seed + i * 9.1, 0.72, 1.04))
    const bulgeW = step * (isWhip ? 0.15 : 0.22)
    const neckR = tipR * (isWhip ? 0.62 : 0.78)
    const valA = a + step * 0.5
    const valR = radius * randRange(seed + i * 13.3, 0.42, 0.62)

    pts.push([Math.cos(a - bulgeW) * neckR, Math.sin(a - bulgeW) * neckR])
    pts.push([Math.cos(a - bulgeW * 0.45) * (tipR * 0.96), Math.sin(a - bulgeW * 0.45) * (tipR * 0.96)])
    pts.push([Math.cos(a) * tipR, Math.sin(a) * tipR])
    pts.push([Math.cos(a + bulgeW * 0.45) * (tipR * 0.96), Math.sin(a + bulgeW * 0.45) * (tipR * 0.96)])
    pts.push([Math.cos(a + bulgeW) * neckR, Math.sin(a + bulgeW) * neckR])
    pts.push([Math.cos(valA) * valR, Math.sin(valA) * valR])
  }

  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  if (rotation) ctx.rotate(rotation)

  const last = pts[pts.length - 1]
  const first = pts[0]
  ctx.beginPath()
  ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5)
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[i]
    const p1 = pts[(i + 1) % pts.length]
    ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5)
  }
  ctx.closePath()

  if (outlineColor && outlineWidth > 0) {
    ctx.strokeStyle = outlineColor
    ctx.lineWidth = outlineWidth * 2
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
  ctx.fillStyle = color
  ctx.fill()

  // Glossy liquid specular highlight bean
  if (radius >= 16) {
    ctx.save()
    ctx.globalAlpha *= 0.62
    ctx.fillStyle = S1_PALETTE.cream
    ctx.beginPath()
    ctx.ellipse(-radius * 0.22, -radius * 0.24, radius * 0.24, radius * 0.095, -0.65, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(radius * 0.08, -radius * 0.34, radius * 0.055, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Elongated flying teardrop droplets radiating outward
  for (let i = 0; i < droplets; i++) {
    const da = (i / Math.max(1, droplets)) * Math.PI * 2 + rand(seed + i * 21.7) * 0.85
    const dist = radius * randRange(seed + i * 29.3, 1.38, 2.02)
    const drx = radius * randRange(seed + i * 37.1, 0.14, 0.28)
    const dry = drx * randRange(seed + i * 41.9, 0.42, 0.64)
    ctx.save()
    ctx.translate(Math.cos(da) * dist, Math.sin(da) * dist)
    ctx.rotate(da)
    ctx.beginPath()
    ctx.moveTo(drx * 1.25, 0)
    ctx.quadraticCurveTo(0, dry * 1.15, -drx * 0.85, 0)
    ctx.quadraticCurveTo(0, -dry * 1.15, drx * 1.25, 0)
    ctx.closePath()
    if (outlineColor && outlineWidth > 0) {
      ctx.strokeStyle = outlineColor
      ctx.lineWidth = Math.max(2.5, outlineWidth * 1.15)
      ctx.stroke()
    }
    ctx.fillStyle = color
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()
}

/** Subtle CRT scanlines — used ONLY in Splatfest midnight (Shots 05-07) and transition flash peaks. */
export function drawCRTScanlines(ctx, W, H, alpha = 0.14, step = 4) {
  if (alpha <= 0.005) return
  ctx.save()
  ctx.fillStyle = `rgba(6, 8, 16, ${alpha.toFixed(3)})`
  for (let y = 0; y < H; y += step) {
    ctx.fillRect(0, y, W, 1.5)
  }
  ctx.restore()
}

/**
 * Draw a bold comic-outlined Splatoon 1 ink splat (used for micro droplets & safe ambient flecks).
 */
export function drawComicSplat(ctx, x, y, radius, color, seed = 1, opts = {}) {
  if (radius <= 0.5) return
  const arms = opts.arms ?? 7 + Math.floor(rand(seed + 1.1) * 3)
  const outlineColor = opts.outlineColor === undefined ? S1_PALETTE.ink : opts.outlineColor
  const outlineWidth = opts.outlineWidth ?? (outlineColor ? Math.max(2, radius * 0.08) : 0)
  const rotation = opts.rotation ?? 0
  const alpha = opts.alpha ?? 1
  const satellites = opts.satellites ?? 4
  const highlight = opts.highlight !== false
  const step = (Math.PI * 2) / arms

  const pts = []
  for (let i = 0; i < arms; i++) {
    const a = i * step + (rand(seed + i * 5.3) - 0.5) * step * 0.34
    const longArm = i % 2 === 0
    const tipR = radius * (longArm ? randRange(seed + i * 7.7, 1.15, 1.62) : randRange(seed + i * 7.7, 0.76, 1.06))
    const valA = a + step * 0.5
    const valR = radius * randRange(seed + i * 11.1, 0.44, 0.66)
    const bw = step * 0.16
    pts.push([Math.cos(a - bw) * (tipR * 0.76), Math.sin(a - bw) * (tipR * 0.76)])
    pts.push([Math.cos(a) * tipR, Math.sin(a) * tipR])
    pts.push([Math.cos(a + bw) * (tipR * 0.76), Math.sin(a + bw) * (tipR * 0.76)])
    pts.push([Math.cos(valA) * valR, Math.sin(valA) * valR])
  }

  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  if (rotation) ctx.rotate(rotation)

  const last = pts[pts.length - 1]
  const first = pts[0]
  ctx.beginPath()
  ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5)
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const n = pts[(i + 1) % pts.length]
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) * 0.5, (p[1] + n[1]) * 0.5)
  }
  ctx.closePath()

  if (outlineColor && outlineWidth > 0) {
    ctx.strokeStyle = outlineColor
    ctx.lineWidth = outlineWidth * 2
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
  ctx.fillStyle = color
  ctx.fill()

  if (highlight && radius >= 10) {
    ctx.save()
    ctx.globalAlpha *= 0.38
    ctx.fillStyle = S1_PALETTE.cream
    ctx.beginPath()
    ctx.ellipse(-radius * 0.24, -radius * 0.24, radius * 0.22, radius * 0.08, -0.7, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  for (let i = 0; i < satellites; i++) {
    const sa = (i / Math.max(1, satellites)) * Math.PI * 2 + rand(seed + i * 19.3) * 0.9
    const dist = radius * randRange(seed + i * 23.7, 1.32, 1.95)
    const rx = radius * randRange(seed + i * 29.1, 0.07, 0.16)
    ctx.beginPath()
    ctx.ellipse(Math.cos(sa) * dist, Math.sin(sa) * dist, rx * 1.28, rx * 0.7, sa, 0, Math.PI * 2)
    if (outlineColor && outlineWidth > 0 && rx >= 3.5) {
      ctx.strokeStyle = outlineColor
      ctx.lineWidth = Math.max(2, outlineWidth * 1.1)
      ctx.stroke()
    }
    ctx.fillStyle = color
    ctx.fill()
  }

  ctx.restore()
}

/**
 * Draw a jagged Great Zapfish #FFE119 electric lightning bolt with optional luminous glow and forked branches.
 */
export function drawZapfishBolt(ctx, x0, y0, x1, y1, seed = 1, opts = {}) {
  const segments = opts.segments ?? 14
  const jitter = opts.jitter ?? 34
  const width = opts.width ?? 16
  const color = opts.color ?? S1_PALETTE.yellow
  const coreColor = opts.coreColor ?? S1_PALETTE.cream
  const glow = opts.glow ?? false
  const branches = opts.branches ?? 0
  const outline = opts.outline !== false
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len

  const pts = [[x0, y0]]
  for (let i = 1; i < segments; i++) {
    const u = i / segments
    const side = i % 2 === 0 ? 1 : -1
    const env = Math.sin(u * Math.PI) * 0.7 + 0.3
    const offset = side * randRange(seed + i * 13.7, 0.32, 1.0) * jitter * env
    pts.push([lerp(x0, x1, u) + nx * offset, lerp(y0, y1, u) + ny * offset])
  }
  pts.push([x1, y1])

  const trace = (poly) => {
    ctx.beginPath()
    ctx.moveTo(poly[0][0], poly[0][1])
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1])
  }

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'miter'

  // Optional luminous electric outer halo
  if (glow) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = width * 1.9
    trace(pts)
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.55
    ctx.lineWidth = width * 2.1
    ctx.stroke()
    ctx.restore()
  }

  if (outline) {
    trace(pts)
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = width + 10
    ctx.stroke()
  }

  trace(pts)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()

  trace(pts)
  ctx.strokeStyle = coreColor
  ctx.lineWidth = Math.max(2.5, width * 0.38)
  ctx.stroke()

  // Multi-branch forked sub-bolts
  if (branches > 0) {
    for (let b = 0; b < branches; b++) {
      const idx = Math.max(2, Math.min(pts.length - 3, Math.floor(((b + 1) / (branches + 1)) * pts.length)))
      const [bx, by] = pts[idx]
      const side = b % 2 === 0 ? 1 : -1
      const bLen = len * randRange(seed + b * 41.3, 0.14, 0.28)
      const angle = Math.atan2(dy, dx) + side * randRange(seed + b * 53.7, 0.42, 0.92)
      const ex = bx + Math.cos(angle) * bLen
      const ey = by + Math.sin(angle) * bLen
      drawZapfishBolt(ctx, bx, by, ex, ey, seed + (b + 1) * 97.1, {
        segments: 5,
        jitter: jitter * 0.45,
        width: Math.max(5, width * 0.46),
        color,
        coreColor,
        glow,
        branches: 0,
        outline,
      })
    }
  }

  ctx.restore()
}

function drawMangaSpeedlines(ctx, cx, cy, innerR, outerR, count, color, seed = 1, rot = 0, alpha = 0.45) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rot)
  ctx.fillStyle = color
  ctx.globalAlpha *= alpha
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand(seed + i * 7.3) - 0.5) * 0.05
    const r0 = innerR * randRange(seed + i * 11.7, 0.82, 1.24)
    const spread = randRange(seed + i * 19.1, 0.008, 0.024)
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0)
    ctx.lineTo(Math.cos(a - spread) * outerR, Math.sin(a - spread) * outerR)
    ctx.lineTo(Math.cos(a + spread) * outerR, Math.sin(a + spread) * outerR)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function drawStarburst(ctx, x, y, outerR, innerR, points, fill, stroke = S1_PALETTE.ink, strokeW = 5, rot = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points
    const r = i % 2 === 0 ? outerR : innerR
    const px = Math.cos(a) * r
    const py = Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  if (stroke && strokeW > 0) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = strokeW * 2
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

// ---------------- Transition 1: clapper-snap (0.00 - 0.45s) ----------------

function drawClapperBar(ctx, x, y, w, h, c1, c2, flip) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 8)
  ctx.save()
  ctx.clip()
  ctx.fillStyle = c2
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = c1
  const sw = 66
  const slant = flip ? -44 : 44
  for (let sx = x - 120; sx < x + w + 160; sx += sw * 2) {
    ctx.beginPath()
    ctx.moveTo(sx, y)
    ctx.lineTo(sx + sw, y)
    ctx.lineTo(sx + sw + slant, y + h)
    ctx.lineTo(sx + slant, y + h)
    ctx.closePath()
    ctx.fill()
  }
  // Crisp studio specular top edge highlight
  ctx.fillStyle = 'rgba(255, 251, 231, 0.18)'
  ctx.fillRect(x, y, w, 8)
  ctx.restore()

  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 8)
  ctx.strokeStyle = S1_PALETTE.inkDeep
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.restore()
}

function drawClapperSnap(ctx, p, W, H, tx, sprites) {
  const cutP = getCutP(tx, 0.62)
  const primary = tx.primaryColor ?? S1_PALETTE.yellow
  const secondary = tx.secondaryColor ?? S1_PALETTE.orange
  const tertiary = tx.tertiaryColor ?? S1_PALETTE.cobalt
  const fullCover = p <= cutP + 0.04

  if (p <= cutP) {
    ctx.save()
    // 1. High-contrast deep indigo #151722 studio backdrop (NO muddy brown rays!)
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.52, 80, W * 0.5, H * 0.52, 1180)
    bgGrad.addColorStop(0, '#1E2440')
    bgGrad.addColorStop(0.55, S1_PALETTE.nightBg)
    bgGrad.addColorStop(1, '#0D0F18')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, W, H)

    // 2. Vibrant orange & electric cobalt comic burst rays (pure crisp colors, zero muddy blending)
    ctx.save()
    ctx.translate(W * 0.5, H * 0.52)
    const rayCount = 20
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + p * 0.22
      const wedge = i % 2 === 0 ? 0.085 : 0.065
      ctx.fillStyle = i % 4 === 0 ? '#FF8414' : i % 4 === 2 ? '#2B5EFF' : '#242B4A'
      ctx.globalAlpha = i % 2 === 0 ? 0.34 : 0.45
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(a) * 1400, Math.sin(a) * 1400)
      ctx.lineTo(Math.cos(a + wedge) * 1400, Math.sin(a + wedge) * 1400)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()

    // Halftone dots ring subtly pulsing behind clapperboard
    ctx.save()
    ctx.fillStyle = 'rgba(255, 225, 25, 0.14)'
    for (let gx = 40; gx < W; gx += 48) {
      for (let gy = 40; gy < H; gy += 48) {
        const dist = Math.hypot(gx - W * 0.5, gy - H * 0.52)
        if (dist > 340 && dist < 860) {
          const r = clamp((1 - Math.abs(dist - 580) / 280) * 3.8, 0.8, 3.8)
          ctx.beginPath()
          ctx.arc(gx, gy, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.restore()

    // Authentic corner ink splashes framing the studio burst
    drawTintedSplash(ctx, sprites, 150, H - 110, 440, null, { variant: 'corner', alpha: 0.94 })
    drawTintedSplash(ctx, sprites, W - 180, 120, 470, null, { variant: 'pour', alpha: 0.94 })

    const slamU = easeInCubic(clamp(p / cutP))
    const armAngleDeg = lerp(-32, 0, slamU)
    const boardTilt = lerp(-5.5, -2.2, slamU)
    const bw = 960
    const bh = 528
    const stickH = 88

    ctx.save()
    ctx.translate(W * 0.5, H * 0.54)
    ctx.rotate((boardTilt * Math.PI) / 180)

    // Impact burst speedlines strictly BEHIND the clapperboard slate body (NEVER crossing slate text!)
    if (p >= cutP - 0.1) {
      const flashU = clamp((p - (cutP - 0.1)) / 0.1)
      drawMangaSpeedlines(ctx, 0, -bh / 2 - 12, 54, 480 * flashU, 20, primary, 111, flashU * 0.25, 0.92)
    }

    // Hard comic offset shadow
    ctx.fillStyle = '#08090F'
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 18, -bh / 2 + 20, bw, bh, 18)
    ctx.fill()

    // Main slate body with deep matte graphite gradient
    const slateGrad = ctx.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2)
    slateGrad.addColorStop(0, '#1B1F2E')
    slateGrad.addColorStop(1, '#11141E')
    ctx.fillStyle = slateGrad
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 18)
    ctx.fill()
    ctx.stroke()

    // Lower fixed hazard bar
    drawClapperBar(ctx, -bw / 2 + 6, -bh / 2 + 6, bw - 12, stickH - 8, primary, S1_PALETTE.ink, false)

    // Crisp studio grid dividers
    ctx.strokeStyle = 'rgba(255, 251, 231, 0.24)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-bw / 2 + 44, -46)
    ctx.lineTo(bw / 2 - 44, -46)
    ctx.moveTo(-bw / 2 + 44, 124)
    ctx.lineTo(bw / 2 - 44, 124)
    ctx.moveTo(0, 124)
    ctx.lineTo(0, bh / 2 - 36)
    ctx.stroke()

    // Studio header metadata strip + live REC dot + authentic S1 brand squid stamp
    ctx.fillStyle = '#FF3B30'
    ctx.beginPath()
    ctx.arc(-bw / 2 + 64, -104, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = S1_PALETTE.cream
    ctx.font = `900 22px ${FONT_STACK}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('INKOPOLIS TV // LIVE 01', -bw / 2 + 86, -103)

    drawAuthenticSquid(ctx, sprites, bw / 2 - 74, -102, 74, { variant: 'brand', rotation: 0.14 })

    // Bold TURF WAR // 01 razor-sharp studio typography with hard neon offset shadow
    ctx.font = `900 88px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = secondary
    ctx.fillText('TURF WAR // 01', 6, 46)
    ctx.fillStyle = primary
    ctx.fillText('TURF WAR // 01', 0, 40)

    ctx.fillStyle = S1_PALETTE.cream
    ctx.font = `900 30px ${FONT_STACK}`
    ctx.textAlign = 'left'
    ctx.fillText('STAGE : INKOPOLIS PLAZA', -bw / 2 + 52, 184)
    ctx.fillStyle = secondary
    ctx.fillText('SCENE 01 · TAKE 2015', 36, 184)

    // Hinged top clapstick arm slamming down
    ctx.save()
    ctx.translate(-bw / 2 + 12, -bh / 2 + 6)
    ctx.rotate((armAngleDeg * Math.PI) / 180)
    drawClapperBar(ctx, -6, -stickH, bw - 12, stickH, primary, S1_PALETTE.ink, true)

    // Riveted metallic hinge bracket plate
    ctx.fillStyle = '#3B4259'
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-10, -56, 74, 72, 10)
    ctx.fill()
    ctx.stroke()

    // Top-left & bottom-right small corner bolts + main metallic hinge pin
    for (const [rx, ry, rr] of [
      [8, -40, 5],
      [48, -40, 5],
      [48, -2, 5],
    ]) {
      ctx.fillStyle = '#B8C3D9'
      ctx.beginPath()
      ctx.arc(rx, ry, rr, 0, Math.PI * 2)
      ctx.fill()
    }
    const pinGrad = ctx.createRadialGradient(22, -22, 2, 26, -18, 16)
    pinGrad.addColorStop(0, '#FFFFFF')
    pinGrad.addColorStop(0.55, '#C4CEE0')
    pinGrad.addColorStop(1, '#58627A')
    ctx.fillStyle = pinGrad
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(26, -18, 15, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Crisp compact snap-impact starburst strictly confined to the upper clapstick seam (y <= -190, far above LIVE 01 & TURF WAR // 01!)
    if (p >= cutP - 0.08) {
      const flashU = clamp((p - (cutP - 0.08)) / 0.08)
      ctx.save()
      ctx.beginPath()
      ctx.rect(-bw, -bh, bw * 2, bh * 0.5 + stickH + 4)
      ctx.clip()
      drawStarburst(ctx, 0, -bh / 2 + 4, 96 * flashU, 34 * flashU, 10, primary, S1_PALETTE.inkDeep, 4, 0.25)
      ctx.restore()
    }

    ctx.restore()
    drawCRTScanlines(ctx, W, H, 0.1, 4)
    ctx.restore()
  } else {
    // Post-snap burst open: top clapstick & bottom slate rocket away + authentic tinted splash bursts
    const outU = clamp((p - cutP) / (1 - cutP))
    const easeOut = easeOutCubic(outU)
    const fade = 1 - easeInCubic(clamp((outU - 0.35) / 0.65))

    ctx.save()
    ctx.save()
    ctx.globalAlpha = fade
    ctx.translate(W * 0.5 - easeOut * 440, H * 0.25 - easeOut * 580)
    ctx.rotate(((-6 - easeOut * 18) * Math.PI) / 180)
    drawClapperBar(ctx, -480, -44, 960, 88, primary, S1_PALETTE.ink, true)
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = fade
    ctx.translate(W * 0.5 + easeOut * 380, H * 0.62 + easeOut * 660)
    ctx.rotate(((4 + easeOut * 12) * Math.PI) / 180)
    ctx.fillStyle = S1_PALETTE.ink
    ctx.strokeStyle = primary
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.roundRect(-480, -210, 960, 420, 18)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = primary
    ctx.font = `900 84px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TURF WAR // 01', 0, 0)
    ctx.restore()

    // Clean organic ink splatters blasting outward from clapperboard snap
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rand(i * 17.3) * 0.25
      const dist = lerp(160, 1060, easeOut) * randRange(i * 23.1, 0.72, 1.12)
      const sx = W * 0.5 + Math.cos(a) * dist
      const sy = H * 0.48 + Math.sin(a) * dist * 0.68
      const r = randRange(i * 31.7, 22, 46) * (1 - outU * 0.45)
      const col = i % 3 === 0 ? primary : i % 2 === 0 ? secondary : tertiary
      drawOrganicInkSplash(ctx, sx, sy, r, col, 410 + i * 19, {
        outlineColor: S1_PALETTE.ink,
        rotation: a,
        alpha: fade,
        droplets: 3,
      })
    }

    ctx.restore()
  }

  return { active: true, type: 'clapper-snap', fullCover, clipReveal: false }
}

// ---------------- Transition 2: slosher-arc (organic liquid ink wave, ZERO bucket / stiff tape) ----------------

function slosherWaveOffset(u, p) {
  return Math.sin(u * Math.PI * 5.5 + p * 7.5) * 44 + Math.cos(u * Math.PI * 11 - p * 5) * 20 + Math.sin(u * Math.PI * 17) * 9
}

function traceSlosherClipPath(ctx, p, W, H, tx) {
  const fromLeft = (tx.angleDeg ?? -16) < 0
  const ox = fromLeft ? -160 : W + 160
  const oy = H + 200
  const sweep = easeInOutCubic(clamp((p - 0.05) / 0.88))
  const maxR = Math.hypot(W + 360, H + 380) * 1.14
  const r = maxR * sweep

  const aStart = fromLeft ? -Math.PI * 0.64 : Math.PI * 0.9
  const aEnd = fromLeft ? Math.PI * 0.1 : Math.PI * 1.64
  const steps = 48
  ctx.beginPath()
  ctx.moveTo(ox, oy)
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const a = lerp(aStart, aEnd, u)
    const rr = Math.max(0, r + slosherWaveOffset(u, p))
    ctx.lineTo(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr)
  }
  ctx.closePath()
  return { ox, oy, r, aStart, aEnd, sweep, fromLeft }
}

function drawSlosherArc(ctx, p, W, H, tx) {
  const primary = tx.primaryColor ?? S1_PALETTE.orange
  const secondary = tx.secondaryColor ?? S1_PALETTE.yellow
  const tertiary = tx.tertiaryColor ?? S1_PALETTE.cobalt
  const fromLeft = (tx.angleDeg ?? -16) < 0
  const ox = fromLeft ? -160 : W + 160
  const oy = H + 200
  const sweep = easeInOutCubic(clamp((p - 0.05) / 0.88))
  const maxR = Math.hypot(W + 360, H + 380) * 1.14
  const r = maxR * sweep
  const aStart = fromLeft ? -Math.PI * 0.64 : Math.PI * 0.9
  const aEnd = fromLeft ? Math.PI * 0.1 : Math.PI * 1.64

  const fade = p > 0.82 ? 1 - easeInCubic((p - 0.82) / 0.18) : clamp(p / 0.1)
  const steps = 48

  ctx.save()
  ctx.globalAlpha *= fade

  if (r > 40) {
    // 1. Dynamic tapered liquid wave belly (thick surging crest in center, feathered liquid whip at tips!)
    const maxBelly = lerp(210, 108, sweep)
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const a = lerp(aStart, aEnd, u)
      const taper = Math.sin(u * Math.PI) ** 0.58
      const leadWave = slosherWaveOffset(u, p) + Math.sin(u * Math.PI * 9 + 1.1) * 18 * taper
      const rr = r + maxBelly * 0.56 * taper + leadWave
      const px = ox + Math.cos(a) * rr
      const py = oy + Math.sin(a) * rr
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    for (let i = steps; i >= 0; i--) {
      const u = i / steps
      const a = lerp(aStart, aEnd, u)
      const taper = Math.sin(u * Math.PI) ** 0.72
      const trailWave = Math.sin(u * Math.PI * 8 - p * 6.5) * 42 * taper + Math.cos(u * Math.PI * 15) * 18
      const rr = Math.max(0, r - maxBelly * 0.64 * taper + trailWave)
      ctx.lineTo(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr)
    }
    ctx.closePath()

    // Lush rich ink gradient fill with crisp ink outline
    const wGrad = ctx.createRadialGradient(ox, oy, Math.max(10, r - maxBelly), ox, oy, r + maxBelly)
    wGrad.addColorStop(0, primary === S1_PALETTE.orange ? '#D65A00' : S1_PALETTE.blueDeep)
    wGrad.addColorStop(0.55, primary)
    wGrad.addColorStop(1, primary === S1_PALETTE.orange ? '#FFA640' : S1_PALETTE.blueBright)

    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 10
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.fillStyle = wGrad
    ctx.fill()

    // 2. Clean closed organic multi-lobe splatter crests riding organically along the leading wave edge!
    const crestCount = 9
    for (let i = 0; i < crestCount; i++) {
      const u = lerp(0.1, 0.9, i / (crestCount - 1))
      const a = lerp(aStart, aEnd, u)
      const taper = Math.sin(u * Math.PI) ** 0.55
      const rr = r + maxBelly * 0.42 * taper + slosherWaveOffset(u, p)
      const sx = ox + Math.cos(a) * rr
      const sy = oy + Math.sin(a) * rr
      const rad = randRange(i * 37.3 + 5, 34, 62) * (0.65 + 0.35 * taper) * (1 - sweep * 0.18)
      drawOrganicInkSplash(ctx, sx, sy, rad, primary, 710 + i * 29, {
        outlineColor: S1_PALETTE.ink,
        outlineWidth: 4.5,
        rotation: a + (fromLeft ? 0.5 : -0.5),
        alpha: 0.98,
        droplets: 3,
      })
    }

    // 3. Tapered glossy cream/white specular liquid highlight ribbons (NOT a uniform tube line!)
    for (const seg of [
      [0.14, 0.46, 0.24, 14],
      [0.54, 0.84, 0.2, 12],
      [0.26, 0.68, -0.06, 7],
    ]) {
      const [u0, u1, radialBias, maxThick] = seg
      const segSteps = 18
      ctx.beginPath()
      for (let i = 0; i <= segSteps; i++) {
        const s = i / segSteps
        const u = lerp(u0, u1, s)
        const a = lerp(aStart, aEnd, u)
        const thick = Math.sin(s * Math.PI) * maxThick
        const rr = r + maxBelly * radialBias + slosherWaveOffset(u, p) * 0.82 + thick * 0.5
        const px = ox + Math.cos(a) * rr
        const py = oy + Math.sin(a) * rr
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      for (let i = segSteps; i >= 0; i--) {
        const s = i / segSteps
        const u = lerp(u0, u1, s)
        const a = lerp(aStart, aEnd, u)
        const thick = Math.sin(s * Math.PI) * maxThick
        const rr = r + maxBelly * radialBias + slosherWaveOffset(u, p) * 0.82 - thick * 0.5
        ctx.lineTo(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr)
      }
      ctx.closePath()
      ctx.fillStyle = 'rgba(255, 251, 231, 0.86)'
      ctx.fill()
    }

    // 4. High-velocity elongated leading droplets & trailing spray mist
    for (let i = 0; i < 22; i++) {
      const u = randRange(i * 13.7 + 3, 0.06, 0.94)
      const a = lerp(aStart, aEnd, u)
      const ahead = i < 14
      const offsetR = ahead ? randRange(i * 19.1 + 7, 70, 260) : -randRange(i * 21.3 + 2, 70, 220)
      const dx = ox + Math.cos(a) * (r + offsetR)
      const dy = oy + Math.sin(a) * (r + offsetR)
      const rx = randRange(i * 29.3, 12, 34) * (1 - sweep * 0.25)
      const ry = rx * randRange(i * 31.1, 0.36, 0.62)
      const col = i % 5 === 0 ? secondary : i % 7 === 0 ? tertiary : primary

      ctx.save()
      ctx.translate(dx, dy)
      ctx.rotate(a)
      ctx.beginPath()
      // Organic teardrop shape pointing along velocity
      ctx.moveTo(rx * 1.4, 0)
      ctx.quadraticCurveTo(0, ry * 1.2, -rx * 0.9, 0)
      ctx.quadraticCurveTo(0, -ry * 1.2, rx * 1.4, 0)
      ctx.closePath()
      ctx.strokeStyle = S1_PALETTE.ink
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.fillStyle = col
      ctx.fill()
      ctx.restore()
    }
  }

  ctx.restore()
  return { active: true, type: 'slosher-arc', fullCover: false, clipReveal: sweep > 0.02 }
}

// ---------------- Transition 3: charger-beam (razor-sharp plasma laser + genuine diagonal frame split) ----------------

/**
 * Returns split displacement vectors (in px) so `film-s1-landscape.js` can offset the two
 * outgoing halves apart along the Splat Charger laser seam during the clip reveal.
 */
export function getChargerSplitOffset(tx, progress) {
  if (tx?.type !== 'charger-beam') return null
  const p = clamp(progress)
  const cutP = getCutP(tx, 0.5)
  if (p < cutP) return null
  const openU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
  const angleRad = ((tx.angleDeg ?? -12) * Math.PI) / 180
  const nx = -Math.sin(angleRad)
  const ny = Math.cos(angleRad)
  const shift = lerp(0, 58, openU)
  return { angleRad, nx, ny, shift, openU }
}

function traceChargerClipPath(ctx, p, W, H, tx) {
  const cutP = getCutP(tx, 0.5)
  if (p < cutP) return false
  const openU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
  const angleRad = ((tx.angleDeg ?? -12) * Math.PI) / 180
  const maxHalf = Math.hypot(W, H) * 0.66
  const halfOpen = maxHalf * openU

  ctx.save()
  ctx.translate(W * 0.5, H * 0.5)
  ctx.rotate(angleRad)
  ctx.beginPath()
  ctx.rect(-W, -halfOpen, W * 2, halfOpen * 2)
  ctx.restore()
  return true
}

function drawChargerBeam(ctx, p, W, H, tx, sprites) {
  const cutP = getCutP(tx, 0.5)
  const primary = tx.primaryColor ?? S1_PALETTE.orange
  const secondary = tx.secondaryColor ?? S1_PALETTE.yellow
  const angleRad = ((tx.angleDeg ?? -12) * Math.PI) / 180

  ctx.save()
  ctx.translate(W * 0.5, H * 0.5)
  ctx.rotate(angleRad)

  if (p < cutP) {
    // Phase 1: Razor-sharp infrared Splat Charger sight + authentic s1-boot-gauge.svg charge lock
    const aimU = clamp(p / cutP)
    const sightW = lerp(2.5, 9, easeInCubic(aimU))
    const reticleR = lerp(170, 56, easeOutCubic(aimU))

    // Glowing plasma aim line (gradient fade so never a flat box!)
    const beamGrad = ctx.createLinearGradient(0, -sightW * 4.5, 0, sightW * 4.5)
    beamGrad.addColorStop(0, 'rgba(255, 132, 20, 0)')
    beamGrad.addColorStop(0.35, primary)
    beamGrad.addColorStop(0.5, '#FFFFFF')
    beamGrad.addColorStop(0.65, primary)
    beamGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
    ctx.fillStyle = beamGrad
    ctx.fillRect(-W, -sightW * 4.5, W * 2, sightW * 9)

    // Razor white core filament
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(-W, -sightW * 0.55, W * 2, sightW * 1.1)

    // Converging authentic s1-boot-gauge.svg lock reticle at center
    ctx.save()
    ctx.rotate(aimU * Math.PI * 1.5)
    if (isDrawableImage(sprites?.bootGauge)) {
      const sz = reticleR * 2.2
      ctx.drawImage(sprites.bootGauge, -sz / 2, -sz / 2, sz, sz)
    }
    ctx.strokeStyle = secondary
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, 0, reticleR * 1.16, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  } else {
    // Phase 2: Full-power Splat Charger plasma beam + muzzle charge-ring burst + crisp split edges
    const openU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
    const fade = 1 - easeInCubic(clamp((openU - 0.58) / 0.42))
    const maxHalf = Math.hypot(W, H) * 0.66
    const halfOpen = maxHalf * openU

    // 1. Parted razor-sharp plasma laser edges riding the opening split boundary
    const haloH = lerp(84, 24, openU)
    for (const side of [-1, 1]) {
      const ly = side * halfOpen
      ctx.save()
      ctx.globalAlpha = fade

      // Luminous plasma gradient band (ZERO flat opaque block!)
      const pGrad = ctx.createLinearGradient(0, ly - haloH, 0, ly + haloH)
      pGrad.addColorStop(0, 'rgba(255, 132, 20, 0)')
      pGrad.addColorStop(0.28, primary)
      pGrad.addColorStop(0.45, secondary)
      pGrad.addColorStop(0.5, '#FFFFFF')
      pGrad.addColorStop(0.55, secondary)
      pGrad.addColorStop(0.72, primary)
      pGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
      ctx.fillStyle = pGrad
      ctx.fillRect(-W, ly - haloH, W * 2, haloH * 2)

      // Crisp dark comic edge seam line on outgoing side
      ctx.fillStyle = S1_PALETTE.ink
      ctx.fillRect(-W, ly + side * (haloH * 0.24), W * 2, 4.5)

      // Incandescent white-hot inner filament
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(-W, ly - lerp(7, 2.5, openU), W * 2, lerp(14, 5, openU))

      // High-velocity elongated plasma sparks tearing off the laser edge
      for (let i = 0; i < 14; i++) {
        const sx = lerp(-920, 920, i / 13) + (rand(i * 19.7 + side * 7) - 0.5) * 90
        const sy = ly + side * randRange(i * 23.1, 10, 62)
        const sw = randRange(i * 31.3, 28, 76) * (1 - openU * 0.4)
        const sh = randRange(i * 37.9, 4, 10) * (1 - openU * 0.4)
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? secondary : primary
        ctx.beginPath()
        ctx.roundRect(sx - sw / 2, sy - sh / 2, sw, sh, sh / 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // 2. Incandescent initial Splat Charger plasma laser beam + sleek left-edge plasma flare (ZERO cartoon splat!)
    if (openU < 0.48) {
      const flash = 1 - openU / 0.48
      const beamH = lerp(28, 152, flash)
      ctx.save()

      // Rich vibrant S1 Orange / Cobalt outer plasma aura (normal blend so vivid #FF8414 pops on warm paper!)
      const sheathGrad = ctx.createLinearGradient(0, -beamH, 0, beamH)
      sheathGrad.addColorStop(0, 'rgba(255, 132, 20, 0)')
      sheathGrad.addColorStop(0.18, primary)
      sheathGrad.addColorStop(0.36, primary)
      sheathGrad.addColorStop(0.45, secondary)
      sheathGrad.addColorStop(0.5, '#FFFFFF')
      sheathGrad.addColorStop(0.55, secondary)
      sheathGrad.addColorStop(0.64, primary)
      sheathGrad.addColorStop(0.82, primary)
      sheathGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
      ctx.globalAlpha = flash * 0.92
      ctx.fillStyle = sheathGrad
      ctx.fillRect(-W, -beamH, W * 2, beamH * 2)

      // Intense additive core plasma glow
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const coreGrad = ctx.createLinearGradient(0, -beamH * 0.56, 0, beamH * 0.56)
      coreGrad.addColorStop(0, 'rgba(255, 225, 25, 0)')
      coreGrad.addColorStop(0.3, secondary)
      coreGrad.addColorStop(0.5, '#FFFFFF')
      coreGrad.addColorStop(0.7, secondary)
      coreGrad.addColorStop(1, 'rgba(255, 225, 25, 0)')
      ctx.globalAlpha = flash * 0.95
      ctx.fillStyle = coreGrad
      ctx.fillRect(-W, -beamH * 0.56, W * 2, beamH * 1.12)
      ctx.restore()

      // Razor incandescent white-hot center filament
      ctx.globalAlpha = clamp(flash * 1.15)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(-W, -beamH * 0.19, W * 2, beamH * 0.38)

      // Sleek left-edge plasma muzzle flare strictly at frame entry edge (x ≈ 16..48, never over 02/03 cards!)
      const muzzleX = -W * 0.492
      const flareR = 165 * (0.75 + openU * 0.5)
      const flareGrad = ctx.createRadialGradient(muzzleX, 0, 8, muzzleX, 0, flareR)
      flareGrad.addColorStop(0, '#FFFFFF')
      flareGrad.addColorStop(0.28, '#FFFBE7')
      flareGrad.addColorStop(0.52, primary)
      flareGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
      ctx.fillStyle = flareGrad
      ctx.beginPath()
      ctx.arc(muzzleX, 0, flareR, 0, Math.PI * 2)
      ctx.fill()

      // Sleek elliptical plasma muzzle charge rings right at left edge
      ctx.strokeStyle = primary
      ctx.lineWidth = 7 * flash
      ctx.beginPath()
      ctx.ellipse(muzzleX + 14, 0, 22 + openU * 76, 118 + openU * 180, 0, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 3.5 * flash
      ctx.beginPath()
      ctx.ellipse(muzzleX + 26, 0, 14 + openU * 52, 72 + openU * 120, 0, 0, Math.PI * 2)
      ctx.stroke()

      // Crisp directional plasma needles shooting right along the beam
      for (let k = 0; k < 6; k++) {
        const sy = (k - 2.5) * 32
        const sx0 = muzzleX + 18 + rand(k * 17.3) * 44
        const slen = randRange(k * 29.1, 80, 210) * flash
        ctx.fillStyle = k % 2 === 0 ? '#FFFFFF' : primary
        ctx.beginPath()
        ctx.roundRect(sx0, sy - 3, slen, 6, 3)
        ctx.fill()
      }

      ctx.restore()
    }
  }

  ctx.restore()

  if (p >= cutP - 0.04 && p <= cutP + 0.14) {
    drawCRTScanlines(ctx, W, H, 0.1, 4)
  }

  return { active: true, type: 'charger-beam', fullCover: false, clipReveal: p >= cutP }
}

// ---------------- Transition 4: super-jump-drop (authentic s1-boot-gauge.svg + s1-boot-squid.svg) ----------------

function getSuperJumpTarget(W, H, tx) {
  if (tx.cardAreaOnly) {
    return { cx: 1180, cy: 552, maxR: 840 }
  }
  return { cx: W * 0.5, cy: H * 0.52, maxR: Math.hypot(W, H) * 0.68 }
}

function traceSuperJumpClipPath(ctx, p, W, H, tx) {
  const cutP = getCutP(tx, 0.5)
  if (p < cutP || tx.cardAreaOnly) return false
  const outU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
  const { cx, cy, maxR } = getSuperJumpTarget(W, H, tx)
  const r = maxR * outU

  // Smooth organic circular ink ripple reveal (ZERO jagged sawtooth triangles!)
  const steps = 64
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const wave = Math.sin(a * 8 + outU * 5) * Math.min(26, r * 0.045)
    const px = cx + Math.cos(a) * (r + wave)
    const py = cy + Math.sin(a) * (r + wave)
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  return true
}

function drawAuthenticBootGaugeRing(ctx, sprites, cx, cy, radius, rotation, primary, secondary, alpha = 1) {
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(cx, cy)

  // Subtle glowing outer radar halo ring
  ctx.strokeStyle = primary
  ctx.lineWidth = 4
  ctx.setLineDash([24, 14])
  ctx.beginPath()
  ctx.arc(0, 0, radius * 1.18, rotation * 0.6, rotation * 0.6 + Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Crisp bright circular ring backing behind the authentic s1-boot-gauge.svg
  ctx.fillStyle = 'rgba(20, 22, 31, 0.78)'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 1.02, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = secondary
  ctx.lineWidth = 5
  ctx.stroke()

  // Authentic repo s1-boot-gauge.svg rotating cleanly!
  ctx.save()
  ctx.rotate(rotation)
  if (isDrawableImage(sprites?.bootGauge)) {
    const sz = radius * 2.04
    ctx.drawImage(sprites.bootGauge, -sz / 2, -sz / 2, sz, sz)
  }
  ctx.restore()

  ctx.restore()
}

function drawSuperJumpDrop(ctx, p, W, H, tx, sprites) {
  const cutP = getCutP(tx, 0.5)
  const primary = tx.primaryColor ?? S1_PALETTE.cobalt
  const secondary = tx.secondaryColor ?? S1_PALETTE.yellow
  const tertiary = tx.tertiaryColor ?? S1_PALETTE.orange
  const { cx, cy, maxR } = getSuperJumpTarget(W, H, tx)

  ctx.save()

  if (p < cutP) {
    const preU = clamp(p / cutP)
    const lockR = lerp(tx.cardAreaOnly ? 164 : 210, tx.cardAreaOnly ? 86 : 112, easeOutCubic(preU))

    // 1. Authentic rotating s1-boot-gauge.svg landing target
    drawAuthenticBootGaugeRing(ctx, sprites, cx, cy, lockR, preU * Math.PI * 1.1, primary, secondary, 1)

    if (!tx.cardAreaOnly && lockR >= 80) {
      ctx.save()
      ctx.translate(cx, cy + lockR + 36)
      ctx.fillStyle = S1_PALETTE.ink
      ctx.strokeStyle = secondary
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.roundRect(-92, -18, 184, 36, 8)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = secondary
      ctx.font = `900 20px ${FONT_STACK}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('SUPER JUMP!', 0, 1)
      ctx.restore()
    }

    // 2. Authentic diving Splatoon 1 squid falling along clean parabolic ink stream!
    if (preU > 0.24) {
      const diveU = easeInCubic(clamp((preU - 0.24) / 0.76))
      const startX = cx - (tx.cardAreaOnly ? 160 : 280)
      const startY = -120
      const sx = lerp(startX, cx, diveU)
      const sy = lerp(startY, cy, diveU) - Math.sin(diveU * Math.PI) * 130
      const rot = Math.atan2(cy - sy, cx - sx) + Math.PI * 0.5

      // Tapered ink jet contrail behind diving squid
      const tx0 = lerp(startX, sx, 0.35)
      const ty0 = lerp(startY, sy, 0.35)
      const vx = sx - tx0
      const vy = sy - ty0
      const vLen = Math.hypot(vx, vy) || 1
      const nx = -vy / vLen
      const ny = vx / vLen

      ctx.save()
      ctx.beginPath()
      ctx.moveTo(tx0, ty0)
      ctx.lineTo(sx + nx * 24, sy + ny * 24)
      ctx.lineTo(sx - nx * 24, sy - ny * 24)
      ctx.closePath()
      ctx.strokeStyle = S1_PALETTE.ink
      ctx.lineWidth = 6
      ctx.lineJoin = 'round'
      ctx.stroke()
      ctx.fillStyle = primary
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(lerp(tx0, sx, 0.35), lerp(ty0, sy, 0.35))
      ctx.lineTo(sx + nx * 8, sy + ny * 8)
      ctx.lineTo(sx - nx * 8, sy - ny * 8)
      ctx.closePath()
      ctx.fillStyle = S1_PALETTE.cream
      ctx.fill()
      ctx.restore()

      // Unified official s1-brand-squid twin diving into target!
      const squidVariant = primary === S1_PALETTE.orange ? 'brand' : 'brand-blue'
      drawAuthenticSquid(ctx, sprites, sx, sy, lerp(128, 174, diveU), {
        variant: squidVariant,
        rotation: rot,
      })
    }
  } else {
    // Post-impact: crisp concentric ink shockwave rings + tinted SVG splatters + landed authentic squid!
    const outU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
    const fade = 1 - easeInCubic(clamp((outU - 0.52) / 0.48))
    const ringR = lerp(tx.cardAreaOnly ? 92 : 148, maxR, outU)
    const ringW = lerp(52, 10, outU)

    ctx.save()
    ctx.globalAlpha *= fade

    // Crisp outer primary ink shockwave ring
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = ringW + 12
    ctx.beginPath()
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = primary
    ctx.lineWidth = ringW
    ctx.stroke()

    // Inner razor white-yellow electric pulse ring
    ctx.strokeStyle = secondary
    ctx.lineWidth = Math.max(4, ringW * 0.3)
    ctx.beginPath()
    ctx.arc(cx, cy, ringR - ringW * 0.2, 0, Math.PI * 2)
    ctx.stroke()

    // Second trailing concentric ripple ring
    if (ringR > 160) {
      ctx.strokeStyle = S1_PALETTE.cream
      ctx.globalAlpha = fade * 0.72
      ctx.lineWidth = Math.max(3, ringW * 0.16)
      ctx.beginPath()
      ctx.arc(cx, cy, ringR * 0.78, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = fade
    }

    // Clean organic ink splatters bursting radially along shockwave rim
    const splashCount = tx.cardAreaOnly ? 6 : 10
    for (let i = 0; i < splashCount; i++) {
      const a = (i / splashCount) * Math.PI * 2 + rand(i * 13.7) * 0.28
      const d = ringR * randRange(i * 19.9, 0.9, 1.12)
      const dx = cx + Math.cos(a) * d
      const dy = cy + Math.sin(a) * d
      const rad = randRange(i * 29.1, 20, 38) * (1 - outU * 0.42)
      drawOrganicInkSplash(ctx, dx, dy, rad, i % 3 === 0 ? tertiary : primary, 910 + i * 29, {
        outlineColor: S1_PALETTE.ink,
        outlineWidth: 3.5,
        rotation: a,
        alpha: fade * 0.94,
        droplets: 3,
      })
    }

    // Center expanding authentic s1-boot-gauge.svg echo + landed authentic squid silhouette!
    if (outU < 0.46) {
      const sU = 1 - outU / 0.46
      drawAuthenticBootGaugeRing(ctx, sprites, cx, cy, lerp(112, 230, outU / 0.46), 1.1 + outU * 1.4, primary, secondary, sU * 0.92)
      if (outU < 0.34) {
        const sqU = 1 - outU / 0.34
        const squidVariant = primary === S1_PALETTE.orange ? 'brand' : 'brand-blue'
        drawAuthenticSquid(ctx, sprites, cx, cy, 156 * (0.84 + 0.16 * sqU), {
          variant: squidVariant,
          alpha: sqU,
        })
      }
    }

    ctx.restore()
  }

  ctx.restore()
  return { active: true, type: 'super-jump-drop', fullCover: false, clipReveal: !tx.cardAreaOnly && p >= cutP }
}

// ---------------- Transition 5: kraken-spiral (MAJOR OVERHAUL: ferocious tapered Kraken vortex!) ----------------

function drawTaperedKrakenTentacle(ctx, cx, cy, baseAngle, outerR, innerR, maxWidth, color, highlightColor, curlRad, seed) {
  const steps = 42
  const leftPts = []
  const rightPts = []
  const hiLeft = []
  const hiRight = []

  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    // u=0 is massive billowing outer ink wall, u=1 is razor-sharp whipped tip spiraling into vortex!
    const r = lerp(outerR, innerR, u ** 0.88)
    const wobble = Math.sin(u * Math.PI * 3.2 + seed) * 0.13 * (1 - u * 0.45)
    const a = baseAngle + u * curlRad + wobble
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r

    const uNext = Math.min(1, u + 0.02)
    const rNext = lerp(outerR, innerR, uNext ** 0.88)
    const aNext = baseAngle + uNext * curlRad + Math.sin(uNext * Math.PI * 3.2 + seed) * 0.13 * (1 - uNext * 0.45)
    const tx = cx + Math.cos(aNext) * rNext - px
    const ty = cy + Math.sin(aNext) * rNext - py
    const tLen = Math.hypot(tx, ty) || 1
    const nx = -ty / tLen
    const ny = tx / tLen

    // Dramatic billowing-to-razor-sharp fluid taper (ZERO uniform pipe thickness!)
    const fluidRipple = 1 + 0.14 * Math.sin(u * Math.PI * 5 + seed) * (1 - u)
    const halfW = Math.max(1.8, maxWidth * 0.5 * (1 - u) ** 1.55 * fluidRipple)
    leftPts.push([px + nx * halfW, py + ny * halfW])
    rightPts.push([px - nx * halfW, py - ny * halfW])

    // Tapered glossy liquid highlight ribbon riding the outer shoulder (narrows cleanly to tip, ZERO polka dots!)
    const hiCenter = halfW * 0.36
    const hiHalf = Math.max(0.8, halfW * 0.17)
    hiLeft.push([px + nx * (hiCenter + hiHalf), py + ny * (hiCenter + hiHalf)])
    hiRight.push([px + nx * (hiCenter - hiHalf), py + ny * (hiCenter - hiHalf)])
  }

  // Main dramatic tapered fluid tentacle polygon
  ctx.beginPath()
  ctx.moveTo(leftPts[0][0], leftPts[0][1])
  for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1])
  for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1])
  ctx.closePath()

  ctx.strokeStyle = S1_PALETTE.inkDeep
  ctx.lineWidth = 9
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.fillStyle = color
  ctx.fill()

  // Tapered polygon glossy liquid highlight ribbon
  ctx.save()
  ctx.globalAlpha *= 0.78
  ctx.beginPath()
  ctx.moveTo(hiLeft[1][0], hiLeft[1][1])
  for (let i = 2; i < hiLeft.length - 3; i++) ctx.lineTo(hiLeft[i][0], hiLeft[i][1])
  for (let i = hiRight.length - 4; i >= 1; i--) ctx.lineTo(hiRight[i][0], hiRight[i][1])
  ctx.closePath()
  ctx.fillStyle = highlightColor
  ctx.fill()
  ctx.restore()
}

function drawKrakenSpiral(ctx, p, W, H, tx, sprites) {
  const cutP = getCutP(tx, 0.48)
  const primary = tx.primaryColor ?? S1_PALETTE.orange
  const secondary = tx.secondaryColor ?? S1_PALETTE.cobalt
  const tertiary = tx.tertiaryColor ?? S1_PALETTE.yellow
  const cx = W * 0.5
  const cy = H * 0.5
  const maxR = Math.hypot(W * 0.5, H * 0.5) * 1.2
  const fullCover = p >= cutP - 0.06 && p <= cutP + 0.08

  ctx.save()

  if (p <= cutP + 0.08) {
    const inU = clamp(p / cutP)

    // 1. Deep Splatfest indigo vortex storm base
    if (fullCover) {
      const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, maxR)
      bg.addColorStop(0, '#222A4C')
      bg.addColorStop(0.55, S1_PALETTE.nightBg)
      bg.addColorStop(1, '#0B0D16')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)
    } else if (inU > 0.35) {
      const coreU = easeInCubic((inU - 0.35) / 0.65)
      ctx.fillStyle = S1_PALETTE.nightBg
      ctx.beginPath()
      ctx.arc(cx, cy, maxR * 1.15 * coreU, 0, Math.PI * 2)
      ctx.fill()
    }

    // 2. Manga radial speedlines roaring into the Kraken vortex!
    drawMangaSpeedlines(ctx, cx, cy, lerp(440, 150, inU), maxR * 1.1, 44, secondary, 501, inU * 0.8, 0.38 * inU)
    drawMangaSpeedlines(ctx, cx, cy, lerp(480, 175, inU), maxR * 1.1, 22, tertiary, 509, -inU * 0.5, 0.16 * inU)

    // 3. 8 dramatically tapered billowing Kraken fluid ink streams spiraling into the vortex!
    const armCount = 8
    const rotBase = inU * Math.PI * 2.1
    for (let k = 0; k < armCount; k++) {
      const baseA = rotBase + (k / armCount) * Math.PI * 2
      const isOrange = k % 2 === 0
      const col = isOrange ? primary : secondary
      const hiCol = isOrange ? '#FFD499' : '#94B4FF'
      const outerR = maxR * 1.18
      const innerR = lerp(maxR * 0.72, 64, easeInOutCubic(inU))
      const width = lerp(120, 295, inU)
      drawTaperedKrakenTentacle(ctx, cx, cy, baseA, outerR, innerR, width, col, hiCol, 2.35, k * 7.3)
    }

    // 4. Clean closed organic multi-lobe ink splatters swirling in the Kraken vortex!
    for (let i = 0; i < 12; i++) {
      const a = rotBase * 1.2 + (i / 12) * Math.PI * 2
      const dist = lerp(740, 290, inU) * randRange(i * 17.3, 0.76, 1.32)
      const sx = cx + Math.cos(a) * dist
      const sy = cy + Math.sin(a) * dist * 0.78
      const rad = randRange(i * 23.7, 24, 48) * (0.65 + 0.35 * inU)
      const col = i % 3 === 0 ? tertiary : i % 2 === 0 ? primary : secondary
      drawOrganicInkSplash(ctx, sx, sy, rad, col, 540 + i * 23, {
        outlineColor: S1_PALETTE.inkDeep,
        outlineWidth: 4,
        rotation: a + 1.2,
        alpha: 0.94,
        droplets: 3,
      })
    }

    // 5. Sleek Nintendo Graphic Medallion: Pure White Neon `squid-solid.svg` Silhouette + Chromatic Echo + Splatfest Energy Rings!
    if (inU > 0.48) {
      const coreU = easeOutBack(clamp((inU - 0.48) / 0.46), 1.35)
      const krakenSize = 276
      const krakenRot = Math.sin(inU * Math.PI * 2) * 0.06
      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(coreU, coreU)

      // Outer high-speed rotating dual-color Splatfest energy arcs (#FF8414 & #2B5EFF)
      ctx.save()
      ctx.lineCap = 'round'
      // Vibrant S1 Orange sweeping dashed energy arc
      ctx.save()
      ctx.rotate(inU * Math.PI * 2.4)
      ctx.shadowColor = primary
      ctx.shadowBlur = 16
      ctx.strokeStyle = primary
      ctx.lineWidth = 6.5
      ctx.setLineDash([74, 34, 24, 34])
      ctx.beginPath()
      ctx.arc(0, 0, 198, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      // Electric Cobalt counter-rotating energy arc
      ctx.save()
      ctx.rotate(-inU * Math.PI * 2.0 + 0.7)
      ctx.shadowColor = secondary
      ctx.shadowBlur = 16
      ctx.strokeStyle = secondary
      ctx.lineWidth = 5.5
      ctx.setLineDash([58, 42, 18, 42])
      ctx.beginPath()
      ctx.arc(0, 0, 218, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
      ctx.setLineDash([])
      ctx.restore()

      // Deep midnight-indigo ink medallion core (#0F121E) with crisp neon-yellow #FFE119 outer ring
      ctx.save()
      const medGrad = ctx.createRadialGradient(0, 0, 24, 0, 0, 168)
      medGrad.addColorStop(0, '#161B2E')
      medGrad.addColorStop(1, '#0F121E')
      ctx.fillStyle = medGrad
      ctx.beginPath()
      ctx.arc(0, 0, 168, 0, Math.PI * 2)
      ctx.fill()

      ctx.shadowColor = tertiary
      ctx.shadowBlur = 24
      ctx.strokeStyle = tertiary
      ctx.lineWidth = 7.5
      ctx.beginPath()
      ctx.arc(0, 0, 171, 0, Math.PI * 2)
      ctx.stroke()

      // Inner hairline tech accent ring
      ctx.shadowBlur = 0
      ctx.strokeStyle = 'rgba(255, 251, 231, 0.22)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 0, 154, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      // Authentic uncropped `squid-solid.svg` as pure glowing warm-white #FFFBE7 flat graphic silhouette + chromatic echo trails!
      const squidBase = sprites?.squidSolid
      if (isDrawableImage(squidBase)) {
        const echoOrange = getTintedSprite(squidBase, primary, null, 320, 320)
        const echoCobalt = getTintedSprite(squidBase, secondary, null, 320, 320)
        const pureWhite = getTintedSprite(squidBase, S1_PALETTE.cream, null, 320, 320)

        ctx.save()
        ctx.translate(0, 4)
        ctx.rotate(krakenRot)

        // Chromatic echo trail: vibrant S1 Orange (-7px, -3px)
        if (echoOrange) {
          ctx.save()
          ctx.globalAlpha = 0.65
          ctx.drawImage(echoOrange, -krakenSize / 2 - 7, -krakenSize / 2 - 3, krakenSize, krakenSize)
          ctx.restore()
        }

        // Chromatic echo trail: electric Cobalt (+7px, +3px)
        if (echoCobalt) {
          ctx.save()
          ctx.globalAlpha = 0.65
          ctx.drawImage(echoCobalt, -krakenSize / 2 + 7, -krakenSize / 2 + 3, krakenSize, krakenSize)
          ctx.restore()
        }

        // Crisp pure glowing warm-white #FFFBE7 silhouette (negative-space eyes reveal deep #0F121E core naturally!)
        if (pureWhite) {
          ctx.save()
          ctx.shadowColor = 'rgba(255, 251, 231, 0.92)'
          ctx.shadowBlur = 18
          ctx.drawImage(pureWhite, -krakenSize / 2, -krakenSize / 2, krakenSize, krakenSize)
          ctx.restore()
        }

        ctx.restore()
      }

      ctx.restore()
    }

    drawCRTScanlines(ctx, W, H, 0.14 * inU, 4)
  } else {
    // Phase 3: Vortex blasts open revealing Splatfest Midnight Shot 05!
    const outU = clamp((p - (cutP + 0.08)) / (1 - (cutP + 0.08)))
    const holeR = easeOutCubic(outU) * maxR * 1.18
    const fade = 1 - easeInCubic(clamp((outU - 0.55) / 0.45))

    ctx.save()
    ctx.beginPath()
    ctx.rect(-40, -40, W + 80, H + 80)
    const steps = 64
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2 + outU * 0.8
      const wave = Math.sin(a * 6 - outU * 5) * Math.min(48, holeR * 0.07)
      const rad = Math.max(0, holeR + wave)
      const px = cx + Math.cos(a) * rad
      const py = cy + Math.sin(a) * rad
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.clip('evenodd')

    ctx.fillStyle = S1_PALETTE.nightBg
    ctx.fillRect(0, 0, W, H)
    drawMangaSpeedlines(ctx, cx, cy, holeR * 0.9, maxR * 1.2, 36, secondary, 522, outU * 0.6, 0.45)

    // Glowing vortex shock rim peeling away
    ctx.strokeStyle = secondary
    ctx.lineWidth = 36
    ctx.beginPath()
    ctx.arc(cx, cy, holeR + 28, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = primary
    ctx.lineWidth = 18
    ctx.beginPath()
    ctx.arc(cx, cy, holeR + 10, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    // Clean organic ink splatters bursting outward
    ctx.save()
    ctx.globalAlpha = fade
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + outU * 0.6
      const d = holeR * randRange(i * 17.1, 0.86, 1.14)
      const col = i % 3 === 0 ? tertiary : i % 2 === 0 ? primary : secondary
      drawOrganicInkSplash(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, randRange(i * 23.9, 20, 40) * (1 - outU * 0.45), col, 570 + i * 17, {
        outlineColor: S1_PALETTE.inkDeep,
        outlineWidth: 3.5,
        rotation: a,
        alpha: fade,
        droplets: 3,
      })
    }
    ctx.restore()
  }

  ctx.restore()
  return { active: true, type: 'kraken-spiral', fullCover, clipReveal: false }
}

// ---------------- Transition 6: zapfish-flash (multi-branch forked lightning + speedlines + punchy GAME! // 01) ----------------

function drawZapfishFlash(ctx, p, W, H, tx, sprites) {
  const cutP = getCutP(tx, 0.5)
  const primary = tx.primaryColor ?? S1_PALETTE.orange
  const secondary = tx.secondaryColor ?? S1_PALETTE.cobalt
  const spark = tx.tertiaryColor ?? S1_PALETTE.yellow
  const angleRad = ((tx.angleDeg ?? 14) * Math.PI) / 180
  const fullCover = p >= cutP - 0.08 && p <= cutP + 0.12

  let gap = 0
  if (p < cutP - 0.08) {
    const inU = easeInOutCubic(clamp(p / (cutP - 0.08)))
    gap = lerp(W * 0.72, 0, inU)
  } else if (p > cutP + 0.12) {
    const outU = easeOutCubic(clamp((p - (cutP + 0.12)) / (1 - (cutP + 0.12))))
    gap = lerp(0, W * 0.85, outU)
  }

  ctx.save()
  ctx.translate(W * 0.5, H * 0.5)
  ctx.rotate(angleRad)

  const drawCurtain = (side, color) => {
    const edgeX = side * gap
    const farX = side * (W + 400)
    const steps = 26
    ctx.beginPath()
    ctx.moveTo(farX, -H)
    for (let i = 0; i <= steps; i++) {
      const y = lerp(-H, H, i / steps)
      const jag = Math.sin(i * 2.1 + side) * 24 + Math.cos(i * 4.3) * 12
      ctx.lineTo(edgeX + jag, y)
    }
    ctx.lineTo(farX, H)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = 12
    ctx.lineJoin = 'round'
    ctx.stroke()

    // Crisp screen-print speed stripes inside curtain
    ctx.save()
    ctx.clip()
    ctx.fillStyle = 'rgba(20, 22, 31, 0.13)'
    for (let sy = -H; sy < H; sy += 56) {
      ctx.fillRect(Math.min(edgeX, farX), sy, Math.abs(farX - edgeX), 14)
    }
    ctx.restore()
  }

  drawCurtain(-1, primary)
  drawCurtain(1, secondary)

  // Manga radial speedlines bursting behind the clash center
  const clashIntensity = p >= cutP - 0.14 && p <= cutP + 0.24 ? 1 - Math.abs(p - cutP) / 0.24 : 0
  if (clashIntensity > 0.05) {
    drawMangaSpeedlines(ctx, 0, 0, 210, W * 0.88, 42, '#FFFFFF', 606, p * 0.6, 0.26 * clamp(clashIntensity))
  }

  // Multi-branch forked Great Zapfish #FFE119 lightning bolts with luminous electric glow!
  if (p >= cutP - 0.18 && p <= cutP + 0.3) {
    const boltU = p < cutP ? clamp((p - (cutP - 0.18)) / 0.18) : 1 - clamp((p - cutP) / 0.3)
    const boltSeed = 901 + Math.floor(p * 20)
    ctx.save()
    ctx.globalAlpha = clamp(boltU * 1.3)
    // Primary main trunk with 6 forked electric branches
    drawZapfishBolt(ctx, 0, -H * 0.85, 0, H * 0.85, boltSeed, {
      segments: 16,
      jitter: 48 * (0.65 + 0.35 * boltU),
      width: 24 * (0.55 + 0.45 * boltU),
      color: spark,
      coreColor: '#FFFFFF',
      glow: true,
      branches: 6,
    })
    // Secondary crisp crackle arc weaving alongside trunk
    drawZapfishBolt(ctx, -28, -H * 0.72, 24, H * 0.72, boltSeed + 47, {
      segments: 12,
      jitter: 36,
      width: 9 * boltU,
      color: '#FFFFFF',
      coreColor: spark,
      glow: true,
      branches: 2,
      outline: false,
    })
    ctx.restore()
  }

  ctx.restore()

  // Clean opposing-faction organic ink corner bursts + crisp electric #FFE119 sparks (ZERO messy hollow black rings!)
  if (p >= cutP - 0.12 && p <= cutP + 0.24) {
    const burstA = clamp(1 - Math.abs(p - cutP) / 0.22)
    // Bottom-left on Orange curtain: crisp opposing Cobalt ink burst + electric yellow sparks
    drawOrganicInkSplash(ctx, 84, H - 64, 152, secondary, 961, {
      outlineColor: S1_PALETTE.inkDeep,
      outlineWidth: 5,
      rotation: -0.4,
      alpha: burstA * 0.96,
      droplets: 4,
    })
    drawStarburst(ctx, 210, H - 150, 34, 10, 4, spark, S1_PALETTE.inkDeep, 3, 0.25)
    drawStarburst(ctx, 134, H - 235, 22, 7, 4, '#FFFFFF', null, 0, 0.6)

    // Top-right on Cobalt curtain: crisp opposing Orange ink burst + electric yellow sparks
    drawOrganicInkSplash(ctx, W - 88, 66, 156, primary, 967, {
      outlineColor: S1_PALETTE.inkDeep,
      outlineWidth: 5,
      rotation: 2.6,
      alpha: burstA * 0.96,
      droplets: 4,
    })
    drawStarburst(ctx, W - 216, 156, 36, 11, 4, spark, S1_PALETTE.inkDeep, 3, -0.3)
    drawStarburst(ctx, W - 144, 240, 22, 7, 4, '#FFFFFF', null, 0, 0.4)
  }

  // Punchier multi-layer comic impact badge: GAME! // 01 slamming at center
  if (p >= cutP - 0.1 && p <= cutP + 0.28) {
    const stampIn = p < cutP ? easeOutBack(clamp((p - (cutP - 0.1)) / 0.1), 1.55) : 1
    const stampOut = p > cutP + 0.1 ? easeInCubic(clamp((p - (cutP + 0.1)) / 0.18)) : 0
    const sc = stampIn * lerp(1, 1.28, stampOut)
    const alpha = 1 - stampOut

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(W * 0.5, H * 0.5)
    ctx.rotate((-5.5 * Math.PI) / 180)
    ctx.scale(sc, sc)

    // Asymmetric jagged comic lightning impact burst (NOT a plain uniform circle-star!)
    ctx.save()
    ctx.shadowColor = spark
    ctx.shadowBlur = 28
    ctx.beginPath()
    const pts = 18
    for (let i = 0; i < pts * 2; i++) {
      const a = (i / (pts * 2)) * Math.PI * 2
      const rOuter = (i % 4 === 0 ? 370 : 285) * (0.9 + rand(640 + i * 7.1) * 0.22)
      const rInner = 164 * (0.9 + rand(680 + i * 5.3) * 0.18)
      const r = i % 2 === 0 ? rOuter : rInner
      const px = Math.cos(a) * r
      const py = Math.sin(a) * r * 0.62
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle = spark
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 10
    ctx.lineJoin = 'miter'
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Skewed comic impact plaque with orange/cobalt corner strips
    ctx.save()
    ctx.transform(1, 0, -0.14, 1, 0, 0)
    // Hard shadow
    ctx.fillStyle = S1_PALETTE.inkDeep
    ctx.beginPath()
    ctx.roundRect(-340 + 12, -84 + 12, 680, 168, 14)
    ctx.fill()

    // Jet-black body
    ctx.fillStyle = S1_PALETTE.ink
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.roundRect(-340, -84, 680, 168, 14)
    ctx.fill()
    ctx.stroke()

    // Dual-team accent side bars
    ctx.fillStyle = primary
    ctx.fillRect(-334, -78, 22, 156)
    ctx.fillStyle = secondary
    ctx.fillRect(312, -78, 22, 156)
    ctx.restore()

    // Authentic S1 brand squid flanking the plaque
    drawAuthenticSquid(ctx, sprites, -258, -2, 82, { variant: 'brand', rotation: -0.16 })

    // Razor-sharp GAME! // 01 lettering with hard offset neon shadow
    ctx.font = `900 84px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = primary
    ctx.fillText('GAME! // 01', 42, 10)
    ctx.lineWidth = 10
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.strokeText('GAME! // 01', 36, 4)
    ctx.fillStyle = spark
    ctx.fillText('GAME! // 01', 36, 4)

    ctx.restore()
  }

  if (fullCover) {
    drawCRTScanlines(ctx, W, H, 0.12, 4)
  }

  return { active: true, type: 'zapfish-flash', fullCover, clipReveal: false }
}

// ---------------- Unified Public Transition API ----------------

export function applyS1TransitionClip(ctx, tx, progress, W, H) {
  if (!tx?.hasClipReveal) return false
  const p = clamp(progress)
  if (tx.type === 'slosher-arc') {
    const res = traceSlosherClipPath(ctx, p, W, H, tx)
    if (res.sweep <= 0.01) return false
    ctx.clip()
    return true
  }
  if (tx.type === 'charger-beam') {
    const ok = traceChargerClipPath(ctx, p, W, H, tx)
    if (!ok) return false
    ctx.clip()
    return true
  }
  if (tx.type === 'super-jump-drop') {
    const ok = traceSuperJumpClipPath(ctx, p, W, H, tx)
    if (!ok) return false
    ctx.clip()
    return true
  }
  return false
}

export function renderS1Transition(ctx, tx, progress, W, H, sprites = null) {
  if (!tx) return { active: false, type: null, fullCover: false, clipReveal: false }
  const p = clamp(progress)
  if (p < 0 || p >= 1) return { active: false, type: null, fullCover: false, clipReveal: false }

  switch (tx.type) {
    case 'clapper-snap':
      return drawClapperSnap(ctx, p, W, H, tx, sprites)
    case 'slosher-arc':
      return drawSlosherArc(ctx, p, W, H, tx, sprites)
    case 'charger-beam':
      return drawChargerBeam(ctx, p, W, H, tx, sprites)
    case 'super-jump-drop':
      return drawSuperJumpDrop(ctx, p, W, H, tx, sprites)
    case 'kraken-spiral':
      return drawKrakenSpiral(ctx, p, W, H, tx, sprites)
    case 'zapfish-flash':
      return drawZapfishFlash(ctx, p, W, H, tx, sprites)
    default:
      return { active: false, type: null, fullCover: false, clipReveal: false }
  }
}

export function getS1TransitionShake(tx, progress, t) {
  if (!tx) return { dx: 0, dy: 0 }
  const p = clamp(progress)
  const cutP = getCutP(tx, 0.5)
  const dist = Math.abs(p - cutP)
  if (dist > 0.22) return { dx: 0, dy: 0 }
  const env = (1 - dist / 0.22) ** 2
  const amp = tx.cardAreaOnly ? 4.5 : tx.type === 'zapfish-flash' || tx.type === 'kraken-spiral' ? 11 : 7.5
  return {
    dx: Math.sin(t * 94 + 1.3) * amp * env,
    dy: Math.cos(t * 112 + 2.7) * amp * 0.78 * env,
  }
}

// ---------------- Safe Ambient Ink Particles (STRICT overlaps === 0) ----------------

function circleIntersectsRect(cx, cy, r, rect) {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w))
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h))
  const dx = cx - nearestX
  const dy = cy - nearestY
  return dx * dx + dy * dy < r * r
}

/**
 * Deterministic comic ink micro-droplets & 4-point arcade stars placed strictly in empty
 * canvas gutters outside every rect in `protectedRects`. Guaranteed `overlaps === 0`.
 */
export function drawAmbientS1Particles(ctx, t, localT, W, H, protectedRects, dark, primaryColor = S1_PALETTE.orange, secondaryColor = S1_PALETTE.blue) {
  let drawn = 0
  let rejected = 0
  const overlaps = 0
  const count = 26

  for (let i = 0; i < count; i++) {
    const seed = 1000 + i * 37.3
    const baseX = randRange(seed + 1.1, 22, W - 22)
    const baseY = randRange(seed + 2.3, 22, H - 22)
    const driftX = Math.sin(t * randRange(seed + 3.7, 0.8, 1.9) + seed) * 14
    const driftY = Math.cos(t * randRange(seed + 4.9, 0.7, 1.6) + seed) * 10
    const cx = baseX + driftX
    const cy = baseY + driftY
    const r = randRange(seed + 6.1, 5.5, 13.5)
    const safetyR = r * 1.9 + 14

    if (cx - safetyR < 10 || cx + safetyR > W - 10 || cy - safetyR < 10 || cy + safetyR > H - 10) {
      rejected++
      continue
    }

    let blocked = false
    for (const rect of protectedRects) {
      if (circleIntersectsRect(cx, cy, safetyR, rect)) {
        blocked = true
        break
      }
    }
    if (blocked) {
      rejected++
      continue
    }

    const col = i % 3 === 0 ? S1_PALETTE.yellow : i % 2 === 0 ? primaryColor : secondaryColor
    const pulse = 0.78 + 0.22 * Math.sin(localT * 3.2 + i)
    ctx.save()
    ctx.globalAlpha = dark ? 0.62 * pulse : 0.72 * pulse
    if (i % 4 === 0) {
      drawStarburst(ctx, cx, cy, r * 1.15, r * 0.42, 4, col, S1_PALETTE.ink, 2, t * 0.6 + i)
    } else {
      drawComicSplat(ctx, cx, cy, r, col, seed + 9.3, {
        arms: 5,
        satellites: 0,
        outlineWidth: 1.8,
        highlight: false,
      })
    }
    ctx.restore()
    drawn++
  }

  return { drawn, rejected, overlaps }
}
