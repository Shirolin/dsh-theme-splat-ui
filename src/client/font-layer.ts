import { buildEditionTokenOverrides, type InkGreen, type Splatoon1Side, type ThemeEdition } from '../tokens.ts'
import type { TokenPairs } from '../types.ts'
import type { AppearanceFontLayer } from './appearance.ts'
import type { ThemeRuntimeLike } from './context.ts'

/**
 * The interface-font and non-default edition/accent overrides live in their own
 * Token layer instead of CSS `!important` rules: these values are static, so
 * the ThemeRuntime is the correct owner. The layer is registered after the base
 * palette layer and removed when every axis returns to the shipped default.
 */
export const FONT_LAYER_SOURCE = 'dsh-theme-splat-ui:appearance'

/**
 * The stack itself is declared once in `skin.css` (`--splat-system-font-family`)
 * so the ThemeRuntime payload and the skin-owned UI cannot drift apart; the
 * fallback keeps a stylesheet-less page on a generic sans face.
 */
export const SYSTEM_FONT_TOKEN = 'var(--splat-system-font-family, sans-serif)'

const SYSTEM_FONT_PAIR = {
  light: SYSTEM_FONT_TOKEN,
  dark: SYSTEM_FONT_TOKEN,
} as const

export function createFontLayer(theme: ThemeRuntimeLike | undefined): AppearanceFontLayer {
  let disposeLayer: (() => void) | undefined
  let fontEnabled = false
  let currentEdition: ThemeEdition = 'splatoon2'
  let currentGreen: InkGreen = 'joycon'
  let currentS1Side: Splatoon1Side = 'orange'

  const syncLayer = (): boolean => {
    const needsPaletteOverride = currentEdition !== 'splatoon2' || currentGreen !== 'joycon'
    if (!fontEnabled && !needsPaletteOverride) {
      if (disposeLayer === undefined) return true
      disposeLayer()
      disposeLayer = undefined
      return true
    }
    if (theme === undefined || typeof theme.overrideTokens !== 'function') return false

    const payload: TokenPairs = needsPaletteOverride ? { ...buildEditionTokenOverrides(currentEdition, { green: currentGreen, s1Side: currentS1Side }) } : {}
    if (fontEnabled) {
      payload['--dsw-font-family'] = SYSTEM_FONT_PAIR
    }

    let dispose: unknown
    try {
      dispose = theme.overrideTokens(FONT_LAYER_SOURCE, payload)
    } catch (error) {
      console.warn('[dsh-theme-splat-ui] appearance token layer could not be registered:', error)
      return false
    }
    if (typeof dispose !== 'function') {
      console.warn('[dsh-theme-splat-ui] theme runtime did not return a disposer for the appearance token layer')
      return false
    }
    disposeLayer = dispose as () => void
    return true
  }

  return {
    set(enabled) {
      const previous = fontEnabled
      fontEnabled = enabled
      if (syncLayer()) return true
      fontEnabled = previous
      return false
    },
    setTheme(next) {
      const prevEdition = currentEdition
      const prevGreen = currentGreen
      const prevS1Side = currentS1Side
      currentEdition = next.edition
      currentGreen = next.green
      currentS1Side = next.s1Side
      if (syncLayer()) return true
      currentEdition = prevEdition
      currentGreen = prevGreen
      currentS1Side = prevS1Side
      return false
    },
    setGreen(green) {
      const previous = currentGreen
      currentGreen = green
      if (syncLayer()) return true
      currentGreen = previous
      return false
    },
    dispose() {
      disposeLayer?.()
      disposeLayer = undefined
      fontEnabled = false
      currentEdition = 'splatoon2'
      currentGreen = 'joycon'
      currentS1Side = 'orange'
    },
  }
}
