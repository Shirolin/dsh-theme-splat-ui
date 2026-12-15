/**
 * Portrait-native (1080x1440) deterministic Canvas 2D Splatoon 1 weapon & mechanic
 * transition engine for `dsh-theme-splat-ui`.
 *
 * Reuses authentic SVG sprite/tinting/math primitives read-only from `./s1-transitions.js`,
 * while tuning all 6 transitions natively for 3:4 portrait aspect ratio (`1080x1440`):
 * 1. clapper-snap     : High-contrast #151722 studio clapperboard (860x480) + rays strictly behind slate
 * 2. slosher-arc      : Bucket-free tapered liquid Slosher ink wave calibrated for tall 3:4 sweep
 * 3. charger-beam     : Splat Charger plasma laser + left-edge muzzle flare + diagonal frame split
 * 4. super-jump-drop  : Authentic s1-boot-gauge.svg ring + diving s1-brand-squid + portrait local swap target
 * 5. kraken-spiral    : Tapered-tentacle Kraken vortex + pure glowing warm-white squid-solid.svg core
 * 6. zapfish-flash    : Opposing-faction corner bursts + forked #FFE119 lightning + portrait GAME! // 01 badge
 */

import { S1_PALETTE } from './s1-copy.js'
import {
  clamp,
  drawAuthenticSquid,
  drawCRTScanlines,
  drawOrganicInkSplash,
  drawTintedSplash,
  drawZapfishBolt,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  getTintedSprite,
  lerp,
  rand,
  randRange,
} from './s1-transitions.js'

const FONT_STACK = '"Nunito", "Microsoft YaHei", "PingFang SC", sans-serif'

function isDrawableImage(img) {
  if (!img) return false
  const w = img.naturalWidth || img.width || 0
  const h = img.naturalHeight || img.height || 0
  return w > 0 && h > 0
}

function getCutP(tx, fallback = 0.5) {
  if (tx && tx.end > tx.start && tx.cutAt != null) {
    return clamp((tx.cutAt - tx.start) / (tx.end - tx.start))
  }
  return tx?.cutProgress ?? fallback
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

// ---------------- Transition 1: clapper-snap (portrait 1080x1440) ----------------

function drawClapperBar(ctx, x, y, w, h, c1, c2, flip) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 8)
  ctx.save()
  ctx.clip()
  ctx.fillStyle = c2
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = c1
  const sw = 58
  const slant = flip ? -38 : 38
  for (let sx = x - 110; sx < x + w + 140; sx += sw * 2) {
    ctx.beginPath()
    ctx.moveTo(sx, y)
    ctx.lineTo(sx + sw, y)
    ctx.lineTo(sx + sw + slant, y + h)
    ctx.lineTo(sx + slant, y + h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(255, 251, 231, 0.18)'
  ctx.fillRect(x, y, w, 7)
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
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, 60, W * 0.5, H * 0.5, 960)
    bgGrad.addColorStop(0, '#1E2440')
    bgGrad.addColorStop(0.55, S1_PALETTE.nightBg)
    bgGrad.addColorStop(1, '#0D0F18')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, W, H)

    // Vibrant orange & electric cobalt comic burst rays strictly behind slate
    ctx.save()
    ctx.translate(W * 0.5, H * 0.5)
    const rayCount = 20
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + p * 0.22
      const wedge = i % 2 === 0 ? 0.085 : 0.065
      ctx.fillStyle = i % 4 === 0 ? '#FF8414' : i % 4 === 2 ? '#2B5EFF' : '#242B4A'
      ctx.globalAlpha = i % 2 === 0 ? 0.34 : 0.45
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(a) * 1200, Math.sin(a) * 1200)
      ctx.lineTo(Math.cos(a + wedge) * 1200, Math.sin(a + wedge) * 1200)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()

    // Halftone ring
    ctx.save()
    ctx.fillStyle = 'rgba(255, 225, 25, 0.14)'
    for (let gx = 36; gx < W; gx += 46) {
      for (let gy = 36; gy < H; gy += 46) {
        const dist = Math.hypot(gx - W * 0.5, gy - H * 0.5)
        if (dist > 280 && dist < 740) {
          const r = clamp((1 - Math.abs(dist - 490) / 250) * 3.6, 0.8, 3.6)
          ctx.beginPath()
          ctx.arc(gx, gy, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.restore()

    drawTintedSplash(ctx, sprites, 120, H - 120, 380, null, { variant: 'corner', alpha: 0.94 })
    drawTintedSplash(ctx, sprites, W - 130, 140, 400, null, { variant: 'pour', alpha: 0.94 })

    const slamU = easeInCubic(clamp(p / cutP))
    const armAngleDeg = lerp(-32, 0, slamU)
    const boardTilt = lerp(-5.0, -2.0, slamU)
    const bw = 860
    const bh = 480
    const stickH = 80

    ctx.save()
    ctx.translate(W * 0.5, H * 0.52)
    ctx.rotate((boardTilt * Math.PI) / 180)

    // Impact burst speedlines strictly BEHIND the clapperboard slate body (zero lines crossing TURF WAR // 01!)
    if (p >= cutP - 0.1) {
      const flashU = clamp((p - (cutP - 0.1)) / 0.1)
      drawMangaSpeedlines(ctx, 0, -bh / 2 - 12, 48, 430 * flashU, 20, primary, 111, flashU * 0.25, 0.92)
    }

    ctx.fillStyle = '#08090F'
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 16, -bh / 2 + 18, bw, bh, 18)
    ctx.fill()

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

    drawClapperBar(ctx, -bw / 2 + 6, -bh / 2 + 6, bw - 12, stickH - 8, primary, S1_PALETTE.ink, false)

    ctx.strokeStyle = 'rgba(255, 251, 231, 0.24)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-bw / 2 + 38, -42)
    ctx.lineTo(bw / 2 - 38, -42)
    ctx.moveTo(-bw / 2 + 38, 112)
    ctx.lineTo(bw / 2 - 38, 112)
    ctx.moveTo(0, 112)
    ctx.lineTo(0, bh / 2 - 32)
    ctx.stroke()

    ctx.fillStyle = '#FF3B30'
    ctx.beginPath()
    ctx.arc(-bw / 2 + 56, -94, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = S1_PALETTE.cream
    ctx.font = `900 20px ${FONT_STACK}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('INKOPOLIS TV // LIVE 01', -bw / 2 + 76, -93)

    drawAuthenticSquid(ctx, sprites, bw / 2 - 68, -94, 68, { variant: 'brand', rotation: 0.14 })

    ctx.font = `900 76px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = secondary
    ctx.fillText('TURF WAR // 01', 5, 42)
    ctx.fillStyle = primary
    ctx.fillText('TURF WAR // 01', 0, 36)

    ctx.fillStyle = S1_PALETTE.cream
    ctx.font = `900 26px ${FONT_STACK}`
    ctx.textAlign = 'left'
    ctx.fillText('STAGE : INKOPOLIS PLAZA', -bw / 2 + 44, 168)
    ctx.fillStyle = secondary
    ctx.fillText('SCENE 01 · TAKE 2015', 30, 168)

    // Hinged top clapstick arm slamming down
    ctx.save()
    ctx.translate(-bw / 2 + 12, -bh / 2 + 6)
    ctx.rotate((armAngleDeg * Math.PI) / 180)
    drawClapperBar(ctx, -6, -stickH, bw - 12, stickH, primary, S1_PALETTE.ink, true)

    ctx.fillStyle = '#3B4259'
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-10, -52, 68, 66, 10)
    ctx.fill()
    ctx.stroke()

    for (const [rx, ry, rr] of [
      [7, -37, 4.5],
      [44, -37, 4.5],
      [44, -2, 4.5],
    ]) {
      ctx.fillStyle = '#B8C3D9'
      ctx.beginPath()
      ctx.arc(rx, ry, rr, 0, Math.PI * 2)
      ctx.fill()
    }
    const pinGrad = ctx.createRadialGradient(20, -20, 2, 24, -16, 14)
    pinGrad.addColorStop(0, '#FFFFFF')
    pinGrad.addColorStop(0.55, '#C4CEE0')
    pinGrad.addColorStop(1, '#58627A')
    ctx.fillStyle = pinGrad
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(24, -16, 14, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Compact snap-impact starburst strictly clipped to upper clapstick seam
    if (p >= cutP - 0.08) {
      const flashU = clamp((p - (cutP - 0.08)) / 0.08)
      ctx.save()
      ctx.beginPath()
      ctx.rect(-bw, -bh, bw * 2, bh * 0.5 + stickH + 4)
      ctx.clip()
      drawStarburst(ctx, 0, -bh / 2 + 4, 86 * flashU, 30 * flashU, 10, primary, S1_PALETTE.inkDeep, 4, 0.25)
      ctx.restore()
    }

    ctx.restore()
    drawCRTScanlines(ctx, W, H, 0.1, 4)
    ctx.restore()
  } else {
    const outU = clamp((p - cutP) / (1 - cutP))
    const easeOut = easeOutCubic(outU)
    const fade = 1 - easeInCubic(clamp((outU - 0.35) / 0.65))

    ctx.save()
    ctx.save()
    ctx.globalAlpha = fade
    ctx.translate(W * 0.5 - easeOut * 340, H * 0.26 - easeOut * 640)
    ctx.rotate(((-6 - easeOut * 18) * Math.PI) / 180)
    drawClapperBar(ctx, -430, -40, 860, 80, primary, S1_PALETTE.ink, true)
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = fade
    ctx.translate(W * 0.5 + easeOut * 300, H * 0.6 + easeOut * 740)
    ctx.rotate(((4 + easeOut * 12) * Math.PI) / 180)
    ctx.fillStyle = S1_PALETTE.ink
    ctx.strokeStyle = primary
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.roundRect(-430, -190, 860, 380, 18)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = primary
    ctx.font = `900 72px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TURF WAR // 01', 0, 0)
    ctx.restore()

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rand(i * 17.3) * 0.25
      const dist = lerp(140, 820, easeOut) * randRange(i * 23.1, 0.72, 1.12)
      const sx = W * 0.5 + Math.cos(a) * dist * 0.76
      const sy = H * 0.5 + Math.sin(a) * dist
      const r = randRange(i * 31.7, 20, 42) * (1 - outU * 0.45)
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

// ---------------- Transition 2: slosher-arc (portrait liquid ink wave) ----------------

function slosherWaveOffset(u, p) {
  return Math.sin(u * Math.PI * 5.5 + p * 7.5) * 40 + Math.cos(u * Math.PI * 11 - p * 5) * 18 + Math.sin(u * Math.PI * 17) * 8
}

function getSlosherGeometry(W, H, tx, p) {
  const fromLeft = (tx.angleDeg ?? -16) < 0
  const ox = fromLeft ? -140 : W + 140
  const oy = H + 180
  const sweep = easeInOutCubic(clamp((p - 0.05) / 0.88))
  const maxR = Math.hypot(W + 320, H + 360) * 1.14
  const r = maxR * sweep
  const aStart = fromLeft ? -Math.PI * 0.62 : Math.PI * 0.96
  const aEnd = fromLeft ? Math.PI * 0.06 : Math.PI * 1.62
  return { ox, oy, r, aStart, aEnd, sweep, fromLeft }
}

function traceSlosherClipPath(ctx, p, W, H, tx) {
  const { ox, oy, r, aStart, aEnd, sweep, fromLeft } = getSlosherGeometry(W, H, tx, p)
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
  const { ox, oy, r, aStart, aEnd, sweep, fromLeft } = getSlosherGeometry(W, H, tx, p)

  const fade = p > 0.82 ? 1 - easeInCubic((p - 0.82) / 0.18) : clamp(p / 0.1)
  const steps = 48

  ctx.save()
  ctx.globalAlpha *= fade

  if (r > 40) {
    const maxBelly = lerp(196, 98, sweep)
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const a = lerp(aStart, aEnd, u)
      const taper = Math.sin(u * Math.PI) ** 0.58
      const leadWave = slosherWaveOffset(u, p) + Math.sin(u * Math.PI * 9 + 1.1) * 16 * taper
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
      const trailWave = Math.sin(u * Math.PI * 8 - p * 6.5) * 38 * taper + Math.cos(u * Math.PI * 15) * 16
      const rr = Math.max(0, r - maxBelly * 0.64 * taper + trailWave)
      ctx.lineTo(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr)
    }
    ctx.closePath()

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

    const crestCount = 9
    for (let i = 0; i < crestCount; i++) {
      const u = lerp(0.1, 0.9, i / (crestCount - 1))
      const a = lerp(aStart, aEnd, u)
      const taper = Math.sin(u * Math.PI) ** 0.55
      const rr = r + maxBelly * 0.42 * taper + slosherWaveOffset(u, p)
      const sx = ox + Math.cos(a) * rr
      const sy = oy + Math.sin(a) * rr
      const rad = randRange(i * 37.3 + 5, 30, 56) * (0.65 + 0.35 * taper) * (1 - sweep * 0.18)
      drawOrganicInkSplash(ctx, sx, sy, rad, primary, 710 + i * 29, {
        outlineColor: S1_PALETTE.ink,
        outlineWidth: 4.5,
        rotation: a + (fromLeft ? 0.5 : -0.5),
        alpha: 0.98,
        droplets: 3,
      })
    }

    for (const seg of [
      [0.14, 0.46, 0.24, 13],
      [0.54, 0.84, 0.2, 11],
      [0.26, 0.68, -0.06, 6.5],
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

    for (let i = 0; i < 22; i++) {
      const u = randRange(i * 13.7 + 3, 0.06, 0.94)
      const a = lerp(aStart, aEnd, u)
      const ahead = i < 14
      const offsetR = ahead ? randRange(i * 19.1 + 7, 64, 230) : -randRange(i * 21.3 + 2, 64, 195)
      const dx = ox + Math.cos(a) * (r + offsetR)
      const dy = oy + Math.sin(a) * (r + offsetR)
      const rx = randRange(i * 29.3, 11, 30) * (1 - sweep * 0.25)
      const ry = rx * randRange(i * 31.1, 0.36, 0.62)
      const col = i % 5 === 0 ? secondary : i % 7 === 0 ? tertiary : primary

      ctx.save()
      ctx.translate(dx, dy)
      ctx.rotate(a)
      ctx.beginPath()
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

// ---------------- Transition 3: charger-beam (portrait diagonal laser split) ----------------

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
  ctx.rect(-H, -halfOpen, H * 2, halfOpen * 2)
  ctx.restore()
  return true
}

function drawChargerBeam(ctx, p, W, H, tx, sprites) {
  const cutP = getCutP(tx, 0.5)
  const primary = tx.primaryColor ?? S1_PALETTE.orange
  const secondary = tx.secondaryColor ?? S1_PALETTE.yellow
  const angleRad = ((tx.angleDeg ?? -12) * Math.PI) / 180
  const span = Math.max(W, H) * 1.25

  ctx.save()
  ctx.translate(W * 0.5, H * 0.5)
  ctx.rotate(angleRad)

  if (p < cutP) {
    const aimU = clamp(p / cutP)
    const sightW = lerp(2.5, 9, easeInCubic(aimU))
    const reticleR = lerp(155, 52, easeOutCubic(aimU))

    const beamGrad = ctx.createLinearGradient(0, -sightW * 4.5, 0, sightW * 4.5)
    beamGrad.addColorStop(0, 'rgba(255, 132, 20, 0)')
    beamGrad.addColorStop(0.35, primary)
    beamGrad.addColorStop(0.5, '#FFFFFF')
    beamGrad.addColorStop(0.65, primary)
    beamGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
    ctx.fillStyle = beamGrad
    ctx.fillRect(-span, -sightW * 4.5, span * 2, sightW * 9)

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(-span, -sightW * 0.55, span * 2, sightW * 1.1)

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
    const openU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
    const fade = 1 - easeInCubic(clamp((openU - 0.58) / 0.42))
    const maxHalf = Math.hypot(W, H) * 0.66
    const halfOpen = maxHalf * openU

    const haloH = lerp(78, 22, openU)
    for (const side of [-1, 1]) {
      const ly = side * halfOpen
      ctx.save()
      ctx.globalAlpha = fade

      const pGrad = ctx.createLinearGradient(0, ly - haloH, 0, ly + haloH)
      pGrad.addColorStop(0, 'rgba(255, 132, 20, 0)')
      pGrad.addColorStop(0.28, primary)
      pGrad.addColorStop(0.45, secondary)
      pGrad.addColorStop(0.5, '#FFFFFF')
      pGrad.addColorStop(0.55, secondary)
      pGrad.addColorStop(0.72, primary)
      pGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
      ctx.fillStyle = pGrad
      ctx.fillRect(-span, ly - haloH, span * 2, haloH * 2)

      ctx.fillStyle = S1_PALETTE.ink
      ctx.fillRect(-span, ly + side * (haloH * 0.24), span * 2, 4.5)

      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(-span, ly - lerp(7, 2.5, openU), span * 2, lerp(14, 5, openU))

      for (let i = 0; i < 12; i++) {
        const sx = lerp(-560, 560, i / 11) + (rand(i * 19.7 + side * 7) - 0.5) * 68
        const sy = ly + side * randRange(i * 23.1, 10, 56)
        const sw = randRange(i * 31.3, 24, 68) * (1 - openU * 0.4)
        const sh = randRange(i * 37.9, 4, 9) * (1 - openU * 0.4)
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? secondary : primary
        ctx.beginPath()
        ctx.roundRect(sx - sw / 2, sy - sh / 2, sw, sh, sh / 2)
        ctx.fill()
      }
      ctx.restore()
    }

    if (openU < 0.48) {
      const flash = 1 - openU / 0.48
      const beamH = lerp(26, 138, flash)
      ctx.save()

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
      ctx.fillRect(-span, -beamH, span * 2, beamH * 2)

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
      ctx.fillRect(-span, -beamH * 0.56, span * 2, beamH * 1.12)
      ctx.restore()

      ctx.globalAlpha = clamp(flash * 1.15)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(-span, -beamH * 0.19, span * 2, beamH * 0.38)

      // Sleek left-edge plasma muzzle flare strictly at frame entry edge
      const muzzleX = -W * 0.485
      const flareR = 148 * (0.75 + openU * 0.5)
      const flareGrad = ctx.createRadialGradient(muzzleX, 0, 8, muzzleX, 0, flareR)
      flareGrad.addColorStop(0, '#FFFFFF')
      flareGrad.addColorStop(0.28, '#FFFBE7')
      flareGrad.addColorStop(0.52, primary)
      flareGrad.addColorStop(1, 'rgba(255, 132, 20, 0)')
      ctx.fillStyle = flareGrad
      ctx.beginPath()
      ctx.arc(muzzleX, 0, flareR, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = primary
      ctx.lineWidth = 6.5 * flash
      ctx.beginPath()
      ctx.ellipse(muzzleX + 12, 0, 20 + openU * 68, 108 + openU * 165, 0, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 3.5 * flash
      ctx.beginPath()
      ctx.ellipse(muzzleX + 24, 0, 12 + openU * 48, 66 + openU * 110, 0, 0, Math.PI * 2)
      ctx.stroke()

      for (let k = 0; k < 6; k++) {
        const sy = (k - 2.5) * 28
        const sx0 = muzzleX + 16 + rand(k * 17.3) * 38
        const slen = randRange(k * 29.1, 70, 185) * flash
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

// ---------------- Transition 4: super-jump-drop (portrait s1-boot-gauge.svg + s1-boot-squid.svg) ----------------

function getSuperJumpTarget(W, H, tx) {
  if (tx.cardAreaOnly) {
    return { cx: W * 0.5, cy: 620, maxR: 620 }
  }
  return { cx: W * 0.5, cy: H * 0.5, maxR: Math.hypot(W, H) * 0.68 }
}

function traceSuperJumpClipPath(ctx, p, W, H, tx) {
  const cutP = getCutP(tx, 0.5)
  if (p < cutP || tx.cardAreaOnly) return false
  const outU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
  const { cx, cy, maxR } = getSuperJumpTarget(W, H, tx)
  const r = maxR * outU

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

  ctx.strokeStyle = primary
  ctx.lineWidth = 4
  ctx.setLineDash([22, 14])
  ctx.beginPath()
  ctx.arc(0, 0, radius * 1.18, rotation * 0.6, rotation * 0.6 + Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = 'rgba(20, 22, 31, 0.78)'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 1.02, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = secondary
  ctx.lineWidth = 5
  ctx.stroke()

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
    const lockR = lerp(tx.cardAreaOnly ? 148 : 196, tx.cardAreaOnly ? 78 : 104, easeOutCubic(preU))

    drawAuthenticBootGaugeRing(ctx, sprites, cx, cy, lockR, preU * Math.PI * 1.1, primary, secondary, 1)

    if (!tx.cardAreaOnly && lockR >= 76) {
      ctx.save()
      ctx.translate(cx, cy + lockR + 34)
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

    if (preU > 0.24) {
      const diveU = easeInCubic(clamp((preU - 0.24) / 0.76))
      const startX = cx - (tx.cardAreaOnly ? 130 : 210)
      const startY = -120
      const sx = lerp(startX, cx, diveU)
      const sy = lerp(startY, cy, diveU) - Math.sin(diveU * Math.PI) * 140
      const rot = Math.atan2(cy - sy, cx - sx) + Math.PI * 0.5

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
      ctx.lineTo(sx + nx * 22, sy + ny * 22)
      ctx.lineTo(sx - nx * 22, sy - ny * 22)
      ctx.closePath()
      ctx.strokeStyle = S1_PALETTE.ink
      ctx.lineWidth = 6
      ctx.lineJoin = 'round'
      ctx.stroke()
      ctx.fillStyle = primary
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(lerp(tx0, sx, 0.35), lerp(ty0, sy, 0.35))
      ctx.lineTo(sx + nx * 7, sy + ny * 7)
      ctx.lineTo(sx - nx * 7, sy - ny * 7)
      ctx.closePath()
      ctx.fillStyle = S1_PALETTE.cream
      ctx.fill()
      ctx.restore()

      // Authentic s1-boot-squid.svg diving into the boot-gauge ring
      drawAuthenticSquid(ctx, sprites, sx, sy, lerp(118, 162, diveU), {
        variant: 'boot',
        rotation: rot,
      })
    }
  } else {
    const outU = easeOutCubic(clamp((p - cutP) / (1 - cutP)))
    const fade = 1 - easeInCubic(clamp((outU - 0.52) / 0.48))
    const ringR = lerp(tx.cardAreaOnly ? 84 : 136, maxR, outU)
    const ringW = lerp(48, 10, outU)

    ctx.save()
    ctx.globalAlpha *= fade

    ctx.strokeStyle = S1_PALETTE.ink
    ctx.lineWidth = ringW + 12
    ctx.beginPath()
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = primary
    ctx.lineWidth = ringW
    ctx.stroke()

    ctx.strokeStyle = secondary
    ctx.lineWidth = Math.max(4, ringW * 0.3)
    ctx.beginPath()
    ctx.arc(cx, cy, ringR - ringW * 0.2, 0, Math.PI * 2)
    ctx.stroke()

    if (ringR > 150) {
      ctx.strokeStyle = S1_PALETTE.cream
      ctx.globalAlpha = fade * 0.72
      ctx.lineWidth = Math.max(3, ringW * 0.16)
      ctx.beginPath()
      ctx.arc(cx, cy, ringR * 0.78, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = fade
    }

    const splashCount = tx.cardAreaOnly ? 6 : 10
    for (let i = 0; i < splashCount; i++) {
      const a = (i / splashCount) * Math.PI * 2 + rand(i * 13.7) * 0.28
      const d = ringR * randRange(i * 19.9, 0.9, 1.12)
      const dx = cx + Math.cos(a) * d
      const dy = cy + Math.sin(a) * d
      const rad = randRange(i * 29.1, 18, 36) * (1 - outU * 0.42)
      drawOrganicInkSplash(ctx, dx, dy, rad, i % 3 === 0 ? tertiary : primary, 910 + i * 29, {
        outlineColor: S1_PALETTE.ink,
        outlineWidth: 3.5,
        rotation: a,
        alpha: fade * 0.94,
        droplets: 3,
      })
    }

    if (outU < 0.46) {
      const sU = 1 - outU / 0.46
      drawAuthenticBootGaugeRing(ctx, sprites, cx, cy, lerp(104, 212, outU / 0.46), 1.1 + outU * 1.4, primary, secondary, sU * 0.92)
      if (outU < 0.34) {
        const sqU = 1 - outU / 0.34
        drawAuthenticSquid(ctx, sprites, cx, cy, 146 * (0.84 + 0.16 * sqU), {
          variant: 'boot',
          alpha: sqU,
        })
      }
    }

    ctx.restore()
  }

  ctx.restore()
  return { active: true, type: 'super-jump-drop', fullCover: false, clipReveal: !tx.cardAreaOnly && p >= cutP }
}

// ---------------- Transition 5: kraken-spiral (portrait tapered tentacles + glowing warm-white neon squid core) ----------------

function drawTaperedKrakenTentacle(ctx, cx, cy, baseAngle, outerR, innerR, maxWidth, color, highlightColor, curlRad, seed) {
  const steps = 42
  const leftPts = []
  const rightPts = []
  const hiLeft = []
  const hiRight = []

  for (let i = 0; i <= steps; i++) {
    const u = i / steps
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

    const fluidRipple = 1 + 0.14 * Math.sin(u * Math.PI * 5 + seed) * (1 - u)
    const halfW = Math.max(1.8, maxWidth * 0.5 * (1 - u) ** 1.55 * fluidRipple)
    leftPts.push([px + nx * halfW, py + ny * halfW])
    rightPts.push([px - nx * halfW, py - ny * halfW])

    const hiCenter = halfW * 0.36
    const hiHalf = Math.max(0.8, halfW * 0.17)
    hiLeft.push([px + nx * (hiCenter + hiHalf), py + ny * (hiCenter + hiHalf)])
    hiRight.push([px + nx * (hiCenter - hiHalf), py + ny * (hiCenter - hiHalf)])
  }

  ctx.beginPath()
  ctx.moveTo(leftPts[0][0], leftPts[0][1])
  for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1])
  for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1])
  ctx.closePath()

  ctx.strokeStyle = S1_PALETTE.inkDeep
  ctx.lineWidth = 8.5
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.fillStyle = color
  ctx.fill()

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

    drawMangaSpeedlines(ctx, cx, cy, lerp(380, 140, inU), maxR * 1.1, 44, secondary, 501, inU * 0.8, 0.38 * inU)
    drawMangaSpeedlines(ctx, cx, cy, lerp(420, 165, inU), maxR * 1.1, 22, tertiary, 509, -inU * 0.5, 0.16 * inU)

    const armCount = 8
    const rotBase = inU * Math.PI * 2.1
    for (let k = 0; k < armCount; k++) {
      const baseA = rotBase + (k / armCount) * Math.PI * 2
      const isOrange = k % 2 === 0
      const col = isOrange ? primary : secondary
      const hiCol = isOrange ? '#FFD499' : '#94B4FF'
      const outerR = maxR * 1.18
      const innerR = lerp(maxR * 0.72, 60, easeInOutCubic(inU))
      const width = lerp(110, 260, inU)
      drawTaperedKrakenTentacle(ctx, cx, cy, baseA, outerR, innerR, width, col, hiCol, 2.35, k * 7.3)
    }

    for (let i = 0; i < 12; i++) {
      const a = rotBase * 1.2 + (i / 12) * Math.PI * 2
      const dist = lerp(640, 260, inU) * randRange(i * 17.3, 0.76, 1.32)
      const sx = cx + Math.cos(a) * dist * 0.82
      const sy = cy + Math.sin(a) * dist
      const rad = randRange(i * 23.7, 22, 44) * (0.65 + 0.35 * inU)
      const col = i % 3 === 0 ? tertiary : i % 2 === 0 ? primary : secondary
      drawOrganicInkSplash(ctx, sx, sy, rad, col, 540 + i * 23, {
        outlineColor: S1_PALETTE.inkDeep,
        outlineWidth: 4,
        rotation: a + 1.2,
        alpha: 0.94,
        droplets: 3,
      })
    }

    // Pure glowing warm-white `squid-solid.svg` neon silhouette + orange/cobalt chromatic echo + Splatfest energy rings
    // (ZERO eyebrows, ZERO red LED eyes!)
    if (inU > 0.48) {
      const coreU = easeOutBack(clamp((inU - 0.48) / 0.46), 1.35)
      const krakenSize = 252
      const krakenRot = Math.sin(inU * Math.PI * 2) * 0.06
      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(coreU, coreU)

      ctx.save()
      ctx.lineCap = 'round'
      ctx.save()
      ctx.rotate(inU * Math.PI * 2.4)
      ctx.shadowColor = primary
      ctx.shadowBlur = 16
      ctx.strokeStyle = primary
      ctx.lineWidth = 6
      ctx.setLineDash([68, 32, 22, 32])
      ctx.beginPath()
      ctx.arc(0, 0, 182, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.rotate(-inU * Math.PI * 2.0 + 0.7)
      ctx.shadowColor = secondary
      ctx.shadowBlur = 16
      ctx.strokeStyle = secondary
      ctx.lineWidth = 5
      ctx.setLineDash([52, 38, 16, 38])
      ctx.beginPath()
      ctx.arc(0, 0, 200, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
      ctx.setLineDash([])
      ctx.restore()

      ctx.save()
      const medGrad = ctx.createRadialGradient(0, 0, 22, 0, 0, 154)
      medGrad.addColorStop(0, '#161B2E')
      medGrad.addColorStop(1, '#0F121E')
      ctx.fillStyle = medGrad
      ctx.beginPath()
      ctx.arc(0, 0, 154, 0, Math.PI * 2)
      ctx.fill()

      ctx.shadowColor = tertiary
      ctx.shadowBlur = 22
      ctx.strokeStyle = tertiary
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.arc(0, 0, 157, 0, Math.PI * 2)
      ctx.stroke()

      ctx.shadowBlur = 0
      ctx.strokeStyle = 'rgba(255, 251, 231, 0.22)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 0, 141, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      const squidBase = sprites?.squidSolid
      if (isDrawableImage(squidBase)) {
        const echoOrange = getTintedSprite(squidBase, primary, null, 320, 320)
        const echoCobalt = getTintedSprite(squidBase, secondary, null, 320, 320)
        const pureWhite = getTintedSprite(squidBase, S1_PALETTE.cream, null, 320, 320)

        ctx.save()
        ctx.translate(0, 4)
        ctx.rotate(krakenRot)

        if (echoOrange) {
          ctx.save()
          ctx.globalAlpha = 0.65
          ctx.drawImage(echoOrange, -krakenSize / 2 - 7, -krakenSize / 2 - 3, krakenSize, krakenSize)
          ctx.restore()
        }
        if (echoCobalt) {
          ctx.save()
          ctx.globalAlpha = 0.65
          ctx.drawImage(echoCobalt, -krakenSize / 2 + 7, -krakenSize / 2 + 3, krakenSize, krakenSize)
          ctx.restore()
        }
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
    const outU = clamp((p - (cutP + 0.08)) / (1 - (cutP + 0.08)))
    const holeR = easeOutCubic(outU) * maxR * 1.18
    const fade = 1 - easeInCubic(clamp((outU - 0.55) / 0.45))

    ctx.save()
    ctx.beginPath()
    ctx.rect(-40, -40, W + 80, H + 80)
    const steps = 64
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2 + outU * 0.8
      const wave = Math.sin(a * 6 - outU * 5) * Math.min(44, holeR * 0.07)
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

    ctx.strokeStyle = secondary
    ctx.lineWidth = 34
    ctx.beginPath()
    ctx.arc(cx, cy, holeR + 26, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = primary
    ctx.lineWidth = 17
    ctx.beginPath()
    ctx.arc(cx, cy, holeR + 9, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = fade
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + outU * 0.6
      const d = holeR * randRange(i * 17.1, 0.86, 1.14)
      const col = i % 3 === 0 ? tertiary : i % 2 === 0 ? primary : secondary
      drawOrganicInkSplash(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, randRange(i * 23.9, 18, 38) * (1 - outU * 0.45), col, 570 + i * 17, {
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

// ---------------- Transition 6: zapfish-flash (portrait forked lightning + GAME! // 01) ----------------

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
    gap = lerp(W * 0.88, 0, inU)
  } else if (p > cutP + 0.12) {
    const outU = easeOutCubic(clamp((p - (cutP + 0.12)) / (1 - (cutP + 0.12))))
    gap = lerp(0, W * 0.96, outU)
  }

  ctx.save()
  ctx.translate(W * 0.5, H * 0.5)
  ctx.rotate(angleRad)

  const drawCurtain = (side, color) => {
    const edgeX = side * gap
    const farX = side * (W + 460)
    const steps = 28
    ctx.beginPath()
    ctx.moveTo(farX, -H)
    for (let i = 0; i <= steps; i++) {
      const y = lerp(-H, H, i / steps)
      const jag = Math.sin(i * 2.1 + side) * 22 + Math.cos(i * 4.3) * 11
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

    ctx.save()
    ctx.clip()
    ctx.fillStyle = 'rgba(20, 22, 31, 0.13)'
    for (let sy = -H; sy < H; sy += 54) {
      ctx.fillRect(Math.min(edgeX, farX), sy, Math.abs(farX - edgeX), 14)
    }
    ctx.restore()
  }

  drawCurtain(-1, primary)
  drawCurtain(1, secondary)

  const clashIntensity = p >= cutP - 0.14 && p <= cutP + 0.24 ? 1 - Math.abs(p - cutP) / 0.24 : 0
  if (clashIntensity > 0.05) {
    drawMangaSpeedlines(ctx, 0, 0, 180, H * 0.78, 42, '#FFFFFF', 606, p * 0.6, 0.26 * clamp(clashIntensity))
  }

  if (p >= cutP - 0.18 && p <= cutP + 0.3) {
    const boltU = p < cutP ? clamp((p - (cutP - 0.18)) / 0.18) : 1 - clamp((p - cutP) / 0.3)
    const boltSeed = 901 + Math.floor(p * 20)
    ctx.save()
    ctx.globalAlpha = clamp(boltU * 1.3)
    drawZapfishBolt(ctx, 0, -H * 0.74, 0, H * 0.74, boltSeed, {
      segments: 18,
      jitter: 44 * (0.65 + 0.35 * boltU),
      width: 22 * (0.55 + 0.45 * boltU),
      color: spark,
      coreColor: '#FFFFFF',
      glow: true,
      branches: 6,
    })
    drawZapfishBolt(ctx, -24, -H * 0.62, 22, H * 0.62, boltSeed + 47, {
      segments: 12,
      jitter: 32,
      width: 8.5 * boltU,
      color: '#FFFFFF',
      coreColor: spark,
      glow: true,
      branches: 2,
      outline: false,
    })
    ctx.restore()
  }

  ctx.restore()

  // Clean opposing-faction corner bursts + electric sparks
  if (p >= cutP - 0.12 && p <= cutP + 0.24) {
    const burstA = clamp(1 - Math.abs(p - cutP) / 0.22)
    drawOrganicInkSplash(ctx, 78, H - 72, 134, secondary, 961, {
      outlineColor: S1_PALETTE.inkDeep,
      outlineWidth: 5,
      rotation: -0.4,
      alpha: burstA * 0.96,
      droplets: 4,
    })
    drawStarburst(ctx, 190, H - 154, 30, 9, 4, spark, S1_PALETTE.inkDeep, 3, 0.25)
    drawStarburst(ctx, 120, H - 230, 20, 6.5, 4, '#FFFFFF', null, 0, 0.6)

    drawOrganicInkSplash(ctx, W - 80, 74, 138, primary, 967, {
      outlineColor: S1_PALETTE.inkDeep,
      outlineWidth: 5,
      rotation: 2.6,
      alpha: burstA * 0.96,
      droplets: 4,
    })
    drawStarburst(ctx, W - 194, 160, 32, 10, 4, spark, S1_PALETTE.inkDeep, 3, -0.3)
    drawStarburst(ctx, W - 128, 236, 20, 6.5, 4, '#FFFFFF', null, 0, 0.4)
  }

  // Portrait-scaled comic impact badge: GAME! // 01
  if (p >= cutP - 0.1 && p <= cutP + 0.28) {
    const stampIn = p < cutP ? easeOutBack(clamp((p - (cutP - 0.1)) / 0.1), 1.55) : 1
    const stampOut = p > cutP + 0.1 ? easeInCubic(clamp((p - (cutP + 0.1)) / 0.18)) : 0
    const sc = stampIn * lerp(1, 1.25, stampOut)
    const alpha = 1 - stampOut

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(W * 0.5, H * 0.5)
    ctx.rotate((-5.0 * Math.PI) / 180)
    ctx.scale(sc, sc)

    ctx.save()
    ctx.shadowColor = spark
    ctx.shadowBlur = 26
    ctx.beginPath()
    const pts = 18
    for (let i = 0; i < pts * 2; i++) {
      const a = (i / (pts * 2)) * Math.PI * 2
      const rOuter = (i % 4 === 0 ? 320 : 248) * (0.9 + rand(640 + i * 7.1) * 0.22)
      const rInner = 144 * (0.9 + rand(680 + i * 5.3) * 0.18)
      const r = i % 2 === 0 ? rOuter : rInner
      const px = Math.cos(a) * r
      const py = Math.sin(a) * r * 0.64
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle = spark
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.lineWidth = 9
    ctx.lineJoin = 'miter'
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    ctx.save()
    ctx.transform(1, 0, -0.14, 1, 0, 0)
    ctx.fillStyle = S1_PALETTE.inkDeep
    ctx.beginPath()
    ctx.roundRect(-298 + 10, -76 + 10, 596, 152, 14)
    ctx.fill()

    ctx.fillStyle = S1_PALETTE.ink
    ctx.strokeStyle = S1_PALETTE.cream
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.roundRect(-298, -76, 596, 152, 14)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = primary
    ctx.fillRect(-292, -70, 20, 140)
    ctx.fillStyle = secondary
    ctx.fillRect(272, -70, 20, 140)
    ctx.restore()

    drawAuthenticSquid(ctx, sprites, -224, -2, 74, { variant: 'brand', rotation: -0.16 })

    ctx.font = `900 72px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = primary
    ctx.fillText('GAME! // 01', 38, 9)
    ctx.lineWidth = 9
    ctx.strokeStyle = S1_PALETTE.inkDeep
    ctx.strokeText('GAME! // 01', 32, 3)
    ctx.fillStyle = spark
    ctx.fillText('GAME! // 01', 32, 3)

    ctx.restore()
  }

  if (fullCover) {
    drawCRTScanlines(ctx, W, H, 0.12, 4)
  }

  return { active: true, type: 'zapfish-flash', fullCover, clipReveal: false }
}

// ---------------- Unified Public Vertical Transition API ----------------

export function applyS1VerticalTransitionClip(ctx, tx, progress, W, H) {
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

export function renderS1VerticalTransition(ctx, tx, progress, W, H, sprites = null) {
  if (!tx) return { active: false, type: null, fullCover: false, clipReveal: false }
  const p = clamp(progress)
  if (p < 0 || p >= 1) return { active: false, type: null, fullCover: false, clipReveal: false }

  switch (tx.type) {
    case 'clapper-snap':
      return drawClapperSnap(ctx, p, W, H, tx, sprites)
    case 'slosher-arc':
      return drawSlosherArc(ctx, p, W, H, tx)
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
