import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'lightningcss'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fontWeights = [400, 500, 600, 700, 800, 900]
const assetPlaceholders = {
  __SPLAT_SQUIDS__: 'squid-pattern.svg',
  __SPLAT_SQUIDS_SOFT__: 'squid-pattern-soft.svg',
  __SPLAT_SQUIDS_INK__: 'squid-pattern-ink.svg',
  __SPLAT_SQUIDS_INK_SOFT__: 'squid-pattern-ink-soft.svg',
  __SPLAT_SQUIDS_FAINT__: 'squid-pattern-faint.svg',
  __SPLAT_SQUIDS_INK_FAINT__: 'squid-pattern-ink-faint.svg',
  __SPLAT_SQUID_WATERMARK__: 'squid-watermark.svg',
  __SPLAT_BRAND_SQUID__: 'brand-squid-pink.svg',
  __SPLAT_SIDEBAR_SPLAT__: 'sidebar-splat.svg',
  __SPLAT_SETTINGS_SELECTED_INK__: 'settings-selected-ink.svg',
  __SPLAT_SPLASH_PINK__: 'ink-splash-pink.svg',
  __SPLAT_POUR__: 'ink-pour-pink.svg',
  __SPLAT_CORNER_LEFT__: 'ink-corner-bottom-left.svg',
  __SPLAT_SPLASH_LIME__: 'ink-splash-lime.svg',
  __SPLAT_HALFTONE__: 'halftone-corner.svg',
  __SPLAT_HALFTONE_INK__: 'halftone-ink.svg',
  __SPLAT_BARCODE__: 'barcode.svg',
  __SPLAT_STICKER__: 'sticker-barcode.svg',
  __SPLAT_ARENA__: 'arena-bands.svg',
  __SPLAT_TONE__: 'screen-tone.svg',
  __SPLAT_TONE_NIGHT__: 'screen-tone-night.svg',
  __SPLAT_DRIP__: 'ink-drip.svg',
  __SPLAT_BRUSH_PINK__: 'brush-pink.svg',
  __SPLAT_BRUSH_LIME__: 'brush-lime.svg',
  __SPLAT_BOOT_SQUID__: 'boot-squid.svg',
  __SPLAT_BOOT_GAUGE__: 'boot-gauge.svg',
  __SPLAT_S1_ARENA__: 'splatoon1/s1-arena-bands.svg',
  __SPLAT_S1_SQUIDS_FAINT__: 'splatoon1/s1-squid-pattern-faint.svg',
  __SPLAT_S1_TONE__: 'splatoon1/s1-paper-tone.svg',
  __SPLAT_S1_TONE_NIGHT__: 'splatoon1/s1-paper-tone-night.svg',
  __SPLAT_S1_POUR__: 'splatoon1/s1-ink-pour-blue.svg',
  __SPLAT_S1_CORNER_LEFT__: 'splatoon1/s1-ink-corner-orange.svg',
  __SPLAT_S1_DRIP__: 'splatoon1/s1-ink-drip.svg',
  __SPLAT_S1_STICKER__: 'splatoon1/s1-sticker-tag.svg',
  __SPLAT_S1_BRAND_SQUID__: 'splatoon1/s1-brand-squid.svg',
  __SPLAT_S1_SQUID_WATERMARK__: 'splatoon1/s1-squid-watermark.svg',
  __SPLAT_S1_SIDEBAR_SPLAT__: 'splatoon1/s1-sidebar-splat.svg',
  __SPLAT_S1_SETTINGS_SELECTED_INK__: 'splatoon1/s1-settings-selected-ink.svg',
  __SPLAT_S1_BRUSH_PRIMARY__: 'splatoon1/s1-brush-orange.svg',
  __SPLAT_S1_BRUSH_SECONDARY__: 'splatoon1/s1-brush-blue.svg',
  __SPLAT_S1_BOOT_SQUID__: 'splatoon1/s1-boot-squid.svg',
  __SPLAT_S1_BOOT_GAUGE__: 'splatoon1/s1-boot-gauge.svg',
}

const greenSvgKeys = new Set([
  '__SPLAT_ARENA__',
  '__SPLAT_BARCODE__',
  '__SPLAT_BOOT_GAUGE__',
  '__SPLAT_BOOT_SQUID__',
  '__SPLAT_BRUSH_LIME__',
  '__SPLAT_CORNER_LEFT__',
  '__SPLAT_POUR__',
  '__SPLAT_SPLASH_LIME__',
  '__SPLAT_SPLASH_PINK__',
  '__SPLAT_SETTINGS_SELECTED_INK__',
  '__SPLAT_STICKER__',
])

const greenSvgVariants = {
  LIME: [
    [/#1edc00/gi, '#d3f510'],
    [/#a9ee9b/gi, '#e0f583'],
    [/#147506/gi, '#718405'],
  ],
  NEON: [
    [/#1edc00/gi, '#9ae528'],
    [/#a9ee9b/gi, '#cdeea0'],
    [/#147506/gi, '#487d08'],
  ],
}

const s1BlueSvgKeys = new Set([
  '__SPLAT_S1_ARENA__',
  '__SPLAT_S1_POUR__',
  '__SPLAT_S1_CORNER_LEFT__',
  '__SPLAT_S1_DRIP__',
  '__SPLAT_S1_STICKER__',
  '__SPLAT_S1_BRAND_SQUID__',
  '__SPLAT_S1_SETTINGS_SELECTED_INK__',
  '__SPLAT_S1_BRUSH_PRIMARY__',
  '__SPLAT_S1_BRUSH_SECONDARY__',
  '__SPLAT_S1_BOOT_SQUID__',
  '__SPLAT_S1_BOOT_GAUGE__',
])

const s1BlueSvgReplacements = [
  [/#ff8414/gi, '__S1_SWAP_ORANGE__'],
  [/#1e46ff/gi, '__S1_SWAP_BLUE__'],
  [/#cc5200/gi, '__S1_SWAP_ORANGE_DEEP__'],
  [/#0c24a8/gi, '__S1_SWAP_BLUE_DEEP__'],
  [/#ffc98f/gi, '__S1_SWAP_ORANGE_PALE__'],
  [/#aec8ff/gi, '__S1_SWAP_BLUE_PALE__'],
  [/#ffd199/gi, '__S1_SWAP_ORANGE_HILITE__'],
  [/#8fb3ff/gi, '__S1_SWAP_BLUE_HILITE__'],
  ['__S1_SWAP_ORANGE__', '#2558ff'],
  ['__S1_SWAP_BLUE__', '#ff8414'],
  ['__S1_SWAP_ORANGE_DEEP__', '#0c24a8'],
  ['__S1_SWAP_BLUE_DEEP__', '#cc5200'],
  ['__S1_SWAP_ORANGE_PALE__', '#aec8ff'],
  ['__S1_SWAP_BLUE_PALE__', '#ffc98f'],
  ['__S1_SWAP_ORANGE_HILITE__', '#8fb3ff'],
  ['__S1_SWAP_BLUE_HILITE__', '#ffd199'],
]

function recolorSvg(svg, replacements) {
  let result = svg
  for (const [pattern, target] of replacements) {
    result = result.replaceAll(pattern, target)
  }
  return result
}

async function assetDataUri(file) {
  if (file.endsWith('.png')) {
    const data = await readFile(join(root, 'src', 'client', 'assets', file))
    return `data:image/png;base64,${data.toString('base64')}`
  }
  const svg = await readFile(join(root, 'src', 'client', 'assets', file), 'utf8')
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

async function buildAssetReplacements() {
  const entries = Object.entries(assetPlaceholders)
  const resolved = await Promise.all(
    entries.map(async ([placeholder, file]) => {
      if (file.endsWith('.png')) {
        return [[placeholder, await assetDataUri(file)]]
      }
      const svg = await readFile(join(root, 'src', 'client', 'assets', file), 'utf8')
      const pairs = [[placeholder, `data:image/svg+xml,${encodeURIComponent(svg)}`]]
      if (greenSvgKeys.has(placeholder)) {
        const stem = placeholder.slice(0, -2)
        for (const [variant, replacements] of Object.entries(greenSvgVariants)) {
          const variantSvg = recolorSvg(svg, replacements)
          pairs.push([`${stem}_${variant}__`, `data:image/svg+xml,${encodeURIComponent(variantSvg)}`])
        }
      }
      if (s1BlueSvgKeys.has(placeholder)) {
        const stem = placeholder.slice(0, -2)
        const blueSvg = recolorSvg(svg, s1BlueSvgReplacements)
        pairs.push([`${stem}_BLUE__`, `data:image/svg+xml,${encodeURIComponent(blueSvg)}`])
      }
      return pairs
    }),
  )
  return resolved.flat()
}

async function fontFaces() {
  return (
    await Promise.all(
      fontWeights.map(async (weight) => {
        const file = join(root, 'node_modules', '@fontsource', 'nunito', 'files', `nunito-latin-${weight}-normal.woff2`)
        const data = (await readFile(file)).toString('base64')
        return `@font-face{font-family:Nunito;font-style:normal;font-display:swap;font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`
      }),
    )
  ).join('\n')
}

/** Build the exact owned CSS embedded in the client and used by visual fixtures. */
export async function buildOwnedSkinCss() {
  const [fonts, skinCss, replacements] = await Promise.all([fontFaces(), readFile(join(root, 'src', 'client', 'skin.css'), 'utf8'), buildAssetReplacements()])

  let source = skinCss
  for (const [placeholder, dataUri] of replacements) {
    source = source.replaceAll(placeholder, dataUri)
  }

  const unresolved = source.match(/__SPLAT_[A-Z0-9_]+__/)
  if (unresolved) {
    throw new Error(`Unresolved owned skin asset placeholder: ${unresolved[0]}`)
  }

  const transformed = transform({
    filename: 'skin.css',
    code: Buffer.from(source),
    minify: false,
    sourceMap: false,
  }).code.toString()

  return `${fonts}\n${transformed}`
}
